/**
 * Seeds realistic demo content so the marketplace looks alive (screenshots, presentation, UAT warm-up).
 * Everything created here is tagged `demo: true` / ids prefixed `demo_` so it can be removed cleanly.
 *
 *   node src/scripts/seedDemoData.js           -> create / refresh demo data
 *   node src/scripts/seedDemoData.js --clear   -> remove all demo data and demo accounts
 *
 * Photos: put image files in frontend/public/demo/ and reference them in the `photo` field below
 * (e.g. 'optimus-arm.jpg'). Missing files are skipped automatically.
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const fs = require('fs');
const path = require('path');
const { db, auth } = require('../lib/firebase');
const { Timestamp, FieldValue } = require('firebase-admin/firestore');

const PHOTO_DIR = path.resolve(__dirname, '../../../frontend/public/demo');
const DEMO_PASSWORD = process.env.DEMO_PASSWORD; // set in backend/.env
function requireDemoPassword() {
  if (!DEMO_PASSWORD || DEMO_PASSWORD.length < 8) throw new Error('Set DEMO_PASSWORD in backend/.env (8 or more characters).');
  return DEMO_PASSWORD;
}
const DAY = 86400000;
const ago = (days, hours = 0) => Timestamp.fromMillis(Date.now() - days * DAY - hours * 3600000);

const SELLERS = [
  { key: 'kenji',  email: 'kenji.toys@replay.test',  username: 'kenji_bricksbots', displayName: 'Kenji · Bricks & Bots', location: 'Kuching, Sarawak', verified: true,  bio: 'LEGO and Transformers collector for 15 years. Every part checked before shipping.' },
  { key: 'aisyah', email: 'aisyah.kits@replay.test', username: 'aisyah_gunpla',    displayName: 'Aisyah Model Kits',     location: 'Kuala Lumpur',     verified: true,  bio: 'Gunpla builder. Selling spare runners, weapons and leftover parts from my builds.' },
  { key: 'ravi',   email: 'ravi.vault@replay.test',  username: 'ravis_toy_vault',  displayName: "Ravi's Toy Vault",      location: 'Penang',           verified: false, bio: 'Vintage and discontinued toys, mostly 90s and 2000s.' },
  { key: 'mei',    email: 'meiling.hobby@replay.test', username: 'meiling_hobby',  displayName: 'Mei Ling Hobby Corner', location: 'Sibu, Sarawak',    verified: true,  bio: 'Tamagotchi, Digimon and Beyblade. Fast replies, careful packing.' },
];
const BUYERS = [
  { key: 'daniel', email: 'daniel.buyer@replay.test', username: 'daniel_collects', displayName: 'Daniel Tan' },
  { key: 'farah',  email: 'farah.buyer@replay.test',  username: 'farah_f',         displayName: 'Farah Aziz' },
];

// [sellerKey, type, subtype|null, brand, series, parentToy, partName, title, price, condition, negotiable, daysAgo, views, photo, description]
const LISTINGS = [
  ['kenji', 'spare_part', null, 'Transformer', 'G1', 'Optimus Prime', 'Left arm', 'Optimus Prime G1 left arm, original', 45, 'good', true, 0.1, 38, 'optimus-arm.jpg', 'Left arm from my 1984 G1 Optimus Prime. I bought a second complete Optimus, so this one is going as parts. No cracks and the shoulder peg is not stressed. Light play wear on the fist, see photo. Arm only, the rest of the figure is not included.'],
  ['kenji', 'spare_part', null, 'Transformer', 'Studio Series', 'Bumblebee', 'Blaster weapon', 'Bumblebee Studio Series blaster', 18, 'like_new', true, 1, 22, 'bumblebee-blaster.jpg', 'Blaster from a Studio Series Bumblebee. I displayed the figure without it, so it was never pushed into the hand and the peg has no white stress marks. Blaster only, no figure.'],
  ['kenji', 'whole_toy', 'discontinued', 'Transformer', 'G1', null, null, 'Soundwave G1 with Buzzsaw, complete', 520, 'good', true, 3, 141, 'soundwave.jpg', 'G1 Soundwave with Buzzsaw, shoulder cannon and hand gun. The cassette door spring still works and Buzzsaw transforms fine. Stickers are about 90 percent, slight yellowing on the cassette door. Loose, no box.'],
  ['kenji', 'spare_part', null, 'LEGO', 'Star Wars', 'Millennium Falcon 75192', 'Radar dish', 'Radar dish assembly for set 75192', 35, 'like_new', false, 2, 17, 'lego-radar.jpg', 'Round radar dish (classic trilogy version) from the UCS Millennium Falcon 75192. Built once for display, then I switched to the other dish. All pieces present and clean. I can send it built or bagged.'],
  ['kenji', 'whole_toy', 'in_production', 'LEGO', 'City', null, null, 'LEGO City minifigures, lot of 12', 42, 'good', true, 5, 63, 'lego-minifigs.jpg', 'Twelve complete LEGO City minifigures from police, fire and construction sets, each with hair or a helmet. Two torsos have light print wear, the rest are clean. Mixed lot, please check the photo for exactly which figures you get.'],
  ['kenji', 'whole_toy', 'discontinued', 'LEGO', 'Technic', null, null, 'LEGO Technic 42143 Ferrari Daytona SP3, sealed', 1650, 'brand_new', true, 6, 210, 'lego-technic.jpg', 'Factory sealed, never opened. One corner of the box has light shelf wear from storage. This set is retired, so it is priced close to current market. Collect in Kuching, or I ship it double-boxed.'],

  ['aisyah', 'spare_part', null, 'Gundam', 'RX-78', 'RX-78-2 MG 3.0', 'Beam rifle', 'MG RX-78-2 3.0 beam rifle', 25, 'like_new', true, 0.3, 29, 'gundam-rifle.jpg', 'Beam rifle from the Master Grade RX-78-2 Ver. 3.0. Built and unpainted, nub marks sanded. Fits the Ver. 3.0 hands. I have not tried it on other versions.'],
  ['aisyah', 'spare_part', null, 'Gundam', 'RX-78', 'RX-78-2 MG 3.0', 'Left arm', 'MG RX-78-2 3.0 left arm, built', 38, 'good', true, 1.5, 41, 'gundam-arm.jpg', 'Built left arm with hand parts, left over after I swapped in a painted arm on my own kit. Light panel lining, no topcoat. The elbow joint is still firm and holds poses.'],
  ['aisyah', 'spare_part', null, 'Gundam', 'Wing', 'Wing Zero EW RG', 'Wing binder', 'RG Wing Zero EW single wing binder', 30, 'good', false, 4, 19, 'gundam-wing.jpg', 'One right-side wing binder from the RG Wing Zero EW, with all feathers attached. The inner frame is intact and the feathers still hold their angle. Right side only.'],
  ['aisyah', 'spare_part', null, 'Gundam', 'Strike Freedom', 'Strike Freedom HG', 'Runner E', 'Strike Freedom HG runner E, unbuilt', 12, 'brand_new', true, 7, 12, 'gundam-runner.jpg', 'Spare runner E from the HG Strike Freedom, still in its original bag. Useful if you broke or lost a part from this runner. Please check the part numbers in your manual first.'],
  ['aisyah', 'whole_toy', 'in_production', 'Gundam', 'RX-78', null, null, 'PG Unleashed RX-78-2, built, with LED unit', 980, 'like_new', true, 9, 188, 'gundam-pg.jpg', 'Perfect Grade Unleashed RX-78-2, built straight from the box with no paint. The LED unit (sold separately by Bandai) is installed and working. All weapons, spare hands, manual and box included. Pickup preferred because of the size.'],

  ['ravi', 'whole_toy', 'limited_edition', 'Hot Wheels', 'Treasure Hunt', null, null, 'Hot Wheels Super Treasure Hunt 1969 Camaro', 160, 'brand_new', true, 0.6, 77, 'hotwheels-sth.jpg', 'Super Treasure Hunt 1969 Camaro, still on the card, with Real Riders tyres and Spectraflame paint. Card is flat with a small crease on the bottom corner, and the blister is clear. Shipped inside a protector case.'],
  ['ravi', 'spare_part', null, 'Hot Wheels', 'Track', 'Hot Wheels track set', 'Loop and connectors', 'Hot Wheels loop track with 8 connectors', 15, 'good', true, 2, 14, 'hotwheels-track.jpg', 'Orange loop piece and eight blue connectors from a basic Hot Wheels track set. The connectors still click in firmly. Good if your set has a broken loop or missing joiners.'],
  ['ravi', 'whole_toy', 'discontinued', 'Furby', '1998 Original', null, null, 'Original 1998 Furby, working', 220, 'fair', true, 4, 95, 'furby.jpg', 'Original 1998 Furby by Tiger Electronics. Tested with new batteries: it talks, blinks, moves its ears and reacts to the tummy sensor. Fur on the back is a little faded. No box.'],
  ['ravi', 'spare_part', null, 'Furby', '1998 Original', 'Furby 1998', 'Battery cover', 'Furby 1998 battery cover and screw', 12, 'good', false, 8, 9, 'furby-cover.jpg', 'Battery door for a 1998 Furby, with its original screw. Small scuff on the inside that is not visible when fitted. Cover only.'],
  ['ravi', 'whole_toy', 'in_production', 'Other', 'Retro', null, null, 'Reproduction wind-up tin robot, boxed', 135, 'like_new', true, 11, 54, 'tin-robot.jpg', 'Modern reproduction of a 1960s-style wind-up tin robot, not a vintage original. The wind-up works: it walks and the chest sparks. Comes with its box, which has a small dent on one side.'],
  ['ravi', 'spare_part', null, 'Transformer', 'G1', 'Megatron', 'Scope and stock', 'G1 Megatron scope and stock, both included', 85, 'good', true, 12, 48, 'megatron-scope.jpg', 'Scope and stock for G1 Megatron, both original parts, not reproductions. No broken pegs or stress marks. Barrel and silencer are not included.'],

  ['mei', 'whole_toy', 'discontinued', 'Tamagotchi', 'Connection V3', null, null, 'Tamagotchi Connection V3, blue, working', 95, 'good', true, 0.2, 66, 'tamagotchi.jpg', 'Tamagotchi Connection Version 3 in blue. Tested with a new battery: sound works, the screen is clear with no missing lines and all three buttons respond. Light scratches on the shell from use. Battery cover included.'],
  ['mei', 'spare_part', null, 'Tamagotchi', 'Connection V3', 'Tamagotchi Connection', 'Shell and buttons', 'Tamagotchi Connection front and back shell with buttons', 28, 'like_new', true, 3, 21, 'tamagotchi-shell.jpg', 'Front and back shell with all three buttons, taken from a unit whose screen stopped working. Shell is clean with no cracks. Screws included, no electronics.'],
  ['mei', 'whole_toy', 'discontinued', 'Digimon', 'Digivice', null, null, 'Digivice 1999, original, working', 150, 'good', true, 5, 102, 'digivice.jpg', 'Original 1999 Bandai Digivice from Digimon Adventure. Battery contacts cleaned, the screen is clear, and the step counter and battles work. Some paint wear around the buttons.'],
  ['mei', 'whole_toy', 'discontinued', 'Beyblade', 'Burst', null, null, 'Beyblade Burst launcher set, complete', 65, 'like_new', true, 6, 37, 'beyblade-set.jpg', 'Two Beyblade Burst tops with one launcher and ripcord. My kids used it a few times, then moved on. No cracks on the layers and the launcher pulls smoothly.'],
  ['mei', 'spare_part', null, 'Beyblade', 'Metal Fusion', 'Storm Pegasus 105RF', 'Metal wheel', 'Storm Pegasus 105RF metal wheel', 22, 'good', true, 10, 18, 'beyblade-wheel.jpg', 'Storm metal wheel from Storm Pegasus 105RF, genuine Takara Tomy. No chips on the edges. Wheel only, no face bolt, clear wheel, track or tip.'],
  ['mei', 'spare_part', null, 'Digimon', 'Digivice', 'Digivice 1999', 'Belt clip', 'Original Digivice belt clip', 10, 'fair', false, 14, 7, 'digivice-clip.jpg', 'Original belt clip from a 1999 Digivice. A little loose, but it still holds onto a belt. Clip only.'],
];

// Sold listings with completed orders and reviews: [listingIndex, buyerKey, rating, comment, daysAgo]
const SOLD = [
  [16, 'daniel', 5, 'Exactly as described and packed very well. Fits my Megatron perfectly.', 6],
  [9,  'farah',  5, 'Fast shipping and the runner was still sealed. Thank you!', 3],
  [21, 'daniel', 4, 'Good condition, took a few days to ship but seller kept me updated.', 5],
  [4,  'farah',  5, 'Lovely minifigures, my son is very happy.', 2],
];

// Want-to-Buy requests that populate the Wanted board: [buyerKey, type, brand, parentToy, partName, maxBudget, daysAgo]
const ALERTS = [
  ['daniel', 'spare_part', 'Transformer', 'Optimus Prime', 'Right arm', 60, 1],
  ['farah',  'spare_part', 'Transformer', 'Optimus Prime', 'Right arm', 50, 2],
  ['daniel', 'spare_part', 'Gundam', 'RX-78-2 MG 3.0', 'Shield', 40, 0.5],
  ['farah',  'spare_part', 'LEGO', 'Millennium Falcon 75192', 'Mandibles', 80, 3],
  ['daniel', 'whole_toy', 'Tamagotchi', null, null, 120, 4],
  ['farah',  'spare_part', 'Furby', 'Furby 1998', 'Ears', 30, 6],
  ['daniel', 'spare_part', 'Beyblade', 'Dranzer', 'Attack ring', 25, 2],
];

async function ensureUser(u, role) {
  let user;
  try { user = await auth.getUserByEmail(u.email); }
  catch { user = await auth.createUser({ email: u.email, password: requireDemoPassword(), displayName: u.displayName, emailVerified: true }); }
  await db.collection('users').doc(user.uid).set({
    uid: user.uid, email: u.email, username: u.username, displayName: u.displayName, role,
    bio: u.bio || '', location: u.location || '', avatarUrl: '', verified: !!u.verified, banned: false, demo: true,
    createdAt: ago(60),
  }, { merge: true });
  return user.uid;
}

async function clearDemo() {
  for (const col of ['listings', 'orders', 'reviews', 'wtb_alerts', 'matches', 'notifications']) {
    const snap = await db.collection(col).where('demo', '==', true).get();
    for (let i = 0; i < snap.docs.length; i += 400) {
      const b = db.batch(); snap.docs.slice(i, i + 400).forEach(d => b.delete(d.ref)); await b.commit();
    }
    console.log(`removed ${snap.size} demo docs from ${col}`);
  }
  for (const u of [...SELLERS, ...BUYERS]) {
    try {
      const user = await auth.getUserByEmail(u.email);
      await db.collection('users').doc(user.uid).delete();
      await auth.deleteUser(user.uid);
      console.log(`removed demo account ${u.email}`);
    } catch { /* not found */ }
  }
}

async function seed() {
  const ids = {};
  for (const s of SELLERS) ids[s.key] = await ensureUser(s, 'seller');
  for (const b of BUYERS) ids[b.key] = await ensureUser(b, 'buyer');
  const sellerInfo = Object.fromEntries(SELLERS.map(s => [s.key, s]));
  const photos = fs.existsSync(PHOTO_DIR) ? new Set(fs.readdirSync(PHOTO_DIR)) : new Set();

  const batch = db.batch();
  const soldIdx = new Set(SOLD.map(s => s[0]));
  LISTINGS.forEach((row, i) => {
    const [sk, type, subtype, brand, series, parentToy, partName, title, price, condition, negotiable, days, views, photo, description] = row;
    const s = sellerInfo[sk];
    batch.set(db.collection('listings').doc(`demo_${String(i).padStart(2, '0')}`), {
      title, description, brand, series, price, condition, location: s.location,
      listingType: type, isNegotiable: negotiable,
      imageUrls: photo && photos.has(photo) ? [`/demo/${photo}`] : [],
      sellerId: ids[sk], sellerName: s.displayName, sellerUsername: s.username, sellerVerified: !!s.verified,
      status: soldIdx.has(i) ? 'sold' : 'active', views,
      ...(type === 'whole_toy' ? { toySubtype: subtype } : { parentToy, partName }),
      createdAt: ago(days), updatedAt: ago(days), demo: true,
    });
  });

  const ratingAgg = {};
  SOLD.forEach(([i, bk, rating, comment, days]) => {
    const row = LISTINGS[i]; const sk = row[0];
    const orderId = `demo_order_${i}`;
    batch.set(db.collection('orders').doc(orderId), {
      listingId: `demo_${String(i).padStart(2, '0')}`, listingTitle: row[7], brand: row[3], listingType: row[1],
      partName: row[6], parentToy: row[5], buyerId: ids[bk], sellerId: ids[sk], sellerName: sellerInfo[sk].displayName,
      listPrice: row[8], amount: row[8], discountAmount: 0, provider: 'test', simulated: true,
      status: 'completed', courier: 'Pos Laju', trackingNumber: `ER${100000000 + i * 7919}MY`, reviewed: true,
      createdAt: ago(days + 4), shippedAt: ago(days + 2), receivedAt: ago(days), updatedAt: ago(days), demo: true,
    });
    batch.set(db.collection('reviews').doc(orderId), {
      orderId, listingId: `demo_${String(i).padStart(2, '0')}`, listingTitle: row[7], sellerId: ids[sk], buyerId: ids[bk],
      buyerName: BUYERS.find(b => b.key === bk).displayName, rating, comment, createdAt: ago(days), demo: true,
    });
    ratingAgg[sk] ||= { sum: 0, n: 0 }; ratingAgg[sk].sum += rating; ratingAgg[sk].n += 1;
  });

  ALERTS.forEach(([bk, type, brand, parentToy, partName, maxBudget, days], i) => {
    batch.set(db.collection('wtb_alerts').doc(`demo_alert_${i}`), {
      buyerId: ids[bk], listingType: type, brand,
      ...(parentToy && { parentToy }), ...(partName && { partName }),
      maxBudget, isActive: true, createdAt: ago(days), demo: true,
    });
  });
  await batch.commit();

  for (const s of SELLERS) {
    const agg = ratingAgg[s.key];
    await db.collection('users').doc(ids[s.key]).set(agg ? { ratingSum: agg.sum, ratingCount: agg.n } : { ratingSum: FieldValue.delete(), ratingCount: FieldValue.delete() }, { merge: true });
  }

  console.log(`Seeded ${LISTINGS.length} listings (${SOLD.length} sold with reviews), ${ALERTS.length} WTB requests, ${SELLERS.length} sellers, ${BUYERS.length} buyers.`);
  console.log(`Photos attached: ${LISTINGS.filter(r => r[13] && photos.has(r[13])).length}/${LISTINGS.length} (folder: frontend/public/demo)`);
  console.log('Demo accounts use DEMO_PASSWORD from backend/.env');
}

module.exports = { LISTINGS, PHOTO_DIR };

if (require.main === module) {
  (process.argv.includes('--clear') ? clearDemo() : seed())
    .then(() => process.exit(0))
    .catch(err => { console.error('Demo seed failed:', err.message); process.exit(1); });
}
