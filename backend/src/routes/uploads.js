/**
 * Photo uploads stored in Firestore (no Firebase Storage bucket / billing card needed).
 *
 *   POST /api/uploads?purpose=listing|avatar   (auth)  body = raw image bytes, Content-Type image/jpeg|png|webp
 *   GET  /api/images/:id                        (public) serves the image with long-lived caching
 *
 * The browser compresses photos before upload (see frontend lib/imageUpload.js), so each one is well under
 * Firestore's 1 MiB document limit. The server never trusts the declared type: it checks the file signature.
 */
const express = require('express');
const { query, param } = require('express-validator');
const { db } = require('../lib/firebase');
const { FieldValue } = require('firebase-admin/firestore');
const { requireAuth } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { imageRateLimiter } = require('../middleware/rateLimiter');

const MAX_BYTES = 900 * 1024;          // Firestore document limit is 1 MiB
const MAX_IMAGES_PER_USER = 200;       // stops one account filling the database
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Real file type from the first bytes (magic numbers), or null. */
function sniff(buf) {
  if (buf.length > 3 && buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return 'image/jpeg';
  if (buf.length > 8 && buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]))) return 'image/png';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

/** Public base address of this API, used to build image URLs (set PUBLIC_API_URL when deployed). */
function apiBase(req) {
  return (process.env.PUBLIC_API_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
}

const uploads = express.Router();
uploads.post('/', requireAuth, imageRateLimiter,
  express.raw({ type: TYPES, limit: MAX_BYTES }),
  [query('purpose').optional().isIn(['listing', 'avatar']), handleValidation],
  async (req, res) => {
    try {
      const buf = req.body;
      if (!Buffer.isBuffer(buf) || !buf.length) return res.status(400).json({ error: 'Please choose a JPG, PNG or WebP photo.' });
      const type = sniff(buf);
      if (!type) return res.status(400).json({ error: 'That file is not a valid JPG, PNG or WebP image.' });

      const count = (await db.collection('images').where('ownerId', '==', req.user.uid).count().get()).data().count;
      if (count >= MAX_IMAGES_PER_USER) return res.status(429).json({ error: 'Photo limit reached for this account.' });

      const ref = await db.collection('images').add({
        data: buf, contentType: type, size: buf.length, ownerId: req.user.uid,
        purpose: req.query.purpose || 'listing', createdAt: FieldValue.serverTimestamp(),
      });
      res.status(201).json({ data: { id: ref.id, url: `${apiBase(req)}/api/images/${ref.id}` } });
    } catch (err) {
      console.error('[uploads.create]', err.message);
      res.status(500).json({ error: 'Upload failed. Please try again.' });
    }
  });

// Body too large / wrong type from express.raw -> friendly messages
uploads.use((err, req, res, next) => {
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'That photo is too large even after compression. Please choose a smaller one.' });
  next(err);
});

const images = express.Router();
images.get('/:id', [param('id').isString().isLength({ min: 10, max: 40 }).matches(/^[A-Za-z0-9]+$/), handleValidation], async (req, res) => {
  try {
    const doc = await db.collection('images').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ error: 'Image not found' });
    const { data, contentType } = doc.data();
    res.set({
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=31536000, immutable', // ids never change, so cache forever
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'cross-origin',          // the website is on a different origin
      'Content-Security-Policy': "default-src 'none'",
    });
    res.send(Buffer.from(data));
  } catch (err) {
    console.error('[images.get]', err.message);
    res.status(500).json({ error: 'Could not load image' });
  }
});

/**
 * Validator helper: accepts only photos uploaded through this API by the same user
 * (plus legacy Firebase Storage URLs and the bundled /demo photos).
 */
async function assertOwnImage(url, req) {
  if (typeof url !== 'string') throw new Error('Invalid photo');
  if (/^https:\/\/(firebasestorage\.googleapis\.com|storage\.googleapis\.com)\//.test(url)) return true;
  if (/^\/demo\/[\w.-]+\.(jpe?g|png|webp)$/i.test(url)) return true;
  const m = url.match(/^(https?:\/\/[^/]+)\/api\/images\/([A-Za-z0-9]{10,40})$/);
  if (!m || m[1] !== apiBase(req)) throw new Error('Photos must be uploaded through Re:Play.');
  const doc = await db.collection('images').doc(m[2]).get();
  if (!doc.exists || doc.data().ownerId !== req.user?.uid) throw new Error('Photos must be uploaded through Re:Play.');
  return true;
}

module.exports = { uploads, images, assertOwnImage };
