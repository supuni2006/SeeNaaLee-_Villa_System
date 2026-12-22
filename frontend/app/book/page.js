'use client';
import { useState } from 'react';
import { api } from '../api';
export default function Book() {
  const [f, setF] = useState({}), [rooms, setRooms] = useState(), [msg, setMsg] = useState('');
  const set = e => { setF({ ...f, [e.target.name]: e.target.value }); if (e.target.type === 'date') setRooms(); };
  const run = async fn => { try { setMsg(''); await fn(); } catch (e) { setMsg(e.message); } };
  return <div className="book"><header><div className="logo"><img src="/logo.png" alt="" />SeeNaaLee<small>VILLA</small></div><h1>Book your stay</h1><p>Stay, dine and celebrate</p></header>
    <form className="card" onSubmit={e => { e.preventDefault(); run(async () => { const r = await api('/public/book', f); setMsg(`Booking confirmed. Your reference is ${r.ref}.`); setRooms(); }); }}>
      <label>Check-in<input type="date" name="check_in" required onChange={set}/></label><label>Check-out<input type="date" name="check_out" required onChange={set}/></label>
      <button type="button" onClick={() => run(async () => setRooms(await api(`/public/rooms?check_in=${f.check_in}&check_out=${f.check_out}`)))}>Check availability</button>
      {rooms && <><label>Room<select name="room" required onChange={set}><option value="">Choose</option>{rooms.map(r => <option key={r.number} value={r.number}>{r.number}, {r.type}, Rs. {r.rate}</option>)}</select></label>
        <label>Name<input name="guest" required onChange={set}/></label><label>Phone<input name="phone" required onChange={set}/></label><button>Book now</button></>}
      <p>{msg}</p></form></div>;
}
