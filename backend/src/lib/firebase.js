const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId:   process.env.FIREBASE_PROJECT_ID,
      privateKeyId: process.env.FIREBASE_PRIVATE_KEY_ID,
      privateKey:  process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      clientId:    process.env.FIREBASE_CLIENT_ID,
    }),
  });
}

const db   = admin.firestore();
const auth = admin.auth();

// Helper: convert Firestore doc → plain object with id
function docToObj(doc) {
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

// Helper: convert QuerySnapshot → array of plain objects
function snapToArr(snapshot) {
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

module.exports = { db, auth, admin, docToObj, snapToArr };
