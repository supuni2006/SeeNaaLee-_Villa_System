'use client';
import { useEffect, useState } from 'react';
import { api } from './api';
const rs = n => 'Rs. ' + (+n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
const tableOf = place => place.startsWith('Outsourcing') ? 'Outsourcing' : place;
export default function TableProfit({ from, to }) {
  const [data, setData] = useState(), [pick, setPick] = useState(''), [start, setStart] = useState(from), [end, setEnd] = useState(to);
  useEffect(() => { setStart(from); setEnd(to); Promise.all([api('/orders'), api('/inventory')]).then(setData); }, [from, to]);
  if (!data) return null;
  const [orders, inv] = data, bills = {};
  orders.filter(o => o.paid).forEach(o => {
    const time = o.paid_at || o.created, day = time.slice(0, 10);
    if (day < start || day > end) return;
    const key = o.id;
    const b = bills[key] ||= { key, time, table: tableOf(o.place), place: o.place, customer: o.customer, items: [], sales: 0, cost: 0 };
    o.items.forEach(i => {
      b.items.push(`${i.qty}× ${i.sub || i.name}`);
      b.sales += i.qty * i.price;
      b.cost += i.qty * (+inv.find(x => x.name === i.stock)?.buy_price || 0);
    });
  });
  const all = Object.values(bills).map(b => ({ ...b, total: b.sales + (b.table === 'Outsourcing' ? 0 : Math.round(b.sales * 10) / 100), profit: b.sales - b.cost }));
  const names = [...new Set(orders.map(o => tableOf(o.place)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const shown = all.filter(b => !pick || b.table === pick).sort((a, b) => b.time.localeCompare(a.time));
  const sum = key => shown.reduce((a, b) => a + b[key], 0);
  return <section className="card"><h2>Profit by table</h2>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
      <label>Table<select value={pick} onChange={e => setPick(e.target.value)}><option value="">All tables</option>{names.map(n => <option key={n}>{n}</option>)}</select></label>
      <label>From<input type="date" value={start} onChange={e => setStart(e.target.value || from)}/></label>
      <label>To<input type="date" value={end} onChange={e => setEnd(e.target.value || to)}/></label></div>
    <p><b>{shown.length} bills | Total: {rs(sum('total'))} | Profit: {rs(sum('profit'))}</b></p>
    <div className="scroll"><table><thead><tr><th>Date and time</th><th>Table</th><th>Customer</th><th>Order</th><th>Total</th><th>Item cost</th><th>Profit</th></tr></thead><tbody>
      {shown.map(b => <tr key={b.key}><td>{b.time.replace('T', ' ')}</td><td>{b.table}</td><td>{b.customer || '-'}</td><td>{b.items.join(', ')}</td><td>{rs(b.total)}</td><td>{rs(b.cost)}</td><td>{rs(b.profit)}</td></tr>)}</tbody></table></div></section>;
}
