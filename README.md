# Whaley Rich

An idle clicker about a giant, ticklish whale with a tiny town on its back. Plain HTML, CSS and JavaScript: no engine, no dependencies, under 100 KB zipped.

## Play it

Online: https://theabdullahsaleem.github.io/Clicker-Game/

Locally: run `npm start`, then open http://localhost:8080 (needs Node.js 22 or newer).

## Features

- A whale that swims, breathes, watches your pointer, laughs when tickled and dozes off when left alone
- 10 kinds of crew, 59 upgrades and a town that grows on the whale's back
- Friendship levels that unlock three powers: Bubble Party, Pearl Rain and Whale Song
- Pirate ships to chase off, golden fish to catch and lucky "giggle" tickles worth 8x
- 12 treasures in 3 sets, 6 hats, 5 seas, goals, awards, daily quests and a daily gift

## What is in here

| Folder | Contents |
| --- | --- |
| `game/` | The game itself. `js/data.js` holds all content and balance numbers |
| `dist/upload/` | The files to upload to CrazyGames (it does not accept zips) |
| `dist/whaley-rich.zip` | The same game as one zip, for backup or other sites |
| `marketing/` | Three cover images and two preview videos in the required sizes |
| `tests/` | Rules tests and real browser tests |
| `tools/` | Local server, build, balance simulator, cover and video makers |

## Commands

| Command | What it does |
| --- | --- |
| `npm start` | Play locally |
| `npm test` | Run every test (uses installed Edge or Chrome) |
| `npm run build` | Rebuild `dist/` and check the CrazyGames limits |
| `npm run balance` | Simulate a player. `node tools/balance.mjs 7 120` = 7 clicks/s for 120 minutes |
| `npm run deploy` | Publish the committed game to GitHub Pages |
| `node tools/covers.mjs` | Redraw the covers |
| `node tools/video.mjs landscape` | Re-record a preview video (or `portrait`) |

## Submitting to CrazyGames

1. Choose HTML5 and drag in all the files from `dist/upload/`.
2. Turn on **Progress Save** (the game saves through the SDK data module).
3. Mobile: supported, both orientations.
4. Upload the files from `marketing/`.
5. Play it once in their Preview tool before submitting.

**Description**

> Meet the world's most ticklish whale! Tickle it to spout shiny pearls, then hire a crew of crabs, gulls, penguins and tiny tugboats to collect even more. Watch a little town grow on the whale's back, fill the giggle meter to set off Splash Time, catch leaping golden fish and chase off cheeky pirates. Become best friends with your whale to unlock powers like Bubble Party and Pearl Rain, and hunt for 12 hidden treasures. When you are ready, take a Deep Dive to discover new seas and earn starfish that make every journey faster. Your crew keeps working while you are away.

**Controls**

> Click or tap the whale to tickle it (hold to keep tickling). Space also works. Click the cards to hire crew and buy upgrades. Click the round buttons to use whale powers, and click pirate ships to chase them off.

**Category and tags:** Clicker. Idle, Animal, Incremental, Casual, Mouse

## Ads (only after the Full Launch invitation)

Ads are built in but switched off, because Basic Launch does not allow them. When CrazyGames invites the game to Full Launch, set `ADS_ENABLED = true` in `game/js/data.js`, delete the "ads stay off" test, run `npm run build` and upload the new files. To try them locally open http://localhost:8080/?ads

- Rewarded: optional "double it" button on the daily gift and on offline earnings
- Midgame: after a Deep Dive, never in the first five minutes

## CrazyGames checklist

| Rule | Status |
| --- | --- |
| Download under 20 MB (mobile home page), relative paths | Yes, checked by `npm run build` |
| Playable at once, GameplayStart sent | Yes |
| Readable at every listed frame size | Yes, tested |
| No fullscreen button, outside links, cross-promotion or login | Yes |
| Same speed on every refresh rate | Yes, tested |
| Saves with the Data module, safe when a guest logs in | Yes, tested |
| Obeys the site mute setting | Yes |
| Phone notch spacing, touch, audio resume | Built in; check on a real phone |
| Safari | Not tested |

## Credits

Art, sound and code were made for this game. Fonts: Whaley Cut and Whaley Hand, modified from Lilita One and Fredoka with `tools/fonts.py`, under the SIL Open Font License (see `game/fonts/`).
