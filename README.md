# ADA Playground

A card table of games that teach machine learning concepts. Next.js 16 (App Router), Tailwind 4 and Motion.

## Run

```bash
npm install
npm run dev                         # http://localhost:3000

docker compose up --build           # production build in Docker, http://localhost:3000
```

## Where things live

| Path | What |
|---|---|
| `src/content/cards.ts` | **Card registry** and the facets the table can be sorted by (ML type → card colour, data input, hardware) |
| `src/components/table/CardTable.tsx` | Groups cards into piles; reads `?group=` and `?lang=` from the URL |
| `src/components/table/PlayingCard.tsx` | A game card: drop-in, click to flip, symbol on the front, details and start button on the back |
| `src/components/table/RuleBook.tsx` | Sort options, drawn as a stapled rules booklet |
| `src/components/table/LanguageCard.tsx` | Language switch, a card lying in the corner (`StaticCard.tsx`) |
| `src/lib/i18n.ts` | Locales (de, en) and UI strings |
| `src/lib/motion.ts` | Card animation timings |
| `src/components/GameHeader.tsx` | Back link, title and description for a game page |
| `src/games/rps/` | Rock, paper, scissors (reinforcement learning), ported from sensebox/React-Ardublockly PR #941. Route: `src/app/games/rps/page.tsx`, agent images: `public/rps/` |
| `src/games/turing/` | Mensch oder Maschine? (Turing test). Client: `TuringGame.tsx`, admin page `AdminPanel.tsx`. Routes: `src/app/games/turing/`, API: `src/app/api/turing/`, server logic: `src/lib/turing/` (see below) |
| `src/games/eliza/` | ELIZA (rule-based chatbot), ported from the Perl module Chatbot::Eliza 1.04 in `eliza_ref/`. `eliza.ts` is the engine, `scripts/` holds the English and German DOCTOR scripts. Route: `src/app/games/eliza/page.tsx` |

## Adding a card

Add an entry to `CARDS` in `src/content/cards.ts`. `href` can be:

- an internal route (`"/games/rps"`)
- an external URL (the button on the back opens it in a new tab)
- `null` (not playable yet: the button reads "Bald verfügbar" and is disabled)

A new facet value (for example a new hardware type) also needs an entry in `ML_TYPES`, `DATA_INPUTS` or `HARDWARE`.

## Mensch oder Maschine? (Turing test)

Players chat for three minutes with a random opponent, either another player or a language model from the IONOS AI Model Hub, and then guess which it was. It is the only part of the playground with a backend. The backend is Route Handlers in the same Next.js server, so there's still only port 3000.

- **Access:** a workshop code (an admin creates it at `/games/turing/admin`) or the admin password. Codes have 8 characters and are valid for 7 days unless revoked. This keeps strangers from running up API costs.
- **Matchmaking** (`src/lib/turing/engine.ts`): a coin decides whether a player should meet a human or the AI. Its odds lean towards whichever kind the workshop code has had too few of, so overall about `TURING_AI_SHARE` (default 50 %) of its games are against the AI, but each player always has at least a 20 % chance of either. The "searching" screen always lasts 15–25 s, so the wait gives nothing away. Players meant for a human get the AI if nobody else is searching.
- **Notifying admins** (`src/games/turing/waiting.ts`): with the setting on the admin page turned on, an admin who has the game open and is not playing sees a notice, and a browser notification when on another tab, as soon as a player is searching for a human. Joining from there always looks for a human. The setting is stored per browser; browser notifications need HTTPS (or localhost).
- **Rules** (`RULES` in `src/games/turing/types.ts`): 3-minute rounds, players take turns, 25 s per message. Anyone too slow ends the game for both players. AI replies show up 1–8 s after they are generated.
- **Points:** 1 for a correct guess, and 1 when a human opponent thinks you are the AI. Without an account, points are kept in server memory only. They move into the account when the player signs up or logs in.
- **Data:** chats exist only in memory and are forgotten a few minutes after the game ends. They are never written to disk or logged. Codes, accounts (name and scrypt password hash) and scores are stored in SQLite (`node:sqlite`, no extra dependency) at `TURING_DB_PATH`. In Docker that is the `turing-data` volume at `/app/data`.
- **AI persona** (`src/lib/turing/ai.ts`): a German-speaking teenager in the same workshop with basic English.

Settings: copy `.env.example` to `.env`. Without `IONOS_API_TOKEN`, `npm run dev` answers with canned stub replies. All games and the queue are lost when the server restarts, and the game assumes a single server process.

