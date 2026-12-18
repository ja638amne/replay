// In-app notifications (Firestore `notifications`) + transactional email (Resend).
const { Resend } = require('resend');
const { FieldValue } = require('firebase-admin/firestore');
const { db, auth } = require('../lib/firebase');
const { escapeHtml } = require('../lib/util');

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
if (!resend) console.warn('[notificationService] RESEND_API_KEY not set — emails will not be sent');

// Resend only sends from verified domains; onboarding@resend.dev works for testing (delivers to the account owner).
const FROM = process.env.RESEND_FROM || 'Re:Play <onboarding@resend.dev>';
const APP  = process.env.FRONTEND_URL || 'http://localhost:5173';

/**
 * Create an in-app notification. Never throws (notifications must not break the main action).
 * type: offer | order | match | message | review | report | system
 */
async function notify(userId, { type, title, body = '', link = '' }) {
  if (!userId) return;
  try {
    await db.collection('notifications').add({
      userId, type, title: String(title).slice(0, 140), body: String(body).slice(0, 300), link,
      isRead: false, createdAt: FieldValue.serverTimestamp(),
    });
  } catch (err) {
    console.error('[notify] failed:', err.message);
  }
}

function layout({ heading, intro, card, ctaText, ctaUrl, footer }) {
  return `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;color:#3D2E24;background:#FFFDF8">
    <p style="font-weight:800;font-size:18px;margin:0 0 24px">Re<span style="color:#8A6A12">:</span>Play</p>
    <h2 style="margin:0 0 12px;font-size:20px">${heading}</h2>
    <p style="margin:0 0 16px;line-height:1.55;color:#6B5445">${intro}</p>
    ${card ? `<div style="background:#F8F4EC;border:1px solid #E9E1D3;border-radius:10px;padding:16px 20px;margin:20px 0">${card}</div>` : ''}
    ${ctaUrl ? `<a href="${ctaUrl}" style="display:inline-block;background:#3D2E24;color:#FFFDF8;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:600">${ctaText}</a>` : ''}
    <p style="color:#9A8473;font-size:12px;margin-top:32px;line-height:1.5">${footer || 'You received this email because you have an account on Re:Play.'}</p>
  </div>`;
}

async function sendEmail(to, subject, html) {
  if (!resend || !to) return;
  try {
    // The Resend SDK reports API errors in the result instead of throwing, so check it explicitly.
    const { error } = await resend.emails.send({ from: FROM, to, subject, html });
    if (error) console.error(`[email] not sent to ${to}: ${error.message || error.name}`);
  } catch (err) {
    console.error('[email] failed:', err.message);
  }
}

async function emailOf(uid) {
  try { return (await auth.getUser(uid)).email; } catch { return null; }
}

async function sendMatchEmail({ to, buyerName, listingTitle, listingPrice, listingId, score }) {
  await sendEmail(to, 'Re:Play: a listing matches your Want-to-Buy alert', layout({
    heading: 'We found a match for your alert',
    intro: `Hi ${escapeHtml(buyerName)}, a new listing matching your Want-to-Buy alert has just been posted.`,
    card: `<p style="margin:0;font-weight:600">${escapeHtml(listingTitle)}</p>
           <p style="margin:6px 0 0;font-weight:700;font-size:17px">RM ${Number(listingPrice).toFixed(2)}</p>
           ${score ? `<p style="margin:6px 0 0;font-size:12px;color:#6B5445">Match score: ${Math.round(score * 100)}%</p>` : ''}`,
    ctaText: 'View listing', ctaUrl: `${APP}/listings/${encodeURIComponent(listingId)}`,
    footer: `You received this because you created a Want-to-Buy alert. <a href="${APP}/dashboard" style="color:#8A6A12">Manage your alerts</a>.`,
  }));
}

async function sendOrderEmail(uid, { heading, intro, items = [], total, link }) {
  const to = await emailOf(uid);
  const rows = items.map(i => `<p style="margin:0 0 4px">${escapeHtml(i.title)} <span style="float:right">RM ${Number(i.amount).toFixed(2)}</span></p>`).join('');
  await sendEmail(to, `Re:Play: ${heading}`, layout({
    heading: escapeHtml(heading), intro: escapeHtml(intro),
    card: rows + (total != null ? `<p style="margin:10px 0 0;border-top:1px solid #E9E1D3;padding-top:10px;font-weight:700">Total <span style="float:right">RM ${Number(total).toFixed(2)}</span></p>` : ''),
    ctaText: 'Open dashboard', ctaUrl: `${APP}${link || '/dashboard'}`,
  }));
}

module.exports = { notify, sendEmail, sendMatchEmail, sendOrderEmail, emailOf, layout };
