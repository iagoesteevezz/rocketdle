<div align="center">

<img src="public/apple-touch-icon.png" width="96" alt="Rocketdle logo" />

# Rocketdle

**Daily Rocket League guessing games. One new puzzle every day, the same for everyone.**

### [▶ Play now at iagoestevez.com/rocketdle](https://iagoestevez.com/rocketdle/)

Free · No sign-up · Works on phone and desktop

<img src="docs/screenshots/home.webp" alt="Rocketdle home page" width="820" />

</div>

---

## What is Rocketdle?

If you like Wordle or Loldle and you play Rocket League, this is for you. Every day at
**midnight UTC** there's a new secret to find in each game mode. Make a guess, read the clues,
and try to get it in as few tries as you can. You have **8 guesses** per puzzle. Then share your result with your friends or your
team without spoiling the answer.

Everything you guess is a real item from the game: cars, wheels, boosts, goal explosions,
decals, trails, toppers and antennas, with their real pictures and rarities.

## The game modes

### 🔎 Classic: guess the item

Type any item. Each guess shows how it compares with the secret item across **type, rarity,
release year, season, origin, paintable and tradable**. Follow the colours and arrows until you
find it.

<img src="docs/screenshots/classic.webp" alt="Classic mode with a few guesses" width="820" />

| Colour | Meaning |
| :---: | --- |
| 🟩 | Exact match |
| 🟨 | Close: same family (e.g. Body and Wheels), one rarity tier away, or one year / one season apart |
| 🟥 | No match |
| ⬆️ ⬇️ | The secret is rarer / newer (⬆️) or less rare / older (⬇️) |

Stuck? A **first-letter hint** unlocks after 3 guesses, and the **shape of the name** after 6.

### 🚗 Silhouette: name the car from its shadow

A car body is shown as a solid silhouette. Guess the car. A guess in **yellow** shares the
secret car's hitbox (Octane, Dominus, Plank, Breakout, Hybrid or Merc). After 3 guesses the hitbox
is revealed, and after 6 the colours start to show through.

<img src="docs/screenshots/silhouette.webp" alt="Silhouette mode" width="620" />

### 💥 Goal Explosion: name the explosion from a zoomed-in frame

You start with a tight, blurry close-up of a goal explosion. Every wrong guess **pulls the camera
back** and sharpens the picture. Yellow means your guess has the same rarity. The rarity unlocks
after 3 guesses and the first letter after 6.

<img src="docs/screenshots/explosion.webp" alt="Goal Explosion mode" width="620" />

### ⚖️ Higher or Lower: which one is rarer?

Two real items face off. Pick the one with the **higher rarity**: Common, Uncommon, Rare, Very Rare,
Import, Exotic, Black Market. The daily game is **10 matchups** scored out of 10. Practice is an
endless run that ends on your first mistake.

<img src="docs/screenshots/rarer.webp" alt="Higher or Lower mode" width="820" />

### Out of guesses?

Classic, Silhouette and Goal Explosion give you **8 turns**. No idea? Press **Skip this guess** to
use up a turn without naming anything, and the hints come sooner. Run out of turns and the game
shows you the answer, but your daily streak goes back to zero.

### Coming later

- **Rank by Clip:** watch a gameplay clip and guess the player's rank.
- **Boost Sound:** name the boost from its sound.

## Daily puzzles, practice and streaks

- **Daily:** one puzzle per mode each day, the same for every player. Your progress is saved in
  your browser, so you can close the tab and come back.
- **Practice:** unlimited rounds with random items. It never touches your daily streak.
- **Streaks and stats:** solve the daily puzzle on consecutive days to build a streak. Missing a
  day or running out of guesses resets it. The stats
  button shows your guess distribution for each mode.
- **Share:** after you win, tap **Share result** to copy a spoiler-free grid, ready for Discord,
  WhatsApp or X:

```
Rocketdle #4 · Classic 🚀
Solved in 4/8

🟥⬆️⬆️⬆️🟥🟩🟩
🟨⬆️⬆️⬆️🟩🟩🟩
🟩🟩⬆️⬆️🟩🟩🟩
🟩🟩🟩🟩🟩🟩🟩

https://iagoestevez.com/rocketdle/
```

## Made for your phone too

<img src="docs/screenshots/mobile.webp" alt="Rocketdle on a phone" width="260" />

There's a **colourblind mode** (orange and blue instead of green and yellow) and a
**reduce motion** option in the settings. You can also add Rocketdle to your home screen, and it
gets its own icon.

## Follow the project

Rocketdle is made by **[@iagoesteevezz](https://github.com/iagoesteevezz)**. Follow on GitHub to
see new modes first, and feel free to open an issue with ideas or problems you spot.

---

## Credits

Rocketdle is a fan project. It's **not affiliated with or endorsed by Psyonix or Epic Games**.
Rocket League and all item names and artwork belong to Psyonix / Epic Games.

- Item data: [rocketleagueapi/items](https://github.com/rocketleagueapi/items) (LGPL-3.0)
- Item pictures: [OpenRLApi](https://github.com/bitsfdb/OpenRLApi)
- Background: official Rocket League screenshot (Steam store page), © Psyonix / Epic Games
- Rank icons: Rocket League, © Psyonix / Epic Games (files from [zomlit/RLStats](https://github.com/zomlit/RLStats))
- Release dates and origins: [RL Garage](https://rocket-league.com/items) and the
  [Rocket League Wiki](https://rocketleague.fandom.com/) (CC BY-SA). The release history data in
  `src/data/history.json` is shared under CC BY-SA.

## For developers

Built with React, TypeScript and Vite. It's a static site: no server and no account, and progress
is stored in `localStorage`.

```sh
npm install
npm run dev      # local dev server
npm test         # unit tests
npm run build    # production build in dist/
```

The item data and pictures are generated ahead of time and committed, so the site never calls an
API while you play. To refresh them, run `npm run items:build`, then `npm run items:history`
(Classic and Higher or Lower), and `npm run modes:build` (Silhouette and Goal Explosion). Each
script explains its sources and filters at the top of the file in `scripts/`.

Every push to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`.
