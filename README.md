# videnforge

Run the game with `npm install` and `npm run dev`. The game builds with `npm run build`.

The build includes `public/robots.txt` to opt out of GPTBot and Google-Extended.
Deploy it at the domain root (`/robots.txt`), even if the game is hosted in a
subdirectory. These rules rely on crawler compliance and do not prevent copying.

Use the sound button or **M** to mute the woodland soundtrack and ambient sounds.

Music: “Bamboo Forest” by [Marcelo Fernandez](https://soundcloud.com/marcelofernandezmusic),
from [OpenGameArt](https://opengameart.org/content/bamboo-forest), licensed under
[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The distributed MP3 is the site's transcoded preview.
Forest ambience: “Autumn Forest Morasko”, from [AustralWaves' field recordings](https://opengameart.org/content/cc0-nature-rain-water-ambiences-11-long-field-recordings-%C2%B7-52-min), [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
Bag lift sound: “EFFORT SOUNDS (Male) - Audio Pack” by [VoiceBosch](https://opengameart.org/content/effort-sounds-male-audio-pack), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Question data

The simulated database is `src/game/worlds/jungle/questions.json`. Vite bundles this file with the game; it is not a live database or API. Restarting a playthrough shuffles questions, answer positions, and compatible activities while keeping the world continuous.

Each entry needs a unique `id` containing letters, numbers, underscores, or hyphens:

- `multiple-choice`: `question` and two or three `answers`, each with `label`, `correct`, and `message`. Exactly one answer must be correct.
- `true-false`: `statement`, boolean `truth`, and `explanation`. These can appear as choices or as a dragon encounter.
- `sorting`: `question`, two distinct `categories`, and two `items`. Each item has a unique `id` within the sorting entry, a `label`, a matching `category`, and an `explanation`.

Three compatible multiple-choice questions may be grouped into a guardian encounter. Sorting items each count as one question. Invalid data stops the game with an error instead of silently changing the answers.

For hanging-answer activities, jump and slash an answer rope with **J** (or **ATQ** on touch). Cut wrong answers fall, leaving the other answers available. At a guardian, jump into the correct brick for each of the three questions, then slash the tree to clear the path. In platform activities, climb the sliding lower steps and stand on an answer above.

With Node.js 22.12 or newer, run the planner tests with:

```sh
node --experimental-strip-types --test tests/*.test.mjs
```
