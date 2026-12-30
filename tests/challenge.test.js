const test = require('node:test');
const assert = require('node:assert');
const { encodeChallenge, decodeChallenge } = require('../public/src/challenge.js');
const { CHOICES } = require('../public/src/rules.js');

test('every choice survives the link for any salt', () => {
  for (const choice of CHOICES) {
    for (let salt = 0; salt < 1296; salt++) {
      assert.strictEqual(decodeChallenge(encodeChallenge(choice, salt)), choice);
    }
  }
});

test('the code does not spell out the pick', () => {
  for (const choice of CHOICES) assert.ok(!encodeChallenge(choice, 7).includes(choice));
});

test('missing or edited codes are ignored', () => {
  const code = encodeChallenge('mud', 42);
  const edited = code.slice(0, -1) + (code.endsWith('0') ? '1' : '0');
  for (const bad of [null, undefined, '', 'zzz', 'zzzz', `${code}a`, edited]) {
    assert.strictEqual(decodeChallenge(bad), null, String(bad));
  }
});
