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
| `src/games/eliza/` | ELIZA (rule-based chatbot), ported from the Perl module Chatbot::Eliza 1.04 in `eliza_ref/`. `eliza.ts` is the engine, `scripts/` holds the English and German DOCTOR scripts. Route: `src/app/games/eliza/page.tsx` |

## Adding a card

Add an entry to `CARDS` in `src/content/cards.ts`. `href` can be:

- an internal route (`"/games/rps"`)
- an external URL (the button on the back opens it in a new tab)
- `null` (not playable yet: the button reads "Bald verfügbar" and is disabled)

A new facet value (for example a new hardware type) also needs an entry in `ML_TYPES`, `DATA_INPUTS` or `HARDWARE`.
