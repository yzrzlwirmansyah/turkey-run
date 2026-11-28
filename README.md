# Gobble Run — The Great Turkey Escape

[![make.fun](https://make.fun/badge/c/turkey-run-game-01)](https://make.fun/c/turkey-run-game-01)

Gobble Run is my entry to the make.fun "Make the best turkey escape game" bounty: a side-scrolling chase runner where one brave turkey flees a hungry farmer across the Farmyard, the Barn and the Kitchen, aiming for the forest gate at the end of the run. The farmer chases with a Heat (suspicion) meter — run in the open and it fills until he sprints; hide in hay-bale and crate shadows and it drains while he searches. You have three feathers: fences, crates, low beams, hanging and flying carving knives, oven flame bursts and the farmer's own grab each cost one, while corn scores points, golden corn scores big, and a rare pumpkin pie restores a feather.

How to play: open `game/index.html` (or run `node serve.ts` and visit http://localhost:8080). Arrow Right/Left adjust speed, Space or Arrow Up jumps, Arrow Down ducks and slides, and holding Left while standing in a hay or crate shadow hides you. P pauses, M mutes, Enter starts and restarts. Reach 100% distance for the ESCAPED ending; lose all three feathers for the CAUGHT ending.

Layout: `game/` is the whole game (plain static files, ES modules, canvas art and WebAudio synth drawn/coded in `game/src/`, no external assets), `main.ts` is the hand-in program that copies `game/` and `screenshots/` to the output directory and writes `dossier.json` via the vendored library in `vendor/`, `serve.ts` is a small local server, and `shots.json` lists the deterministic `?shot=` scenes used for the screenshots.
