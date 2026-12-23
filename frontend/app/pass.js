'use client';
import { useEffect, useState } from 'react';
import { api } from './api';
export default function PassTo({ order, onDone }) {
  const [staff, setStaff] = useState([]), [err, setErr] = useState('');
  const admin = sessionStorage.getItem('role') === 'admin';
  useEffect(() => { if (admin) api('/staff-accounts').then(setStaff).catch(e => setErr(e.message)); }, []);
  if (!admin) return null;
  const pass = async id => { try { await api('/orders', { id: order.id, pass_to: id }); setErr(''); onDone(); } catch (e) { setErr(e.message); } };
  return <span><select aria-label="Pass to staff" value={order.passes?.at(-1)?.staff_id || ''} onChange={e => pass(e.target.value)}>
    <option value="" disabled>Pass to staff</option>{staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
    {err && <small className="err">{err}</small>}</span>;
}
