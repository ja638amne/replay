require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const { Storage } = require('@google-cloud/storage');

const storage = new Storage({
  credentials: {
    project_id:   process.env.FIREBASE_PROJECT_ID,
    private_key:  process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    client_email: process.env.FIREBASE_CLIENT_EMAIL,
  },
  projectId: process.env.FIREBASE_PROJECT_ID,
});

const BUCKET = `${process.env.FIREBASE_PROJECT_ID}.firebasestorage.app`;

const CORS = [
  {
    origin:         ['http://localhost:5173', 'http://localhost:5174'],
    method:         ['GET', 'PUT', 'POST', 'DELETE', 'HEAD', 'OPTIONS'],
    responseHeader: ['Content-Type', 'Authorization', 'Content-Length', 'x-goog-resumable'],
    maxAgeSeconds:  3600,
  },
];

async function run() {
  const bucket = storage.bucket(BUCKET);

  // Try both bucket name formats
  const names = [BUCKET, `${process.env.FIREBASE_PROJECT_ID}.appspot.com`];
  for (const name of names) {
    try {
      const b = storage.bucket(name);
      const [meta] = await b.getMetadata();
      console.log('Found bucket:', name);
      await b.setCorsConfiguration(CORS);
      console.log('CORS applied to', name);
      const [updated] = await b.getMetadata();
      console.log('CORS now:', JSON.stringify(updated.cors, null, 2));
      return;
    } catch (e) {
      console.log(`${name} → ${e.message}`);
    }
  }
}

run().catch(err => { console.error(err.message); process.exit(1); });
