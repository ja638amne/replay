// Publishes firestore.rules using the Admin SDK. Usage: node src/scripts/deployFirestoreRules.js
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const fs = require('fs');
const path = require('path');
const { admin } = require('../lib/firebase');

(async () => {
  const root = path.resolve(__dirname, '../../..');
  const fsRules = await admin.securityRules().releaseFirestoreRulesetFromSource(fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8'));
  console.log(`Firestore rules published: ${fsRules.name}`);
  process.exit(0);
})().catch(err => {
  console.error('Failed to publish rules:', err.message);
  process.exit(1);
});
