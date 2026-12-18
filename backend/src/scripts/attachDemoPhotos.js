/**
 * Attaches photos from frontend/public/demo/ to the existing demo listings WITHOUT re-seeding.
 * Only the `imageUrls` field is updated, so views, status, orders and any edits made while testing are kept.
 *
 *   node src/scripts/attachDemoPhotos.js
 *
 * File names are defined in seedDemoData.js (the `photo` column of LISTINGS).
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const fs = require('fs');
const { db } = require('../lib/firebase');
const { LISTINGS, PHOTO_DIR } = require('./seedDemoData');

async function run() {
  const files = fs.existsSync(PHOTO_DIR) ? new Set(fs.readdirSync(PHOTO_DIR)) : new Set();
  let attached = 0, missingDoc = 0;
  for (const [i, row] of LISTINGS.entries()) {
    const photo = row[13];
    if (!photo || !files.has(photo)) continue;
    const ref = db.collection('listings').doc(`demo_${String(i).padStart(2, '0')}`);
    const snap = await ref.get();
    if (!snap.exists) { missingDoc++; console.log(`skip ${photo}: listing ${ref.id} not found (run seedDemoData.js first)`); continue; }
    await ref.update({ imageUrls: [`/demo/${photo}`] });
    attached++;
    console.log(`attached ${photo.padEnd(24)} -> ${ref.id}  "${row[7]}"`);
  }
  console.log(`Done: ${attached} listing(s) updated${missingDoc ? `, ${missingDoc} missing` : ''}.`);
}

run().then(() => process.exit(0)).catch(err => { console.error('Attach failed:', err.message); process.exit(1); });
