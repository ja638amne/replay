// Copies the settings the live site needs from the local .env files into the linked Vercel project.
// Values go straight to Vercel and are never printed.  Run from the RePlay folder:
//   node backend/src/scripts/pushVercelEnv.js https://your-site.vercel.app
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const root = path.resolve(__dirname, '../../..');
const site = (process.argv[2] || '').replace(/\/+$/, '');
if (!/^https:\/\/[\w.-]+$/.test(site)) { console.error('Usage: node backend/src/scripts/pushVercelEnv.js https://your-site'); process.exit(1); }

const back = dotenv.parse(fs.readFileSync(path.join(root, 'backend/.env')));
const front = dotenv.parse(fs.readFileSync(path.join(root, 'frontend/.env')));
const BACKEND = ['FIREBASE_PROJECT_ID', 'FIREBASE_PRIVATE_KEY_ID', 'FIREBASE_PRIVATE_KEY', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_CLIENT_ID', 'RESEND_API_KEY', 'RESEND_FROM'];
const vars = { FRONTEND_URL: site, PUBLIC_API_URL: site };
for (const k of BACKEND) if (back[k]) vars[k] = back[k];
for (const k of Object.keys(front)) if (k.startsWith('VITE_FIREBASE_')) vars[k] = front[k]; // VITE_API_URL stays local

let failed = 0;
for (const [name, value] of Object.entries(vars)) {
  // the value is passed on stdin, so it never appears on a command line
  const r = spawnSync(`vercel env add ${name} production --force --yes ${name.startsWith('VITE_') || name.endsWith('_URL') ? '--no-sensitive' : '--sensitive'}`, { cwd: root, input: value, shell: true, encoding: 'utf8' });
  if (r.status !== 0) failed++;
  console.log(`${r.status === 0 ? 'saved ' : 'FAILED'} ${name}`);
}
console.log(failed ? `${failed} setting(s) failed.` : 'All settings saved to Vercel.');
process.exit(failed ? 1 : 0);
