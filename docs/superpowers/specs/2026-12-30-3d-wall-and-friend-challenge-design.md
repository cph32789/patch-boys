# 3D wall and friend challenge

## Why
Make the thank-you game look real, impress on first play, and give people a reason to pass it on,
so more people hear of The Patch Boys.

## Goals
- A realistic drywall wall with a hole fills the top of the screen. Mud, tape and sponge look like real objects.
- Each round both picks hit the wall: mud splats with a wet shine, tape rips off the roll, sponge wipes.
  The winner covers or clears the loser's mark. Sound and screen shake.
- Winning a match patches and paints the hole and stamps the logo on the wall.
- "Challenge a friend": pick a hidden tool, send a link. The friend picks, sees the same animation
  and result, then can challenge someone else or play a normal match.

## Non-goals
Accounts, server, names, data collection, leaderboards, prizes, live two-player play.

## Anti-goals
Slow to load on a phone. Unplayable without sound, motion or 3D.

## Rules
- Game rules and the win, loss and tie wording are unchanged. The screen says "opponent", never "computer".
- A challenge is one throw. A tie is a stalemate with an invitation to challenge back.
- The link hides the pick from a glance, not from someone determined. Fine with no prizes.
- Sound can be muted. Reduced motion skips the flight and shake. Without 3D support, the flat icons are used.

## Approaches
- Real-time 3D (three.js, chosen): realistic light and shadow, every outcome animates, textures drawn
  in code so the download stays small. Costs one library and more code.
- Flat canvas drawing: smaller, but cannot reach the realism asked for.
- Pre-rendered video per matchup: most photographic, but heavy to load and needs footage we do not have.

## Left to the builder
Camera, timing, textures, sound design, layout, link preview image.

## Replaces
"Playing against a friend" and "publishing online" under "Not now" in docs/game-design.md.
