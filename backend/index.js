import cors from 'cors';
import express from 'express';
import Database from 'better-sqlite3';

const db = new Database('clinic.db');
db.exec(`CREATE TABLE IF NOT EXISTS slots (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  patient_name TEXT,
  patient_contact TEXT
)`);

const hours = [9, 10, 11, 12, 13, 14, 15, 16];
const insert = db.prepare('INSERT OR IGNORE INTO slots (id, label) VALUES (?, ?)');
for (const h of hours) {
  const pad = (n) => String(n).padStart(2, '0');
  insert.run(String(h), `${pad(h)}:00 – ${pad(h + 1)}:00`);
}

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/slots', (_, res) => {
  res.json(db.prepare('SELECT id, label, patient_name, patient_contact FROM slots ORDER BY id').all());
});

app.post('/api/slots/:id/book', (req, res) => {
  const { name, contact } = req.body || {};
  if (!name?.trim() || !contact?.trim()) {
    return res.status(400).json({ error: 'Name and contact are required' });
  }
  const r = db
    .prepare(
      `UPDATE slots SET patient_name = ?, patient_contact = ?
       WHERE id = ? AND patient_name IS NULL`
    )
    .run(name.trim(), contact.trim(), req.params.id);
  if (!r.changes) return res.status(409).json({ error: 'Slot already booked' });
  res.json({ ok: true });
});

const PORT = 3001;
const HOST = '127.0.0.1';
app.listen(PORT, HOST, () => console.log(`API http://${HOST}:${PORT}`)).on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is in use. Stop the other server: lsof -ti :${PORT} | xargs kill`);
    process.exit(1);
  }
  throw e;
});
