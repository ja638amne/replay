/**
 * Pushes the category, part fields, title and description from seedDemoData.js to the existing
 * demo_XX listings, without touching photos, status, views or orders.
 *
 *   node src/scripts/syncDemoListings.js
 */
const { LISTINGS } = require('./seedDemoData');
const { db } = require('../lib/firebase');
const { FieldValue } = require('firebase-admin/firestore');

async function run() {
  const batch = db.batch();
  let n = 0;
  for (let i = 0; i < LISTINGS.length; i++) {
    const [, type, subtype, brand, series, parentToy, partName, title, , condition, , , , , description] = LISTINGS[i];
    const id = `demo_${String(i).padStart(2, '0')}`;
    const ref = db.collection('listings').doc(id);
    if (!(await ref.get()).exists) continue;
    const common = { listingType: type, brand, series, title, description, condition, updatedAt: FieldValue.serverTimestamp() };
    batch.update(ref, type === 'whole_toy'
      ? { ...common, toySubtype: subtype, parentToy: FieldValue.delete(), partName: FieldValue.delete() }
      : { ...common, parentToy, partName, toySubtype: FieldValue.delete() });
    // keep the order record's copy consistent for sold demo listings
    const order = db.collection('orders').doc(`demo_order_${i}`);
    if ((await order.get()).exists) {
      batch.update(order, { listingTitle: title, listingType: type, parentToy: parentToy || null, partName: partName || null });
    }
    n++;
  }
  await batch.commit();
  console.log(`Updated ${n} demo listings.`);
}

run().then(() => process.exit(0)).catch(err => { console.error('Sync failed:', err.message); process.exit(1); });
