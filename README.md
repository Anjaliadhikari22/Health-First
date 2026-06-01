# Clinic Appointment Scheduler (Task 2)

Minimal full-stack app: **React** UI, **Express** REST API, **SQLite** — one day, 8 one-hour slots, no double booking.

## Run

**Terminal 1 — API**

```bash
cd backend && npm install && npm start
```

**Terminal 2 — UI**

```bash
cd frontend && npm install && npm run dev
```

Open http://localhost:5173

**Start backend first**, then frontend. Test the API:

```bash
curl http://127.0.0.1:3001/api/slots
```

The UI calls `http://127.0.0.1:3001` directly (no Vite proxy).

**Port 3001 already in use?** A previous API process is still running. In a terminal:

```bash
lsof -ti :3001 | xargs kill
```

Then run `npm start` again in `backend/`.

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/slots` | List all slots |
| POST | `/api/slots/:id/book` | Body: `{ "name", "contact" }` — 409 if already booked |

## Concurrency

Booking uses a single atomic SQL update:

```sql
UPDATE slots SET patient_name = ?, patient_contact = ?
WHERE id = ? AND patient_name IS NULL
```

If `changes === 0`, the slot was taken → **409 Conflict**. Open two browser tabs and book the same slot to verify.

## Stack

- `frontend/` — Vite + React (polls every 4s + refresh after book)
- `backend/` — Express + better-sqlite3
- `backend/clinic.db` — created on first run (gitignored)
