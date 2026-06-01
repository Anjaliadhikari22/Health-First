import { useCallback, useEffect, useState } from 'react';
import { API } from './api.js';

const today = () =>
  new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

const load = async () => {
  const r = await fetch(`${API}/api/slots`);
  if (!r.ok) throw new Error('API error');
  return r.json();
};

export default function App() {
  const [page, setPage] = useState('home');
  const [slots, setSlots] = useState([]);
  const [pick, setPick] = useState(null);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [apiDown, setApiDown] = useState(false);
  const [toast, setToast] = useState('');

  const refresh = useCallback(async () => {
    try {
      setSlots(await load());
      setApiDown(false);
    } catch {
      setApiDown(true);
      setSlots([]);
    }
  }, []);

  useEffect(() => {
    if (page !== 'book') return;
    refresh();
    const t = setInterval(refresh, apiDown ? 10000 : 4000);
    return () => clearInterval(t);
  }, [page, refresh, apiDown]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const book = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const res = await fetch(`${API}/api/slots/${pick.id}/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, contact }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || 'Booking failed');
        if (res.status === 409) refresh();
        return;
      }
      const label = pick.label;
      setPick(null);
      setName('');
      setContact('');
      setToast(`Booked · ${label}`);
      refresh();
    } catch {
      setErr('Cannot reach API — start backend on port 3001');
      setApiDown(true);
    } finally {
      setBusy(false);
    }
  };

  const free = slots.filter((s) => !s.patient_name).length;

  return (
    <div className="shell">
      <header className="nav">
        <div className="logo">Care<span>Slot</span></div>
        {page === 'book' ? (
          <button type="button" className="btn-g" onClick={() => { setPage('home'); setPick(null); }}>Home</button>
        ) : (
          <button type="button" className="btn-p" onClick={() => setPage('book')}>Book now</button>
        )}
      </header>

      <main>
        {page === 'home' ? (
          <>
            <section className="hero">
              <h1>Book your clinic visit in seconds</h1>
              <p>Same-day one-hour appointments. Live availability — no double booking.</p>
              <button type="button" className="btn" onClick={() => setPage('book')}>View today&apos;s slots</button>
            </section>
            <div className="stats">
              <div className="stat"><b>8</b><span>Hours today</span></div>
              <div className="stat"><b>9–5</b><span>Clinic hours</span></div>
              <div className="stat"><b>Live</b><span>Real-time updates</span></div>
            </div>
            <div className="features">
              <article className="feat"><h3>Pick a slot</h3><p>Choose any free hour for today.</p></article>
              <article className="feat"><h3>Quick form</h3><p>Name and contact — done in under a minute.</p></article>
              <article className="feat"><h3>Safe booking</h3><p>If two people book together, only one wins.</p></article>
            </div>
          </>
        ) : (
          <div className="book">
            <h2>Today&apos;s appointments</h2>
            <p className="date">{today()} · {free} of {slots.length || 8} slots free</p>
            {apiDown && (
              <p className="banner">
                API offline — run <code>cd backend && npm start</code>
              </p>
            )}
            <div className="legend">
              <span><i className="dot ok" />Available</span>
              <span><i className="dot no" />Booked</span>
            </div>
            {!slots.length && !apiDown ? (
              <p className="empty">Loading slots…</p>
            ) : (
              <div className="grid">
                {slots.map((s) => {
                  const ok = !s.patient_name;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={!ok || busy}
                      className={`slot ${ok ? 'free' : 'taken'} ${pick?.id === s.id ? 'sel' : ''}`}
                      onClick={() => ok && (setPick(s), setErr(''))}
                    >
                      <strong>{s.label}</strong>
                      <span>{ok ? 'Available' : `Booked · ${s.patient_name}`}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {pick && (
        <div className="modal" onClick={() => !busy && setPick(null)}>
          <form className="sheet" onSubmit={book} onClick={(e) => e.stopPropagation()}>
            <h3>Book {pick.label}</h3>
            <input placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} required />
            <input placeholder="Phone or email" value={contact} onChange={(e) => setContact(e.target.value)} required />
            {err && <p className="err">{err}</p>}
            <div className="row">
              <button type="submit" className="btn btn-p" disabled={busy}>{busy ? 'Booking…' : 'Confirm'}</button>
              <button type="button" className="btn btn-g" onClick={() => setPick(null)} disabled={busy}>Cancel</button>
            </div>
          </form>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
