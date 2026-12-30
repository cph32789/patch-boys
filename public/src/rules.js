// Game rules only: no page access, so they can be tested with Node.
(function (exports) {
  const CHOICES = ['mud', 'tape', 'sponge'];
  const WINS_NEEDED = 2;

  // Each choice beats one other, and `explain` says how.
  const BEATS = {
    mud: { loser: 'tape', explain: (whose, other) => `${whose} mud buried ${other} tape.` },
    tape: { loser: 'sponge', explain: (whose, other) => `${whose} tape gummed up ${other} sponge.` },
    sponge: { loser: 'mud', explain: (whose, other) => `${whose} sponge wiped away ${other} mud.` },
  };

  function playRound(you, opponent) {
    if (you === opponent) {
      return { result: 'tie', message: `You both picked ${you}. Go again!` };
    }
    if (BEATS[you].loser === opponent) {
      return { result: 'win', message: `You win! ${BEATS[you].explain('Your', "the opponent's")}` };
    }
    return { result: 'loss', message: `Opponent wins. ${BEATS[opponent].explain('Their', 'your')}` };
  }

  function newMatch() {
    return { you: 0, opponent: 0 };
  }

  function applyRound(match, round) {
    return {
      you: match.you + (round.result === 'win' ? 1 : 0),
      opponent: match.opponent + (round.result === 'loss' ? 1 : 0),
    };
  }

  function matchWinner(match) {
    if (match.you >= WINS_NEEDED) return 'you';
    if (match.opponent >= WINS_NEEDED) return 'opponent';
    return null;
  }

  Object.assign(exports, { CHOICES, playRound, newMatch, applyRound, matchWinner });
})(typeof module === 'object' ? module.exports : (window.PatchRules = {}));
