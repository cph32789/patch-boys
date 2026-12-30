# 3D Wall and Friend Challenge Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use `- [ ]`.

**Goal:** A realistic 3D drywall wall where the picks hit, plus a send-a-link friend challenge.

**Architecture:** `rules.js` unchanged. New pure `challenge.js` encodes the link. New `wall.js` (ES module,
vendored three.js) draws the scene; `sound.js` synthesizes audio; `ui.js` drives the flow and falls back
to the existing `reveal.js` icons when 3D is unavailable.

**Tech Stack:** Plain HTML/CSS/JS, three.js (vendored), node:test, Playwright for browser checks.

**Spec:** docs/superpowers/specs/2026-12-30-3d-wall-and-friend-challenge-design.md

## Global Constraints
- No server, accounts, names or data collection. No build step: `public/` is served as is.
- The screen says "opponent", never "computer". Existing win, loss, tie wording unchanged.
- Sound can be muted; reduced motion skips flight and shake; no WebGL means flat icons.

## Review Focus
- Broken or edited `?c=` value: normal game, no error.
- Share sheet unavailable or cancelled: link is copied or shown; cancel does nothing.
- WebGL or the 3D module fails: game stays playable.
- Rapid double taps during an animation: one round only.
- Small phone (360x640): wall and all three tools visible without sideways scrolling.

### Task 1: Challenge link
Files: create `public/src/challenge.js`, `tests/challenge.test.js`.
Produces: `encodeChallenge(choice, salt) -> string`, `decodeChallenge(code) -> choice | null`
(node export and `window.PatchChallenge`).
- [ ] Tests: round trip for every choice and many salts; `null`, `''`, `'zzz'`, edited codes give `null`; code never contains the choice name.
- [ ] See fail, implement, see pass, commit.

### Task 2: 3D wall and sound
Files: create `public/vendor/three.module.min.js` (+ core file and LICENSE), `public/src/wall.js`, `public/src/sound.js`.
Produces: `window.PatchWall = { ready, icons: {mud,tape,sponge: dataURL}, run({you, opponent, result}) -> Promise, finale(winner) -> Promise, reset() }`;
`window.PatchSound = { play(name), toggle() -> muted, muted }`.
- [ ] Implement; verify with Playwright screenshots of idle, each winning matchup, tie, finale; no console errors.
- [ ] Commit.

### Task 3: Game flow, sharing, layout
Files: modify `public/index.html`, `public/src/ui.js`, `public/src/styles.css`; create `public/assets/share.jpg`.
Consumes: Tasks 1 and 2.
- [ ] Challenge button, secret-pick mode, share with copy fallback, incoming `?c=` mode (one throw, tie is a stalemate), mute button, link preview tags.
- [ ] Playwright: full match, challenge round trip, bad code, no-WebGL, reduced motion, double tap, 360x640.
- [ ] Update "Not now" in docs/game-design.md. Commit.
