# 💌 Valentine Proposal Website

A romantic, playful Valentine proposal site with a landing page, “Yes”/“No” buttons, a love page with message and chat, and an admin dashboard with realtime analytics.

## Stack

- **Frontend:** HTML, CSS, JavaScript (vanilla)
- **Backend:** Node.js + Express
- **Realtime:** Socket.IO
- **Data:** In-memory (no database required)

## Quick start

```bash
# Install dependencies
npm install

# Start the server
npm start
```

Then open:

- **Proposal:** [http://localhost:3000](http://localhost:3000)
- **Admin:** [http://localhost:3000/admin](http://localhost:3000/admin)  
  Default password: see `config.js` (set `ADMIN_PASSWORD` in env to override)

## Project structure

```
valentine/
├── server.js          # Express + Socket.IO server
├── config.js          # Editable text, colors, messages, admin password
├── package.json
├── README.md
└── public/
    ├── index.html     # Landing: "Will you be my Valentine?"
    ├── love.html      # Post-Yes page: message + chat
    ├── admin.html     # Admin dashboard
    ├── css/
    │   ├── landing.css
    │   ├── love.css
    │   └── admin.css
    ├── js/
    │   ├── landing.js  # Typewriter, No-button escape, Yes confetti
    │   ├── love.js     # Message, music, chat + typing indicator
    │   └── admin.js    # Auth + realtime analytics
    └── assets/
        └── (optional) love-song.mp3  # Background music on Love page
```

## Customization

Edit **`config.js`** to change:

- **Landing:** Question text, Yes button label, list of “No” button messages.
- **Love page:** Headline, your personal message, delay before chat unlocks.
- **Colors:** Pastel theme (background, primary, buttons, etc.).
- **Admin:** Set `ADMIN_PASSWORD` or use env var `ADMIN_PASSWORD`.

## Features

1. **Landing**
   - Typewriter animation for the question.
   - “Yes” and “No” buttons; soft pastel background with floating hearts.
   - Responsive (mobile and desktop).

2. **No button**
   - Not clickable; on hover/touch it moves to a random position and speeds up with more attempts.
   - Text cycles through playful messages (e.g. “Are you sure?”, “This button is shy 🙈”).

3. **Yes button**
   - Confetti/heart-style animation, notifies backend, sets cookie, redirects to `/love`.

4. **Love page** (only after Yes)
   - Your customizable message with fade-in.
   - Optional background music with mute/unmute (add `public/assets/love-song.mp3` if desired).
   - Chat section locked at first, then unlocks automatically after a few seconds.

5. **Chat**
   - Realtime Socket.IO chat, typing indicator, timestamps, bubble-style messages.
   - Only available after saying Yes.

6. **Admin dashboard** (`/admin`)
   - Password-protected.
   - Realtime analytics: Yes clicked (true/false), No hover count, time on site, typing status, chat opened, chat log.
   - Live updates via Socket.IO.

## Environment

Copy `.env.example` to `.env` and set:

- `PORT` – Server port (default: 3000).
- `ADMIN_PASSWORD` – Admin dashboard password (required in production).
- `NODE_ENV=production` – Suppresses startup log in production.

## Production

- Set `ADMIN_PASSWORD` via environment (do not rely on default in `config.js`).
- Admin session cookie expires after 30 minutes.
- Data is in-memory only; restart clears analytics and chat.

## License

MIT.
