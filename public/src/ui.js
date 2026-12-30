// Shows the game on the page. All rules come from rules.js.
(function () {
  const { CHOICES, playRound, newMatch, applyRound, matchWinner } = window.PatchRules;
  const { encodeChallenge, decodeChallenge } = window.PatchChallenge;
  const el = (id) => document.getElementById(id);

  // mode: 'match' (best of 3), 'picking' (choosing a secret throw) or 'challenged'.
  const code = new URLSearchParams(location.search).get('c');
  const friendPick = decodeChallenge(code);
  let brokenLink = code !== null && !friendPick;
  let mode = friendPick ? 'challenged' : 'match';
  let match = newMatch();
  let busy = false;
  let link = '';
  // Taps before this time are ignored: a double tap on the last button lands on a tool.
  let readyAt = 0;

  function showScore() {
    el('score').hidden = mode !== 'match';
    el('score').textContent = `You ${match.you} · Opponent ${match.opponent}`;
  }

  // The screen where a tool gets picked, worded for the current mode.
  function showChoose() {
    el('outcome').hidden = true;
    el('send').hidden = true;
    el('choose').hidden = false;
    el('intro').textContent = {
      match: 'Best of 3. First to win two rounds takes the match.',
      picking: "Your friend won't see this until they've thrown.",
      challenged: 'A friend threw something at your wall. One throw decides it.',
    }[mode];
    if (brokenLink) el('intro').textContent = "That challenge link didn't work, so ask your friend to send it again. Here's a normal match.";
    el('prompt').textContent = mode === 'picking' ? 'Pick your secret tool' : 'Pick your tool';
    el('challenge').hidden = mode !== 'match';
    el('cancel').hidden = mode === 'match';
    el('cancel').textContent = mode === 'picking' ? 'Back to the game' : 'Skip and play a match';
    showScore();
    if (window.PatchWall) window.PatchWall.reset();
  }

  function startMatch() {
    readyAt = performance.now() + 350;
    mode = 'match';
    match = newMatch();
    // Drop the challenge code so a reload starts a normal game.
    history.replaceState(null, '', location.pathname);
    showChoose();
  }

  function startChallenge() {
    readyAt = performance.now() + 350;
    brokenLink = false;
    mode = 'picking';
    match = newMatch();
    history.replaceState(null, '', location.pathname);
    showChoose();
  }

  function lockIn(choice) {
    const url = new URL(location.pathname, location.href);
    url.searchParams.set('c', encodeChallenge(choice, Math.floor(Math.random() * 1296)));
    link = url.href;
    el('choose').hidden = true;
    el('send').hidden = false;
    el('share-status').textContent = '';
    el('share-link').hidden = true;
    el('share').focus();
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      el('share-status').textContent = 'Link copied. Paste it into a text or post.';
    } catch {
      el('share-status').textContent = 'Copy this link and send it:';
      el('share-link').value = link;
      el('share-link').hidden = false;
      el('share-link').focus();
      el('share-link').setSelectionRange(0, link.length);
    }
  }

  async function share() {
    if (!navigator.share) return copyLink();
    try {
      await navigator.share({ title: 'Mud, Tape, Sponge', text: 'I threw first. Can you beat my pick?', url: link });
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (error.name !== 'AbortError') await copyLink();
    }
  }

  async function play(you) {
    if (busy || performance.now() < readyAt) return;
    brokenLink = false;
    window.PatchSound.unlock();
    if (mode === 'picking') return lockIn(you);

    busy = true;
    const challenged = mode === 'challenged';
    const opponent = challenged ? friendPick : CHOICES[Math.floor(Math.random() * CHOICES.length)];
    const round = playRound(you, opponent);
    if (!challenged) match = applyRound(match, round);
    const winner = challenged ? null : matchWinner(match);

    el('result-body').hidden = true;
    el('choose').hidden = true;
    el('outcome').hidden = false;
    el('picks').textContent = '';
    // The score and reason wait for the animation, so they don't give it away.
    const wall = window.PatchWall;
    el('flat').hidden = Boolean(wall);
    if (!wall) el('stage').hidden = true;
    if (wall) {
      el('stage').scrollIntoView({ block: 'nearest' });
      el('picks').textContent = `You: ${you} · Opponent: ${opponent}`;
      await wall.run({ you, opponent, result: round.result });
      // If the phone dropped 3D mid-throw, show the picks with the flat icons.
      if (!window.PatchWall) {
        el('flat').hidden = false;
        await window.PatchReveal.run({ you, opponent, result: round.result });
      }
    } else {
      await window.PatchReveal.run({ you, opponent, result: round.result });
    }

    showScore();
    el('message').textContent = challenged && round.result === 'tie' ? `Stalemate! You both picked ${you}.` : round.message;
    el('continue').hidden = Boolean(winner);
    if (challenged) el('continue').textContent = 'Play a full match';
    else el('continue').textContent = round.result === 'tie' ? 'Go again' : 'Next round';
    el('challenge-back').hidden = !challenged;
    el('challenge-back').textContent = 'Challenge them back';
    el('result-body').hidden = false;
    if (wall && round.result !== 'tie') window.PatchSound.play(round.result);

    if (winner) {
      // Let the last throw be seen before the wall changes.
      await new Promise((resolve) => setTimeout(resolve, 1300));
      el('result-body').hidden = true;
      el('picks').textContent = '';
      if (window.PatchWall) await window.PatchWall.finale(winner);
      showFinale(winner);
    } else {
      (challenged ? el('challenge-back') : el('continue')).focus({ preventScroll: true });
    }
    busy = false;
  }

  // A card over the game once the match is decided.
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
    if (mode === 'challenged' || matchWinner(match)) startMatch();
    else {
      readyAt = performance.now() + 350;
      showChoose();
    }
  }

  function showMute() {
    const { muted } = window.PatchSound;
    el('mute').textContent = muted ? '🔇' : '🔊';
    el('mute').setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
  }

  document.querySelectorAll('[data-choice]').forEach((button) => {
    button.addEventListener('click', () => play(button.dataset.choice));
  });
  el('continue').addEventListener('click', next);
  el('challenge').addEventListener('click', startChallenge);
  el('challenge-back').addEventListener('click', startChallenge);
  el('cancel').addEventListener('click', startMatch);
  el('send-back').addEventListener('click', startMatch);
  el('share').addEventListener('click', share);
  el('play-again').addEventListener('click', () => el('finale').close());
  el('finale-challenge').addEventListener('click', () => {
    el('finale').close('challenge');
  });
  // Also runs if the card is dismissed with the Escape key.
  el('finale').addEventListener('close', () => {
    const choseChallenge = el('finale').returnValue === 'challenge';
    el('finale').returnValue = '';
    if (choseChallenge) startChallenge();
    else startMatch();
  });
  el('mute').addEventListener('click', () => {
    window.PatchSound.toggle();
    showMute();
  });

  // Once the 3D tools exist, their pictures replace the flat icons on the buttons.
  window.addEventListener('wall-ready', () => {
    document.querySelectorAll('[data-choice]').forEach((button) => {
      const picture = new Image();
      picture.src = window.PatchWall.icons[button.dataset.choice];
      picture.alt = '';
      button.querySelector('svg').replaceWith(picture);
    });
  });

  // The wall's space is held while 3D loads; give it up if 3D never arrives.
  window.addEventListener('load', () => {
    if (!window.PatchWall) el('stage').hidden = true;
  });

  showMute();
  showChoose();
})();
