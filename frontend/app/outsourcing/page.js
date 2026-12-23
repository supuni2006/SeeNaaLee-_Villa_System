'use client';
import { useEffect, useState } from 'react';
import { api } from '../api';
export default function Outsourcing() {
  const [menu, setMenu] = useState([]), [inv, setInv] = useState([]), [cats, setCats] = useState([]), [orders, setOrders] = useState([]);
  const [cart, setCart] = useState({}), [cat, setCat] = useState('all'), [sub, setSub] = useState('all'), [find, setFind] = useState('');
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [now, setNow] = useState('');
  const load = () => Promise.all([api('/menu'), api('/inventory'), api('/categories'), api('/orders')]).then(([m, i, c, o]) => { setMenu(m); setInv(i); setCats(c); setOrders(o); }).catch(e => setMsg(e.message));
  useEffect(() => { load(); const tick = () => setNow(new Date().toLocaleString('en-GB')); tick(); const a = setInterval(load, 10000), b = setInterval(tick, 1000); return () => { clearInterval(a); clearInterval(b); }; }, []);
  const change = (id, n) => setCart(old => { const c = { ...old, [id]: (old[id] || 0) + n }; if (c[id] < 1) delete c[id]; return c; });
  const item = id => menu.find(m => m.id == id);
  const total = Object.entries(cart).reduce((a, [id, q]) => a + q * (item(id)?.price || 0), 0);
  async function save() {
    const place = `Outsourcing - ${Date.now() % 1000000}`;
    setBusy(true);
    try { await api('/order', { place, covers: 0, items: cart }); setCart({}); await api('/pay/table/' + encodeURIComponent(place), { method: 'cash' }); setMsg('Sale saved'); } catch (e) { setMsg(e.message); }
    setBusy(false); load();
  }
  const sales = {};
  orders.filter(o => o.place.startsWith('Outsourcing')).forEach(o => { const s = sales[o.place] ||= { created: o.created, items: [] }; s.items.push(...o.items); });
  return <><h1>Outsourcing</h1><p role="status">{msg}</p>
    <div className="two"><section className="card"><input type="search" aria-label="Search the menu" placeholder="Search the menu" value={find} onChange={e => setFind(e.target.value)}/>
      <div>{['all', ...cats.filter(c => !c.parent).map(c => c.name)].map(v => <button key={v} className={cat === v ? 'on' : ''} onClick={() => { setCat(v); setSub('all'); }}>{v === 'all' ? 'All' : v}</button>)}</div>
      <div>{cats.filter(c => c.parent === cat).map(c => <button key={c.id} className={sub === c.name ? 'on' : ''} onClick={() => setSub(sub === c.name ? 'all' : c.name)}>{c.name}</button>)}</div>
      <div className="menu">{menu.filter(m => (cat === 'all' || m.group === cat) && (sub === 'all' || m.sub === sub) && `${m.name} ${m.sub || ''}`.toLowerCase().includes(find.trim().toLowerCase())).map(m => <button key={m.id} onClick={() => change(m.id, 1)}>{m.name}<br/>Rs. {m.price}{inv.filter(x => x.name === m.stock).map(x => <small key={x.id}><br/>{x.qty} left</small>)}</button>)}</div></section>
    <section className="card" data-nosearch=""><h2>Order</h2><p>{now}</p>
      {Object.entries(cart).map(([id, q]) => <p className="row" key={id}><span>{item(id)?.name}<br/><small>Rs. {q * (item(id)?.price || 0)}</small></span><span><button onClick={() => change(id, -1)}>−</button> <b>{q}</b> <button onClick={() => change(id, 1)}>+</button></span></p>)}
      <p>Total: <b>Rs. {total}</b></p><button disabled={busy || !Object.keys(cart).length} onClick={save}>Save sale</button></section></div>
    <section className="card"><h2>Sales</h2><div className="scroll"><table><thead><tr><th>Date and time</th><th>Order</th><th>Total</th></tr></thead><tbody>
      {Object.entries(sales).reverse().map(([key, s]) => <tr key={key}><td>{s.created.replace('T', ' ')}</td><td>{s.items.map(i => `${i.qty}× ${i.sub || i.name}`).join(', ')}</td><td>Rs. {s.items.reduce((a, i) => a + i.qty * i.price, 0)}</td></tr>)}</tbody></table></div></section></>;
}
