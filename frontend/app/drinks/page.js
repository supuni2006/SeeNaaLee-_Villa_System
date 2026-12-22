'use client';
import { useEffect, useState } from 'react';
import { api } from '../api';
const today = () => new Date().toLocaleDateString('en-CA');
export default function Drinks() {
  const [inv, setInv] = useState([]), [orders, setOrders] = useState([]), [date, setDate] = useState(today());
  const [f, setF] = useState({}), [add, setAdd] = useState({}), [msg, setMsg] = useState('');
  const load = () => Promise.all([api('/inventory'), api('/orders')]).then(([i, o]) => { setInv(i.filter(x => x.group === 'soft drink')); setOrders(o); }).catch(e => setMsg(e.message));
  useEffect(() => { load(); }, []);
  const sold = (name, test) => orders.filter(o => test(o.created.slice(0, 10))).flatMap(o => o.items).filter(i => i.stock === name).reduce((a, i) => a + i.qty, 0);
  function suggest(d) {
    const from = new Date(Date.now() - 29 * 864e5).toLocaleDateString('en-CA');
    const recent = orders.filter(o => o.created.slice(0, 10) >= from && o.items.some(i => i.stock === d.name));
    const first = recent.map(o => o.created.slice(0, 10)).sort()[0];
    const days = first ? Math.max(7, Math.round((new Date(today()) - new Date(first)) / 864e5) + 1) : 30;
    const avg = sold(d.name, x => x >= from) / days;
    return Math.max(0, Math.ceil(avg * 14 + Number(d.reorder_at) - Number(d.qty)));
  }
  async function create(e) {
    e.preventDefault();
    try {
      const name = f.name.trim();
      const old = inv.find(x => x.name === name) || (await api('/inventory')).find(x => x.name === name);
      await api('/inventory', { ...(old ? { id: old.id } : { name, unit: 'bottle', qty: +f.qty }), reorder_at: +f.reorder_at, group: 'soft drink' });
      const item = (await api('/menu')).find(m => m.name === name);
      await api('/menu', { ...(item && { id: item.id }), name, category: 'bar', price: +f.price, stock: name });
      setF({}); setMsg(old ? 'Linked. Existing stock was kept; use Restock to add more.' : 'Drink added'); load();
    } catch (x) { setMsg(x.message); }
  }
  async function restock(d) {
    const qty = +(add[d.id] ?? suggest(d));
    if (!(qty > 0)) return setMsg('Enter the number of bottles received');
    try { await api('/purchases', { item: d.name, qty, supplier: '', cost: 0 }); setAdd({ ...add, [d.id]: undefined }); setMsg(`Added ${qty} to ${d.name}`); load(); }
    catch (x) { setMsg(x.message); }
  }
  const field = (key, label, type = 'number') => <label>{label}<input type={type} min="0" required value={f[key] ?? ''} onChange={e => setF({ ...f, [key]: e.target.value })}/></label>;
  return <><h1>Soft drink stock</h1>
    <section className="card"><h2>Add a drink</h2><form onSubmit={create}>{field('name', 'Name', 'text')}{field('price', 'Selling price')}{field('qty', 'Bottles in stock')}{field('reorder_at', 'Warn me at')}<button>Add drink</button></form><p>{msg}</p></section>
    <section className="card"><label>Show usage for<input type="date" value={date} onChange={e => setDate(e.target.value)}/></label>
      <div className="scroll"><table><thead><tr>{['Drink','In stock','Used that day','Used that month','Status','Suggested restock','Bottles received'].map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>
        {inv.map(d => { const low = +d.qty <= +d.reorder_at; return <tr key={d.id} className={low ? 'low' : ''}><td>{d.name}</td><td>{d.qty}</td>
          <td>{sold(d.name, x => x === date)}</td><td>{sold(d.name, x => x.startsWith(date.slice(0, 7)))}</td><td>{low ? 'Restock now' : 'OK'}</td><td>{suggest(d)}</td>
          <td><input type="number" min="1" value={add[d.id] ?? (suggest(d) || '')} onChange={e => setAdd({ ...add, [d.id]: e.target.value })}/><button onClick={() => restock(d)}>Restock</button></td></tr>; })}
      </tbody></table></div></section></>;
}
