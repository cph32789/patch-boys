// Shows the game on the page. All rules come from rules.js.
(function () {
  const { CHOICES, playRound, newMatch, applyRound, matchWinner } = window.PatchRules;
  const el = (id) => document.getElementById(id);
  let match = newMatch();

  function showScore() {
    el('score').textContent = `You ${match.you} · Opponent ${match.opponent}`;
  }

  async function play(you) {
    const opponent = CHOICES[Math.floor(Math.random() * CHOICES.length)];
    const round = playRound(you, opponent);
    match = applyRound(match, round);
    const winner = matchWinner(match);

    el('result-body').hidden = true;
    el('choose').hidden = true;
    el('outcome').hidden = false;
    // The score and reason wait for the animation, so they don't give it away.
    await window.PatchReveal.run({ you, opponent, result: round.result });

    showScore();
    el('message').textContent = round.message;
    el('continue').hidden = Boolean(winner);
    el('continue').textContent = round.result === 'tie' ? 'Go again' : 'Next round';
    el('result-body').hidden = false;
    if (winner) showFinale(winner);
    else el('continue').focus();
  }

  // Dims the game behind a card once the match is decided.
  function showFinale(winner) {
    const lead = winner === 'you'
      ? "You won best of 3! You're an official "
      : 'Your Opponent won best of 3... Play again to see if you can become a ';
    const title = document.createElement('span');
    title.className = 'title-line';
    title.textContent = 'Patch Boy!';
    // Both endings finish on "Patch Boy!", which gets its own line.
    el('final-result').replaceChildren(lead, title);
    el('finale').showModal();
  }

  function next() {
    if (matchWinner(match)) match = newMatch();
    showScore();
    el('outcome').hidden = true;
    el('choose').hidden = false;
  }

  document.querySelectorAll('[data-choice]').forEach((button) => {
    button.addEventListener('click', () => play(button.dataset.choice));
  });
  el('continue').addEventListener('click', next);
  el('play-again').addEventListener('click', () => el('finale').close());
  // Also runs if the overlay is dismissed with the Escape key.
  el('finale').addEventListener('close', next);
  showScore();
})();
