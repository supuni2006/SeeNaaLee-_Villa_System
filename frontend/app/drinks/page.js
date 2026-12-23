'use client';
import { useEffect, useState } from 'react';
import { api } from '../api';
import CatPick from '../catpick';
import MenuCats from '../menucats';
const iso = d => d.toLocaleDateString('en-CA');
const rs = n => 'Rs. ' + n.toLocaleString(undefined, { maximumFractionDigits: 2 });
const add = (list, fn) => list.reduce((a, x) => a + fn(x), 0);
const isBeer = x => x.type === 'alcohol' || (/beer|lager|stout/i.test(x.name) && !/ginger/i.test(x.name));
const newItem = { type: 'soft drink', name: '', qty: '', reorder_at: '', buy_price: '', price: '', supplier: '' };
export default function Drinks() {
  const [ver, setVer] = useState(0);
  const [inv, setInv] = useState([]), [buys, setBuys] = useState([]), [orders, setOrders] = useState([]);
  const [f, setF] = useState(newItem), [r, setR] = useState({ item: '', qty: '', supplier: '', unit_cost: '' });
  const [date, setDate] = useState(iso(new Date())), [msg, setMsg] = useState('');
  const load = () => Promise.all([api('/inventory'), api('/purchases'), api('/orders')]).then(([i, p, o]) => {
    setInv(i.filter(x => x.type === 'soft drink' || x.type === 'alcohol' || (x.group === 'soft drink' && (!x.type || isBeer(x))))); setBuys(p); setOrders(o);
  }).catch(e => setMsg(e.message));
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  const names = inv.map(x => x.name);
  const mine = buys.filter(p => names.includes(p.item));
  const sales = orders.flatMap(o => o.items.filter(i => names.includes(i.stock)).map(i => ({ ...i, day: o.created.slice(0, 10) })));
  const d = new Date(date + 'T00:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  const start = iso(d); d.setDate(d.getDate() + 6); const end = iso(d);
  const buyPrice = name => +inv.find(x => x.name === name)?.buy_price || 0;
  const periods = [['This week', `${start} to ${end}`, day => day >= start && day <= end], ['This month', date.slice(0, 7), day => day.startsWith(date.slice(0, 7))]];
  const sold = (name, test) => add(sales.filter(s => s.stock === name && test(s.day)), s => s.qty);
  const suggest = x => {
    const from = iso(new Date(Date.now() - 29 * 864e5));
    return Math.max(0, Math.ceil(sold(x.name, day => day >= from) / 30 * 14 + +x.reorder_at - +x.qty));
  };
  async function create(e) {
    e.preventDefault();
    try {
      const all = await api('/inventory');
      if (all.some(x => x.name.toLowerCase() === f.name.trim().toLowerCase())) return setMsg('That item already exists. Use Restock.');
      await api('/inventory', { ...f, name: f.name.trim(), type: f.type, group: 'soft drink', unit: 'bottle', qty: 0 });
      await api('/purchases', { item: f.name.trim(), qty: +f.qty, unit_cost: +f.buy_price, cost: +f.qty * +f.buy_price, supplier: f.supplier });
      setF(newItem); setMsg('New drink purchased and added to stock'); load();
    } catch (x) { setMsg(x.message); }
  }
  async function restock(e) {
    e.preventDefault();
    try {
      const item = inv.find(x => x.name === r.item);
      await api('/purchases', { ...r, qty: +r.qty, unit_cost: +r.unit_cost, cost: +r.qty * +r.unit_cost });
      await api('/inventory', { id: item.id, buy_price: +r.unit_cost, supplier: r.supplier });
      setR({ item: '', qty: '', supplier: '', unit_cost: '' }); setMsg('Stock added'); load();
    } catch (x) { setMsg(x.message); }
  }
  const choose = name => { const x = inv.find(i => i.name === name); setR({ item: name, qty: x ? suggest(x) || '' : '', supplier: x?.supplier || '', unit_cost: x?.buy_price || '' }); };
  const field = (obj, set, key, label, type = 'number') => <label>{label}<input type={type} min="0" step="any" required value={obj[key]} onChange={e => set({ ...obj, [key]: e.target.value })}/></label>;
  const table = (heads, rows) => <div className="scroll"><table><thead><tr>{heads.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows}</tbody></table></div>;
  return <><h1>Beer and soft drink stock</h1><p role="status">{msg}</p>
    {[['Soft drinks', x => !isBeer(x)], ['Beer', isBeer]].map(([group, match]) => {
      const own = inv.filter(match).map(x => x.name), list = mine.filter(p => own.includes(p.item));
      const today = iso(new Date()), mon = new Date(); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7);
      const month = date.slice(0, 7), day = p => p.created?.slice(0, 10) || '';
      return <div key={group}><h2>{group}</h2><div className="stats">{[['Spent today', p => day(p) === today, '#3e6381'], ['Spent this week', p => day(p) >= iso(mon) && day(p) <= today, '#379873'], [`Spent in ${month}`, p => day(p).startsWith(month), '#2f4f6b']].map(([l, test, c]) =>
        <div key={l} style={{ background: c }}><span>{l}<b>{rs(add(list.filter(test), p => +p.cost || 0))}</b></span></div>)}</div></div>; })}
    <section className="card"><h2>Purchase a new drink</h2><form onSubmit={create}>
      <label>Category<select value={f.type} onChange={e => setF({ ...f, type: e.target.value })}><option value="soft drink">Soft drink</option><option value="alcohol">Beer</option></select></label><CatPick key={ver} value={f} onChange={setF}/>{field(f, setF, 'name', 'Name', 'text')}{field(f, setF, 'qty', 'Bottles bought')}{field(f, setF, 'reorder_at', 'Warn me at')}{field(f, setF, 'buy_price', 'Buy price')}{field(f, setF, 'price', 'Sell price')}{field(f, setF, 'supplier', 'Supplier', 'text')}<p>Total: <b>{rs(+f.qty * +f.buy_price)}</b></p><button>Purchase and add</button></form></section>
    <section className="card"><label>Week and month of<input type="date" value={date} onChange={e => e.target.value && setDate(e.target.value)}/></label>
      {table(['Period', 'Bought', 'Purchase cost', 'Sold', 'Sales', 'Estimated profit'], periods.map(([label, range, test]) => {
        const b = mine.filter(p => test(p.created?.slice(0, 10) || '')), s = sales.filter(x => test(x.day));
        return <tr key={label}><td>{label}<br/><small>{range}</small></td><td>{add(b, p => +p.qty)}</td><td>{rs(add(b, p => +p.cost || 0))}</td>
          <td>{add(s, x => x.qty)}</td><td>{rs(add(s, x => x.qty * x.price))}</td><td>{rs(add(s, x => x.qty * (x.price - buyPrice(x.stock))))}</td></tr>; }))}</section>
    <section className="card"><h2>Stock now</h2><p>Stock value: <b>{rs(add(inv, x => +x.qty * (+x.buy_price || 0)))}</b> | Next restock cost: <b>{rs(add(inv, x => suggest(x) * (+x.buy_price || 0)))}</b></p>
      {table(['Drink', 'In stock', 'Status', 'Buy price', 'Sell price', 'Stock value', 'Restock', 'Restock cost', ''], inv.map(x => <tr key={x.id} className={+x.qty <= +x.reorder_at ? 'low' : ''}>
        <td>{x.name}</td><td>{x.qty}</td><td>{+x.qty <= +x.reorder_at ? 'Restock now' : 'OK'}</td><td>{x.buy_price ? rs(+x.buy_price) : 'Not set'}</td><td>{rs(+x.price || 0)}</td>
        <td>{rs(+x.qty * (+x.buy_price || 0))}</td><td>{suggest(x)}</td><td>{rs(suggest(x) * (+x.buy_price || 0))}</td><td><button onClick={() => choose(x.name)}>Restock</button></td></tr>))}</section>
    <section className="card"><h2>Restock from supplier</h2><form onSubmit={restock}>
      <label>Drink<select required value={r.item} onChange={e => choose(e.target.value)}><option value="">Choose</option>{names.map(n => <option key={n}>{n}</option>)}</select></label>
      {field(r, setR, 'qty', 'Bottles received')}{field(r, setR, 'supplier', 'Supplier', 'text')}{field(r, setR, 'unit_cost', 'Price per bottle')}
      <p>Total: <b>{rs(+r.qty * +r.unit_cost)}</b></p><button>Add stock</button></form></section>
    <section className="card"><h2>Deliveries this month</h2>{table(['Date and time', 'Drink', 'Supplier', 'Bottles', 'Price each', 'Total'], mine.filter(p => p.created?.startsWith(date.slice(0, 7))).reverse().map(p =>
      <tr key={p.id}><td>{p.created.replace('T', ' ')}</td><td>{p.item}</td><td>{p.supplier || '-'}</td><td>{p.qty}</td><td>{p.unit_cost ? rs(+p.unit_cost) : '-'}</td><td>{rs(+p.cost || 0)}</td></tr>))}</section>
    <MenuCats onSaved={() => { setVer(v => v + 1); load(); }}/></>;
}
