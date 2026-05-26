# Memorate — Narrative-Driven Brand Growth Agency

Marketing site and internal **Command Portal** for [Memorate](https://memorate.com): brand-to-revenue positioning, lead capture, and admin tools (Firestore leads, Gmail, Google Calendar).

## Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS 4, Motion
- **Backend:** Express (`server.ts`) — lead API, Vite dev middleware, production static hosting
- **Data:** Firebase (Auth, Firestore), optional Airtable sync for leads

## Prerequisites

- [Node.js](https://nodejs.org/) 20+
- A Firebase project (see `firebase-applet-config.json`)
- Optional: Airtable base with a **Leads** table (`Name`, `Email`, `Phone`, `Company`, `Source`, `Timestamp`)

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy environment variables:

   ```bash
   cp .env.example .env
   ```

   Edit `.env` and set:

   - `GEMINI_API_KEY` — only if you extend the app with Gemini (not required for the current site)
   - `AIRTABLE_PAT`, `AIRTABLE_BASE_ID`, `AIRTABLE_TABLE` — optional lead sync

3. Configure Firebase:

   - Update `firebase-applet-config.json` with your project keys
   - Deploy Firestore rules: `firebase deploy --only firestore:rules` (Firebase CLI)

4. Run locally:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command        | Description                          |
|----------------|--------------------------------------|
| `npm run dev`  | Dev server with Vite HMR             |
| `npm run build`| Production client + server bundle    |
| `npm run start`| Run production server (`NODE_ENV=production`) |
| `npm run lint` | TypeScript check                     |

## Production

```bash
npm run build
set NODE_ENV=production   # Windows
npm run start
```

The server serves the built SPA from `dist/` and exposes `/api/leads`.

## Admin portal

Use **Command Portal** in the app (Firebase Google sign-in). Firestore rules restrict lead reads to verified admins; see `firestore.rules`.

## Security notes

- Do not commit `.env` or `leads.json` (local lead backup).
- Restrict Firebase API keys in the [Google Cloud Console](https://console.cloud.google.com/) to your domains.
- Rotate keys if this repo is ever public and keys were exposed.

## License

Proprietary — Memorate. All rights reserved.
