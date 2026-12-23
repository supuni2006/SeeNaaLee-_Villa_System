'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '../api';
const list = o => o.items.map(i => `${i.qty}× ${i.name}`).join(', ');
const rs = n => 'Rs. ' + n.toLocaleString(undefined, { minimumFractionDigits: 2 });
export default function StaffPanel() {
  const [name, setName] = useState(''), [orders, setOrders] = useState([]), [bill, setBill] = useState(), [method, setMethod] = useState('cash'), [msg, setMsg] = useState('');
  const load = () => api('/orders').then(setOrders).catch(e => setMsg(e.message));
  useEffect(() => { api('/me').then(u => setName(u.name)); load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, []);
  const open = orders.filter(o => o.status !== 'served' && (name === 'Admin' || (o.assigned_to || o.taken_by) === name));
  const done = orders.filter(o => o.status === 'served' && (name === 'Admin' || o.served_by === name || (o.assigned_to || o.taken_by) === name)).reverse().slice(0, 30);
  const tables = [...new Set(orders.filter(o => !o.paid && !o.res).map(o => o.place))];
  const step = async o => { await api('/orders', { id: o.id, status: o.status === 'new' ? 'preparing' : 'served' }); load(); };
  const view = async place => { setMsg(''); try { setBill({ place, ...await api('/bill/table/' + encodeURIComponent(place)) }); } catch (e) { setMsg(e.message); } };
  async function pay() {
    try { await api('/pay/table/' + encodeURIComponent(bill.place), { method }); setMsg(`Bill completed for ${bill.place}`); setBill(); load(); }
    catch (e) { setMsg(e.message); }
  }
  return <><h1>Welcome, {name}</h1>
    <p><Link href="/pos"><button>Take a new order</button></Link></p><p>{msg}</p>
    {open.some(o => o.status === 'new') && <div className="card new-alert" role="status" style={{ background: '#fff4e0', borderColor: '#e08a00' }}>🔔 {open.filter(o => o.status === 'new').length} new order(s) waiting</div>}
    <section className="card"><h2>Open orders</h2>{!open.length && <p>No open orders.</p>}
      {open.map(o => <p className="row" key={o.id}><span>#{String(o.no).padStart(2, '0')} <b>{o.place}</b> {o.customer} {list(o)}{o.assigned_to === name && <small> (from admin)</small>}<br/><small>Taken by {o.taken_by || 'Unknown'}, {o.created.replace('T', ' ')}</small></span><button onClick={() => step(o)}>{o.status === 'new' ? 'Start preparing' : 'Mark served'}</button></p>)}</section>
    <section className="card"><h2>Bills to complete</h2>{!tables.length && <p>No unpaid table bills.</p>}
      {tables.map(t => { const waiting = orders.some(o => o.place === t && !o.paid && o.status !== 'served'); return <p className="row" key={t}><b>{t}</b>{waiting ? <small>Serve all orders first</small> : <button onClick={() => view(t)}>View bill</button>}</p>; })}
      {bill && <div className="invoice"><h2>Bill for {bill.place}</h2>
        {[['Food and beverage', bill.fnb], ['Service charge (10%)', bill.service], ['Taxes', bill.tax], ['Total', bill.total]].filter(l => l[1]).map(([l, v]) => <p className="row" key={l}>{l}<b>{rs(v)}</b></p>)}
        <select value={method} onChange={e => setMethod(e.target.value)}><option>cash</option><option>card</option><option>bank</option></select>
        <button onClick={pay}>Complete bill</button><button onClick={() => setBill()}>Close</button></div>}</section>
    <section className="card"><h2>Completed orders</h2>{!done.length && <p>Nothing completed yet.</p>}
      {done.map(o => <p className="row" key={o.id}><span>#{String(o.no).padStart(2, '0')} <b>{o.place}</b> {o.customer} {list(o)}{o.assigned_to === name && <small> (from admin)</small>}<br/><small>Taken by {o.taken_by || 'Unknown'} {o.created.replace('T', ' ')}<br/>Served by {o.served_by || 'Unknown'} {o.served_at?.replace('T', ' ')}</small></span><b>{o.paid ? 'Paid' : 'Not paid'}</b></p>)}</section></>;
}
