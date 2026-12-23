'use client';
import { useEffect, useState } from 'react';
import { api } from '../api';
import CatPick from '../catpick';
const TYPES = ['kitchenware', 'cleaning', 'linen', 'furniture', 'food', 'soft drink', 'alcohol', 'other'];
const UNITS = ['piece', 'set', 'pack', 'bottle', 'can', 'kg', 'litre'];
const blank = { name: '', type: 'kitchenware', unit: 'piece', qty: '', unit_cost: '', supplier: '', reorder_at: '0', price: '0' };
const iso = d => d.toLocaleDateString('en-CA');
const rs = n => 'Rs. ' + (+n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
const total = list => list.reduce((a, p) => a + (+p.cost || 0), 0);
export default function Inventory() {
  const [items, setItems] = useState([]), [buys, setBuys] = useState([]), [f, setF] = useState(blank), [edit, setEdit] = useState();
  const [month, setMonth] = useState(iso(new Date()).slice(0, 7)), [show, setShow] = useState('all'), [msg, setMsg] = useState('');
  const load = () => Promise.all([api('/inventory'), api('/purchases')]).then(([i, p]) => { setItems(i); setBuys(p.reverse()); }).catch(e => setMsg(e.message));
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  async function run(job, done) { try { await job(); setMsg(done); load(); } catch (e) { setMsg(e.message); } }
  const typeOf = x => x?.type || (x?.group ? 'soft drink' : 'other');
  const find = name => items.find(x => x.name.toLowerCase() === name.trim().toLowerCase());
  const known = find(f.name);
  function buy(e) {
    e.preventDefault();
    run(async () => {
      const item = known || await api('/inventory', { name: f.name.trim(), type: f.type, group: f.type, unit: f.unit, qty: 0, reorder_at: +f.reorder_at, price: +f.price, cat: f.cat, sub: f.sub, buy_price: +f.unit_cost, supplier: f.supplier });
      await api('/purchases', { item: item.name, qty: +f.qty, unit_cost: +f.unit_cost, cost: +f.qty * +f.unit_cost, supplier: f.supplier });
      if (known) await api('/inventory', { id: known.id, buy_price: +f.unit_cost, supplier: f.supplier });
      setF(blank);
    }, 'Purchase saved');
  }
  function used(x) {
    const n = +prompt(`How many ${x.name} were used or broken?`);
    if (n > 0 && n <= +x.qty) run(() => api('/inventory', { id: x.id, qty: +x.qty - n }), 'Stock updated');
    else if (n) setMsg('Enter a number up to the stock you have');
  }
  const input = (obj, set, key, label, type = 'number') => <label>{label}<input type={type} min={key === 'qty' && obj === f ? 1 : 0} step="any" required={key !== 'supplier'} value={obj[key] ?? ''} onChange={e => set({ ...obj, [key]: e.target.value })}/></label>;
  const select = (obj, set, key, label, list) => <label>{label}<select value={obj[key] || list[0]} onChange={e => set({ ...obj, [key]: e.target.value })}>{list.map(o => <option key={o}>{o}</option>)}</select></label>;
  const table = (heads, rows) => <div className="scroll"><table><thead><tr>{heads.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows}</tbody></table></div>;
  const today = iso(new Date()), monday = new Date(); monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const day = p => p.created?.slice(0, 10) || '';
  const inMonth = buys.filter(p => day(p).startsWith(month));
  const shown = items.filter(x => show === 'all' || typeOf(x) === show);
  return <><h1>Inventory and purchases</h1><p role="status">{msg}</p>
    <div className="stats">{[['Spent today', buys.filter(p => day(p) === today), '#3e6381'], ['Spent this week', buys.filter(p => day(p) >= iso(monday)), '#379873'], [`Spent in ${month}`, inMonth, '#2f4f6b']].map(([l, list, c]) => <div key={l} style={{ background: c }}><span>{l}<b>{rs(total(list))}</b></span></div>)}</div>
    <section className="card"><h2>Add a purchase</h2><form onSubmit={buy}>
      <label>Item<input list="items" required placeholder="Plates, glasses, brooms" value={f.name} onChange={e => setF({ ...f, name: e.target.value })}/><datalist id="items">{items.map(x => <option key={x.id} value={x.name}/>)}</datalist></label>
      {!known && <>{select(f, setF, 'type', 'Category', TYPES)}{select(f, setF, 'unit', 'Unit', UNITS)}{input(f, setF, 'reorder_at', 'Warn me at')}{input(f, setF, 'price', 'Selling price (0 if not sold)')}<CatPick value={f} onChange={setF}/></>}
      {input(f, setF, 'qty', 'How many')}{input(f, setF, 'unit_cost', 'Price each')}{input(f, setF, 'supplier', 'Supplier', 'text')}
      <p>Total: <b>{rs(+f.qty * +f.unit_cost)}</b></p><button>Save purchase</button></form></section>
    {edit && <section className="card"><h2>Edit {edit.name}</h2><form onSubmit={e => { e.preventDefault(); run(async () => { await api('/inventory', edit); setEdit(); }, 'Item updated'); }}>
      {select(edit, setEdit, 'type', 'Category', TYPES)}{select(edit, setEdit, 'unit', 'Unit', UNITS)}{input(edit, setEdit, 'qty', 'In stock')}{input(edit, setEdit, 'reorder_at', 'Warn me at')}{input(edit, setEdit, 'price', 'Selling price')}<CatPick value={edit} onChange={setEdit}/><button>Save changes</button><button type="button" onClick={() => setEdit()}>Cancel</button></form></section>}
    <section className="card"><h2>Stock now</h2><select aria-label="Show category" value={show} onChange={e => setShow(e.target.value)}><option value="all">All categories</option>{TYPES.map(t => <option key={t}>{t}</option>)}</select>
      {table(['Item', 'Category', 'In stock', 'Price each', 'Total spent', ''], shown.map(x => <tr key={x.id} className={+x.qty <= +x.reorder_at ? 'low' : ''}><td>{x.name}</td><td>{typeOf(x)}</td><td>{x.qty} {UNITS.includes(x.unit) ? x.unit : ''}</td><td>{x.buy_price ? rs(x.buy_price) : '-'}</td><td>{rs(total(buys.filter(p => p.item === x.name)))}</td>
        <td><button onClick={() => used(x)}>Used or broken</button><button onClick={() => setEdit({ ...x, type: typeOf(x) })}>Edit</button><button onClick={() => confirm(`Delete ${x.name}?`) && run(() => api(`/delete/inventory/${x.id}`, {}), 'Item deleted')}>Delete</button></td></tr>))}</section>
    <section className="card"><h2>Purchase history</h2><label>Month<input type="month" value={month} onChange={e => e.target.value && setMonth(e.target.value)}/></label>
      <p>{TYPES.map(t => [t, total(inMonth.filter(p => typeOf(find(p.item || '')) === t))]).filter(x => x[1]).map(([t, v]) => `${t}: ${rs(v)}`).join(' | ')}</p>
      {table(['Date and time', 'Item', 'How many', 'Price each', 'Total', 'Supplier', ''], inMonth.map(p => <tr key={p.id}><td>{p.created?.replace('T', ' ')}</td><td>{p.item}</td><td>{p.qty}</td><td>{p.unit_cost ? rs(p.unit_cost) : '-'}</td><td>{rs(p.cost)}</td><td>{p.supplier || '-'}</td>
        <td><button onClick={() => confirm('Delete this purchase and remove its stock?') && run(() => api(`/delete/purchases/${p.id}`, {}), 'Purchase deleted')}>Delete</button></td></tr>))}</section></>;
}
