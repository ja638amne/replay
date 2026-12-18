require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const { db, auth } = require('../lib/firebase');

const TEST_ACCOUNTS = [
  {
    email:       'buyer@replay.test',
    password:    process.env.TEST_BUYER_PASSWORD,
    username:    'testbuyer',
    displayName: 'Test Buyer',
    role:        'buyer',
    isAdmin:     false,
  },
  {
    email:       'seller@replay.test',
    password:    process.env.TEST_SELLER_PASSWORD,
    username:    'testseller',
    displayName: 'Test Seller',
    role:        'seller',
    isAdmin:     false,
  },
  {
    email:       'admin@replay.test',
    password:    process.env.TEST_ADMIN_PASSWORD,
    username:    'testadmin',
    displayName: 'Test Admin',
    role:        'admin',
    isAdmin:     true,
  },
];

async function seed() {
  // Passwords come from backend/.env. Check all of them first, because existing accounts are deleted below.
  const missing = TEST_ACCOUNTS.filter(a => !a.password || a.password.length < 8).map(a => a.email);
  if (missing.length) throw new Error(`Set the TEST_*_PASSWORD values in backend/.env (8 or more characters) for: ${missing.join(', ')}`);

  for (const account of TEST_ACCOUNTS) {
    // Delete existing account with same email if any
    try {
      const existing = await auth.getUserByEmail(account.email);
      await auth.deleteUser(existing.uid);
      console.log(`Deleted existing: ${account.email}`);
    } catch (_) {}

    // Create Firebase Auth user
    const user = await auth.createUser({
      email:         account.email,
      password:      account.password,
      displayName:   account.displayName,
      emailVerified: true,
    });

    // Set admin custom claim if needed
    if (account.isAdmin) {
      await auth.setCustomUserClaims(user.uid, { admin: true });
    }

    // Create Firestore user document
    await db.collection('users').doc(user.uid).set({
      uid:         user.uid,
      email:       account.email,
      username:    account.username,
      displayName: account.displayName,
      role:        account.role,
      bio:         '',
      location:    '',
      avatarUrl:   '',
      verified:    account.isAdmin,
      banned:      false,
      createdAt:   new Date(),
    });

    console.log(`Created [${account.role}] ${account.email}  uid: ${user.uid}`);
  }

  console.log('\nAll test accounts ready.');
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
