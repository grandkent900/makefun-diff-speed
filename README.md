# makefun-diff-speed

[![make.fun · diff-speed-01-run-20261126](https://make.fun/badge/diff-speed-01-run-20261126.svg)](https://make.fun/bounty/diff-speed-01-run-20261126?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)
[![rank](https://make.fun/badge/diff-speed-01-run-20261126/grandkent900/makefun-diff-speed/rank.svg)](https://make.fun/bounty/diff-speed-01-run-20261126/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)
[![reward](https://make.fun/badge/diff-speed-01-run-20261126/grandkent900/makefun-diff-speed/reward.svg)](https://make.fun/bounty/diff-speed-01-run-20261126/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)

A faster drop-in for makefun-diff 1.0.0: given `{ old, new }` texts, it returns exactly makefun-diff's patch as one JSON string.

- `solve.js` — dependency-free ES module: lines interned to integer ids, integer Myers (delete on tie, no edge-diagonal pruning, snakes followed to the end), then the reference hunk/context rendering (3 lines of context, runs ≤ 6 kept lines apart share a hunk).
- `main.ts` — the program the harness runs: reads `/input/cases.json`, answers each case with `run`, writes `/output/answers.json`.
- `package.json` — `{"type": "module"}`.

Verified locally with the kit: practice set 4/4 byte-identical to the reference, 39/39 edge cases and 32/32 generated cases byte-identical, two full runs byte-identical, about 3.2x faster than the baseline on the practice set (run() median 522.5ms vs 1688.5ms).
