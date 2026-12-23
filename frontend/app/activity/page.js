'use client';
import { useEffect, useState } from 'react';
import { api } from '../api';
const stamp = (who, at) => at ? <>{who || 'Unknown'}<br/><small>{at.replace('T', ' ')}</small></> : '-';
export default function Activity() {
  const [orders, setOrders] = useState([]), [pays, setPays] = useState([]), [who, setWho] = useState('');
  const [date, setDate] = useState(new Date().toLocaleDateString('en-CA'));
  useEffect(() => {
    const load = () => { api('/orders').then(setOrders); api('/payments').then(setPays); };
    load(); const t = setInterval(load, 5000); return () => clearInterval(t);
  }, []);
  const on = at => at?.startsWith(date);
  const names = [...new Set([...orders.flatMap(o => [o.taken_by, o.served_by, o.paid_by]), ...pays.map(p => p.by)].filter(Boolean))];
  const rows = orders.filter(o => [o.created, o.served_at, o.paid_at].some(on) && (!who || [o.taken_by, o.served_by, o.paid_by].includes(who))).reverse();
  return <><h1>Staff activity</h1>
    <section className="card"><form><label>Date<input type="date" value={date} onChange={e => setDate(e.target.value)}/></label>
      <label>Staff member<select value={who} onChange={e => setWho(e.target.value)}><option value="">Everyone</option>{names.map(n => <option key={n}>{n}</option>)}</select></label></form></section>
    <section className="card scroll"><h2>Summary</h2><table><thead><tr>{['Name', 'Orders taken', 'Orders served', 'Bills completed', 'Money collected'].map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>
      {names.filter(n => !who || n === who).map(n => { const mine = pays.filter(p => p.by === n && on(p.created)); return <tr key={n}><td>{n}</td>
        <td>{orders.filter(o => o.taken_by === n && on(o.created)).length}</td><td>{orders.filter(o => o.served_by === n && on(o.served_at)).length}</td>
        <td>{mine.length}</td><td>Rs. {mine.reduce((a, p) => a + p.total, 0).toLocaleString()}</td></tr>; })}</tbody></table></section>
    <section className="card scroll"><h2>Orders</h2>{!rows.length && <p>No orders for this date.</p>}<table><thead><tr>{['Order', 'Place', 'Items', 'Passed to', 'Taken by', 'Served by', 'Bill completed by'].map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>
      {rows.map(o => <tr key={o.id}><td>#{o.id}</td><td>{o.place}</td><td>{o.items.map(i => `${i.qty}× ${i.name}`).join(', ')}</td>
        <td>{o.passes?.map((p, i) => <div key={i}>{p.name}<br/><small>{p.at.replace('T', ' ')}</small></div>) || '-'}</td>
        <td>{stamp(o.taken_by, o.created)}</td><td>{stamp(o.served_by, o.served_at)}</td><td>{stamp(o.paid_by, o.paid_at)}</td></tr>)}</tbody></table></section></>;
}
