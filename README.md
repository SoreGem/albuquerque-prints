# Albuquerque Prints

A Next.js storefront for configuring and purchasing themed poster prints.

## Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Quality checks

```bash
npm run lint
npm run build
```

## Admin and order setup

The backend runs in Next.js Route Handlers and stores data in the built-in Node.js SQLite database. Poster images are stored on disk.

1. Use Node.js 22.13 or newer.
2. Copy `.env.example` to `.env.local` and set a long, unique `ADMIN_PASSWORD`.
3. Keep the project `data` directory on a persistent disk. The app creates `data/store.sqlite` and `data/uploads/posters` automatically.
4. Start the server with `npm run dev` or `npm run start`.
5. Open `/admin/login` to manage posters and orders.
6. Open `/track` or use `/track/<tracking-code>` for public order tracking.

Back up the SQLite database and uploads directory together. This local-storage setup is intended for a single self-hosted application instance; use shared storage or a client/server database before running multiple instances.
