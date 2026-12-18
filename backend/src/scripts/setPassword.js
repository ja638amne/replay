// Sets a new password for one account (typed here, shown only as *, never stored) and signs it out everywhere.
// Run from the backend folder:  node src/scripts/setPassword.js admin@replay.test
function askHidden(question, input = process.stdin, output = process.stdout) {
  return new Promise((resolve, reject) => {
    let value = '';
    output.write(question);
    input.setRawMode(true);
    input.setEncoding('utf8');
    input.resume();
    const finish = (fn, arg) => {
      input.removeListener('data', onData);
      input.setRawMode(false);
      input.pause();
      output.write('\n');
      fn(arg);
    };
    function onData(chunk) {
      if (chunk.startsWith('\u001b')) return; // arrow and function keys
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') return finish(resolve, value);
        if (ch === '\u0003') return finish(reject, new Error('Cancelled. Nothing was changed.'));
        if (ch === '\b' || ch === '\u007f') {
          if (value) { value = value.slice(0, -1); output.write('\b \b'); }
        } else if (ch >= ' ') { value += ch; output.write('*'); }
      }
    }
    input.on('data', onData);
  });
}

async function main() {
  const email = process.argv[2];
  if (!email || !process.stdin.isTTY) throw new Error('Run this in a normal PowerShell window: node src/scripts/setPassword.js <email>');
  console.log('Connecting, please wait...');
  require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env'), quiet: true });
  const { auth } = require('../lib/firebase');
  const user = await auth.getUserByEmail(email);
  for (;;) {
    const a = await askHidden(`\nNew password for ${email} (12 or more characters): `);
    if (a.length < 12) { console.log(`That was ${a.length} characters. Please use 12 or more.`); continue; }
    if (a !== await askHidden('Type the same password again: ')) { console.log('The two did not match. Please try again.'); continue; }
    await auth.updateUser(user.uid, { password: a });
    await auth.revokeRefreshTokens(user.uid);
    console.log('\nPassword changed.');
    return;
  }
}

if (require.main === module) main().then(() => process.exit(0)).catch((err) => { console.error(err.message); process.exit(1); });
module.exports = { askHidden };
