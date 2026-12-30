// Animates a round: the three tools tumble, then the two picks face off.
// It only draws; who won is decided by rules.js.
(function () {
  const SHUFFLE_MS = 1400;
  const FACEOFF_MS = 900;
  const el = (id) => document.getElementById(id);
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function showPick(side, label, choice, outcome) {
    const figure = el(side);
    figure.className = outcome;
    figure.querySelector('use').setAttribute('href', `#icon-${choice}`);
    figure.querySelector('figcaption').textContent = `${label}: ${choice}`;
  }

  async function run({ you, opponent, result }) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const [yours, theirs] = { win: ['won', 'lost'], loss: ['lost', 'won'], tie: ['tied', 'tied'] }[result];

    el('faceoff').hidden = true;
    el('faceoff').classList.remove('decided');
    el('shuffle').hidden = reduced;
    if (!reduced) await wait(SHUFFLE_MS);

    showPick('you-side', 'You', you, yours);
    showPick('opponent-side', 'Opponent', opponent, theirs);
    el('shuffle').hidden = true;
    el('faceoff').hidden = false;
    await wait(FACEOFF_MS);
    el('faceoff').classList.add('decided');
  }

  window.PatchReveal = { run };
})();
