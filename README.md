# Bookvent: Event Booking System

A complete event booking website for discovering events, booking tickets, managing bookings, and administering events.

- **Frontend:** HTML, CSS and vanilla JavaScript (no build step)
- **Backend:** Node.js + Express REST API
- **Database:** PostgreSQL
- **Auth:** JWT login, passwords hashed with bcrypt

## Features

| For visitors and users | For admins |
| --- | --- |
| Explore featured, trending, free and weekly events | Overview for users, events, bookings and revenue; manage users, events and contact messages |
| Filter by date, category, price and location | Create, edit, feature and delete events |
| Event detail, booking checkout, downloadable receipt and scannable QR code | Upload JPG, PNG or WebP event images (up to 3 MB) |
| Register, book 1–10 tickets and manage bookings | View and mark contact messages as read |

Seats are handled safely: booking and cancelling run in database transactions, so two people can never buy the last seat.

The newsletter form currently stores signup requests in the admin contact inbox. Connect an email marketing provider before sending campaigns. Contact-page address and hours are sample copy and should be replaced before launch.

## Setup

**Requirements:** Node.js 18.11 or newer and PostgreSQL.

1. **Create the database**

   ```bash
   createdb event_booking
   # or in psql: CREATE DATABASE event_booking;
   ```

2. **Configure the backend.** Set `DATABASE_URL` and a long random `JWT_SECRET` in `backend/.env`:

   ```env
   DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/event_booking
   JWT_SECRET=paste-a-long-random-string-here
   ```

   Generate a secret with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

3. **Install dependencies and initialize the database**

   ```bash
   cd backend
   npm install
   npm run db:init
   ```

   `db:init` creates or upgrades tables, an admin account and 8 sample events. Use `npm run db:init:empty` to skip sample events. Existing databases can instead apply `db/migrations/001_explore_contact.sql` with `psql -d event_booking -f db/migrations/001_explore_contact.sql`.

   The backend dependencies include Multer for event images and `qrcode` for receipt QR generation.

4. **Start and test**

   ```bash
   npm start          # or: npm run dev
   npm test           # focused validation and upload-signature tests
   ```

5. **Open** <http://localhost:3000>. The Node server also serves the frontend.

To inspect the configured PostgreSQL database with Prisma Studio, run `npm run db:studio` from `backend`. Prisma loads `DATABASE_URL` from `backend/.env`; no shell export is required. Studio writes edits directly to the live database, so changes and deletions take effect immediately.

**Admin login:** `admin@example.com` / `Admin@12345` (unless overridden in `.env`). Change this password before using the site for real.
When `db:init` finds the configured `ADMIN_EMAIL` already registered, it promotes that account to admin and keeps its existing password.

Event images are stored under `backend/uploads/` and served from `/uploads/`.

### Using VS Code Live Server instead

You can open the `Event_booking_Frontend/frontend` folder with Live Server (port 5500). The frontend automatically talks to `http://localhost:3000/api`; the backend allows common local development ports by default. For a different frontend origin, set `CORS_ORIGIN` in `backend/.env` to its exact origin (for example, `http://localhost:5500`). If you change the backend `PORT`, update `API_PORT` in `frontend/js/api.js` or define `window.API_BASE_URL` before loading that file.

For phone scanning, serve the site from an HTTPS host reachable by the phone and generate the QR while browsing that same host. For LAN testing, use the computer’s LAN address rather than `localhost`, allow the backend port through the firewall, and configure `CORS_ORIGIN` / `API_BASE_URL` for the reachable addresses. A phone cannot open a QR link containing the computer’s `localhost`.

## Project structure


```text
event-booking-system/
├── frontend/
│   ├── index.html, explore.html, events.html, event-detail.html, booking.html
│   ├── about.html, contact.html, 404.html, login.html, register.html, admin.html
│   ├── css/    style.css, events.css, explore.css, about.css, contact.css, admin.css, responsive.css
│   ├── js/     api.js, main.js, events.js, explore.js, about.js, contact.js,
│   │           event-detail.js, booking.js, auth.js, admin.js
│   └── images/ Bookvent logo and event/hero photography
├── backend/
│   ├── server.js
│   ├── db/     schema.sql, init.js, migrations/001_explore_contact.sql
│   └── src/    app.js, config/, controllers/, models/, routes/, middlewares/, utils/
└── docs/       api-documentation.md, database-design.md
```

## Pages

| Page | Purpose |
| --- | --- |
| `index.html` | Home, featured slider and newsletter request |
| `explore.html` | Featured, trending, weekly and filtered event discovery |
| `events.html` | Search, filter, sort and paginate events |
| `event-detail.html?id=1` | Event information, calendar export and booking |
| `about.html` | Mission, values, team roles and live platform totals |
| `contact.html` | Contact form and support information |
| `booking.html?event=1&qty=2` | Checkout and receipt with QR code |
| `booking.html#receipt=<payload>` | Opens a shared demo receipt from its QR link |
| `booking.html` | My bookings |
| `login.html`, `register.html` | Authentication |
| `admin.html` | Admin dashboard (admins only) |

## Manual test checklist

- **Explore:** try keyword, category, date, location, price and free filters; sorting; grid/list; load more; event links; and mobile filter sheet.
- **Event detail:** verify dynamic title/description, map link, `.ics` download, copy/share links, similar events, live seats and quantity selection.
- **About:** verify public totals load and the page remains usable if the API is unavailable.
- **Contact:** submit valid details; check required fields, honeypot, rate limiting, and admin Messages read status.
- **Admin:** review Overview user totals, search/edit/delete users, manage events and bookings, and mark contact messages as read; confirm deleting a user warns that their bookings will also be deleted.
- **Responsive:** inspect Home, Explore, Contact, Event detail and Admin at 360, 768, 1024 and 1440 px; confirm no horizontal page scroll.
- **Regression:** register/log in, book and cancel a booking, download the receipt and QR image, verify seat counts, scan a receipt QR on a phone, and test existing admin CRUD flows.

## Notes

- Payments are not included; bookings confirm instantly with a reference number.
- Receipt data is cached in browser `localStorage`; the QR hash is base64url-encoded, not encrypted or signed, and contains attendee details. Treat it as private. For production, use an opaque receipt URL backed by the API and verify a server-signed token before showing the receipt.
- The receipt download is a self-contained HTML file; the QR code downloads as a PNG image.
- Newsletter requests are saved as contact messages; no email marketing provider is configured.
- The login token is kept in `localStorage`. For higher-security deployments, move it to an httpOnly cookie.
- Before going live: use a strong `JWT_SECRET` and admin password, set `NODE_ENV=production`, serve over HTTPS, and set `DB_SSL=true` if required.

See `docs/api-documentation.md` for endpoint details and `docs/database-design.md` for the data model.
