// Turns a secret pick into the code in a challenge link, and back. No page access.
// It hides the pick from a glance, not from someone determined to read it.
(function (exports) {
  const CHOICES = ['mud', 'tape', 'sponge'];
  const BASE = 36;

  // Code: two characters of salt, the shifted pick, then a check character.
  const checkFor = (salt, shifted) => ((salt * 7 + shifted * 13 + 5) % BASE).toString(BASE);

  function encodeChallenge(choice, salt) {
    const s = salt % (BASE * BASE);
    const shifted = (CHOICES.indexOf(choice) + s) % CHOICES.length;
    return s.toString(BASE).padStart(2, '0') + shifted + checkFor(s, shifted);
  }

  function decodeChallenge(code) {
    if (!/^[0-9a-z]{2}[0-2][0-9a-z]$/.test(code || '')) return null;
    const salt = parseInt(code.slice(0, 2), BASE);
    const shifted = Number(code[2]);
    if (code[3] !== checkFor(salt, shifted)) return null;
    return CHOICES[(shifted - (salt % CHOICES.length) + CHOICES.length) % CHOICES.length];
  }

  Object.assign(exports, { encodeChallenge, decodeChallenge });
})(typeof module === 'object' ? module.exports : (window.PatchChallenge = {}));
