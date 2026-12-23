'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from './api';
export default function Notice({ me }) {
  const key = 'seen:' + me;
  const [orders, setOrders] = useState([]);
  const [seen, setSeen] = useState(() => JSON.parse(localStorage.getItem(key) || '[]'));
  useEffect(() => { const load = () => api('/orders').then(setOrders).catch(() => {}); load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, []);
  const tag = o => `${o.id}:${o.passes.length}`;
  const fresh = orders.filter(o => o.status !== 'served' && o.passes?.at(-1).staff_id === me && !seen.includes(tag(o)));
  const close = o => { const next = [...seen, tag(o)]; localStorage.setItem(key, JSON.stringify(next)); setSeen(next); };
  return <div className="toasts" aria-live="polite">{fresh.map(o => <div className="toast" key={tag(o)}>
    <div><b>🔔 New order for {o.place}</b><p>{o.items.map(i => `${i.qty}× ${i.name}`).join(', ')}</p><Link href="/staff">Open my dashboard</Link></div>
    <button aria-label="Dismiss" onClick={() => close(o)}>✕</button></div>)}</div>;
}
