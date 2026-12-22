# Ninefold

Nine dice, three words and one local daily challenge. React, TypeScript, Vite and cannon-es. No application server required.

## Playtesting

The three-round tutorial appears once per browser. Choose Replay tutorial in How to play to repeat it. The tutorial uses scripted dice and stores only a completion or skip flag. Debug mode bypasses automatic onboarding.

Open [debug mode](https://ninefold.malcolmcrum.com/?debug) from How to play. Each load starts a random practice game. Select New seed to start another or tap the seed to enter a specific one. Back to daily restores today’s game. Practice scores do not count toward daily stats.

## Development

Use Node 24. Run `npm ci`, then `npm run dev` for practice controls. Run `npm test` for rule tests and `node audit.mjs` for the reproducible seed audit. On Linux with /usr/bin/chromium, run `node check.mjs` after building. Run `node tutorial-check.mjs`, `node debug-check.mjs` and `node skip.mjs` on the production build. For keyboard.mjs, stats-check.mjs and nine-check.mjs, first run `VITE_PRACTICE=true npm run build`.

## Cloudflare Pages

Use main as the production branch, `npm run build` as the command and `dist` as the output. Keep VITE_PRACTICE unset. Publish the entire directory, including the icons, notices, privacy page, manifest and service worker. Use HTTPS for installation and offline play. The canonical site is https://ninefold.malcolmcrum.com/. Local storage is specific to each site origin.

## Fairness and dictionary

Every throw generates nine seeded candidates before held positions are applied. Holding dice can reduce available words. The physics engine controls motion independently of the seeded outcome. For 3,000 dates beginning 2026-01-01, the audit found a solution for all three categories on 27,000 unrestricted rolls. Across 18,000 paired rerolls, no unheld letter changed due to the holds. In 1,653 of the two-die holds no 6+ word remained.

The pinned MIT-licensed an-array-of-english-words package derives from Letterpress. Of 274,937 entries, 156,294 fit the character and dice constraints. It includes uncommon words, inflections and potentially offensive vocabulary. Players enter words themselves. No word list is displayed as suggestions. See public/notices.txt for distribution notices.

## Traffic
Cloudflare Pages builds the site from this repository. The only Pages Function is POST /visit. Its invocation count in Pages Metrics approximates online page loads on the custom domain. No database or analytics keys are required. Counts include refreshes and can include bots, and exclude offline play and visitors who opt out. They do not measure unique players. Static-only exports omit the function.
