const test = require('node:test');
const assert = require('node:assert');
const { CHOICES, playRound, newMatch, applyRound, matchWinner } = require('../public/src/rules.js');

test('each choice beats exactly one and loses to one', () => {
  const beats = { mud: 'tape', tape: 'sponge', sponge: 'mud' };
  for (const [winner, loser] of Object.entries(beats)) {
    assert.strictEqual(playRound(winner, loser).result, 'win');
    assert.strictEqual(playRound(loser, winner).result, 'loss');
  }
});

test('every outcome is explained', () => {
  assert.strictEqual(playRound('sponge', 'mud').message, "You win! Your sponge wiped away the opponent's mud.");
  assert.strictEqual(playRound('mud', 'sponge').message, 'Opponent wins. Their sponge wiped away your mud.');
  assert.strictEqual(playRound('tape', 'tape').message, 'You both picked tape. Go again!');
  for (const mine of CHOICES) {
    for (const theirs of CHOICES) assert.ok(playRound(mine, theirs).message);
  }
});

test('first to two round wins takes the match, and ties do not count', () => {
  let match = newMatch();
  match = applyRound(match, playRound('mud', 'tape'));
  match = applyRound(match, playRound('mud', 'mud'));
  assert.deepStrictEqual(match, { you: 1, opponent: 0 });
  assert.strictEqual(matchWinner(match), null);
  match = applyRound(match, playRound('tape', 'sponge'));
  assert.strictEqual(matchWinner(match), 'you');
  assert.strictEqual(matchWinner({ you: 1, opponent: 2 }), 'opponent');
});
