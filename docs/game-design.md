# Patch Boys thank-you game

## Why
A thank-you the client sends to customers: a quick bit of fun that keeps The Patch Boys in mind.

## Game
A single web page, played on a phone, against a computer opponent that picks at random.
The screen always says "opponent", never "computer".

Choices: Mud, Tape, Sponge.

| Matchup | If you win | If the opponent wins |
|---|---|---|
| Mud beats Tape | "You win! Your mud buried the opponent's tape." | "Opponent wins. Their mud buried your tape." |
| Tape beats Sponge | "You win! Your tape gummed up the opponent's sponge." | "Opponent wins. Their tape gummed up your sponge." |
| Sponge beats Mud | "You win! Your sponge wiped away the opponent's mud." | "Opponent wins. Their sponge wiped away your mud." |

Same pick: "You both picked mud. Go again!" (tape, sponge likewise). The round does not count.

## Match
Best of 3: the first to two round wins takes the match.
After a pick, both tools are thrown at a 3D drywall wall and the winner covers or wipes the loser.
Without 3D support, the three flat icons tumble, then the two picks face off.
Then each round shows who won, why, and the running score, then waits for "Next round".
The match ends with "You won best of 3! You're an official Patch Boy!" or "Your Opponent won best of 3... Play again to see if you can become a Patch Boy!",
on a card over the dimmed game, with "Play again" below it and the logo at the bottom.

## Approaches
- Plain web page (chosen): nothing to install, small and quick to load.
- Game engine such as Phaser: more than three buttons and some text need.

## Not now
Accounts, prizes, data collection, leaderboards, live two-player play.

The 3D wall and send-a-link friend challenge are described in
docs/superpowers/specs/2026-12-30-3d-wall-and-friend-challenge-design.md.

## Waiting on the client
Logo, colors, which location, whether the franchise must approve, and any contact button.
The 3D art is drawn in code.
