# Server (Carlton Leisures)

This server hosts AI endpoints and proxies Amadeus travel data.

## Setup

1. Copy `.env.example` to `.env` and populate your keys (Gemini and Amadeus sandbox credentials).

2. Install dependencies:

```bash
cd server
npm install
```

## Development

Start the server using ts-node (hot reload not configured here):

```bash
cd server
npm run start
# or
npx ts-node src/server.ts
```

## Production build

Build TypeScript and start compiled server:

```bash
cd server
npm run build
npm run start:prod
```

The production server serves the client build (if present) from `../client/dist` and exposes API routes under `/api/*` (e.g. `/api/ai`, `/api/amadeus`).

## Environment variables

- `GEMINI_API_KEY` - Gemini AI API key
- `AMADEUS_CLIENT_ID` / `AMADEUS_CLIENT_SECRET` - Amadeus OAuth credentials (optional)
- `AMADEUS_HOST` - Amadeus sandbox host (e.g. https://nodeD1.test.webservices.amadeus.com)
- `AMADEUS_USERNAME` / `AMADEUS_PASSWORD` - Sandbox username/password alternative
- `AMADEUS_SOURCEOFFICE`, `AMADEUS_ORGANIZATIONID`, `AMADEUS_WEBSERVICES_PORT` - optional sandbox metadata

Additional:

- `AMADEUS_ENABLED` - set to `true` to enable live Amadeus API calls. Default in `.env.example` is `false` which uses local mock data so the frontend works without Amadeus credentials. When enabling, populate the Amadeus credentials above.

## Notes

- Keep `.env` out of version control. Use a secrets manager for production.
