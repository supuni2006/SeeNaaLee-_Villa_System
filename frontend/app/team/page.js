'use client';
import { useEffect, useState } from 'react';
import { api } from '../api';
export default function Team() {
  const [list, setList] = useState([]), [msg, setMsg] = useState('');
  const load = () => api('/staff-accounts').then(setList).catch(e => setMsg(e.message));
  useEffect(() => { load(); }, []);
  async function create(e) {
    e.preventDefault(); const form = e.target;
    try { await api('/staff-accounts', Object.fromEntries(new FormData(form))); form.reset(); setMsg('Staff member created'); load(); }
    catch (x) { setMsg(x.message); }
  }
  async function remove(s) { if (!confirm(`Remove ${s.name}?`)) return; await api(`/staff-accounts/${s.id}/remove`, {}); load(); }
  return <><h1>Staff members</h1>
    <section className="card"><h2>Create a staff member</h2><form onSubmit={create}>
      <label>Name<input name="name" required /></label><label>Username<input name="username" autoComplete="off" required /></label>
      <label>Password<input name="password" type="password" autoComplete="new-password" minLength="6" required /></label><button>Create staff member</button></form><p>{msg}</p></section>
    <section className="card">{!list.length && <p>No staff yet.</p>}{list.map(s => <p className="row" key={s.id}><span><b>{s.name}</b> ({s.username})</span><button onClick={() => remove(s)}>Remove</button></p>)}</section></>;
}
