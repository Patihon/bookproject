# Book Orbit Library

A responsive Thai-first library management dashboard built with React, TypeScript, Vite, Tailwind CSS, and Lucide React.

## Live demo

The GitHub Pages site is deployed from the `main` branch after each push:

https://patihon.github.io/bookproject/

## Run locally

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite. Create a production build with `npm run build`, or preview it with `npm run preview`.

## Demo accounts

- Admin: `admin@example.com` / `123456`
- Member: `user1@example.com` / `123456`

New member accounts can also be created from the sign-in screen. Book, member, and loan changes are persisted in the current browser using `localStorage`, so they are available after a refresh on that device.

The React app currently uses a local storage service as a backend-ready demo adapter. It is not a secure production authentication or shared database. Replace the service methods in `src/services/libraryStore.ts` with API calls and server-side authorization before deploying for real users. GitHub Pages serves the static React app; it does not execute PHP. The original PHP application remains available for local PHP hosting in `public/`.

Late returns accrue a demo fine of ฿5 per day. A member can have up to five active loans.
