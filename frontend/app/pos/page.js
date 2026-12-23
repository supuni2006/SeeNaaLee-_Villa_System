'use client';
import { useEffect, useState } from 'react';
import { api } from '../api';
import Toasts from './toasts';
export default function POS() {
  const [menu, setMenu] = useState([]), [places, setPlaces] = useState([]), [orders, setOrders] = useState([]);
  const [place, setPlace] = useState(''), [cart, setCart] = useState({}), [covers, setCovers] = useState(1), [msg, setMsg] = useState('');
  const [customer, setCustomer] = useState(''), [assign, setAssign] = useState(''), [team, setTeam] = useState([]), [me, setMe] = useState({});
  const [tab, setTab] = useState('all');
  const [inv, setInv] = useState([]), [note, setNote] = useState('');
  const [cat, setCat] = useState('all'), [find, setFind] = useState('');
  const [cats, setCats] = useState([]), [sub, setSub] = useState('all');
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 5000); return () => clearTimeout(t); }, [msg]);
  const change = (id, n) => setCart(old => { const c = { ...old, [id]: (old[id] || 0) + n }; if (c[id] < 1) delete c[id]; return c; });
  const load = () => { api('/inventory').then(setInv); return api('/orders').then(o => setOrders(o.filter(x => !x.place.startsWith('Outsourcing')))); };
  useEffect(() => { api('/menu').then(setMenu); api('/categories').then(setCats);
    api('/places').then(setPlaces);
    api('/me').then(u => { setMe(u); if (u.role === 'admin') api('/staff-accounts').then(setTeam); });
    load(); const i = setInterval(load, 5000); return () => clearInterval(i); }, []);
  async function send() { try { const names = Object.keys(cart).map(id => menu.find(m => m.id == id)?.stock).filter(Boolean); await api('/order', { place, covers, items: cart, customer, assign }); setCart({}); setCustomer(''); setAssign(''); setMsg('Order sent'); load(); const fresh = await api('/inventory'); setNote(fresh.filter(x => names.includes(x.name)).map(x => `${x.name}: ${x.qty} left`).join(', ')); } catch (e) { setMsg(e.message); } }
  const step = async o => { await api('/orders', { id: o.id, status: o.status === 'new' ? 'preparing' : 'served' }); load(); };
  const mine = me.role === 'admin' ? orders : orders.filter(o => (o.assigned_to || o.taken_by) === me.name || o.served_by === me.name);
  return <><h1>Restaurant and bar POS</h1><Toasts note={note} inv={inv} close={() => setNote('')}/>{msg && <div className="toasts" role="status"><div className="toast"><div><b>{msg}</b></div><button aria-label="Close" onClick={() => setMsg('')}>✕</button></div></div>}<div className="chips">{places.map(p => <button key={p} className={p === place ? 'on' : ''} onClick={() => setPlace(p)}>{p}</button>)}</div>
    <div className="two"><section className="card"><input type="search" aria-label="Search the menu" placeholder="Search the menu" value={find} onChange={e => setFind(e.target.value)}/>
      <div>{['all', ...cats.filter(c => !c.parent).map(c => c.name)].map(v => <button key={v} className={cat === v ? 'on' : ''} onClick={() => { setCat(v); setSub('all'); }}>{v === 'all' ? 'All' : v}</button>)}</div>
      <div>{cats.filter(c => c.parent === cat).map(c => <button key={c.id} className={sub === c.name ? 'on' : ''} onClick={() => setSub(sub === c.name ? 'all' : c.name)}>{c.name}</button>)}</div>
      <div className="menu">{menu.filter(m => (cat === 'all' || m.group === cat) && (sub === 'all' || m.sub === sub) && `${m.name} ${m.sub || ''}`.toLowerCase().includes(find.trim().toLowerCase())).map(m => <button key={m.id} onClick={() => setCart({ ...cart, [m.id]: (cart[m.id] || 0) + 1 })}>{m.category === 'bar' ? '🍸' : '🍛'}<br/>{m.name}<br/>Rs. {m.price}{inv.filter(x => x.name === m.stock).map(x => <small key={x.id}><br/>{x.qty} left</small>)}</button>)}</div></section>
    <section className="card"><h2>{place || 'Choose a table or room'}</h2>{Object.entries(cart).map(([id, q]) => { const item = menu.find(m => m.id == id); return <p className="row" key={id}><span>{item?.name}<br/><small>Rs. {q * (item?.price || 0)}</small></span>
        <span><button aria-label={`One less ${item?.name}`} onClick={() => change(id, -1)}>−</button> <b>{q}</b> <button aria-label={`One more ${item?.name}`} onClick={() => change(id, 1)}>+</button></span></p>; })}
      {Object.keys(cart).length > 0 && <p className="row">Items total<b>Rs. {Object.entries(cart).reduce((a, [id, q]) => a + q * (menu.find(m => m.id == id)?.price || 0), 0)}</b></p>}
      <label>Customer name<input value={customer} maxLength="60" onChange={e => setCustomer(e.target.value)}/></label>
      {me.role === 'admin' && <label>Assign to<select value={assign} onChange={e => setAssign(e.target.value)}><option value="">No one</option>{team.map(s => <option key={s.id}>{s.name}</option>)}</select></label>}
      <label>Covers<input type="number" min="0" value={covers} onChange={e => setCovers(e.target.value)}/></label><button disabled={!place || !Object.keys(cart).length} onClick={send}>Send order</button></section></div>
    {['food','bar'].map(t => <section className="card" key={t}><h2>{t === 'food' ? 'Kitchen' : 'Bar'} queue</h2>{mine.filter(o => o.type === t && o.status !== 'served').map(o => <p className="row" key={o.id}><span>#{String(o.no).padStart(2, '0')} <b>{o.place}</b> {o.customer} {o.items.map(i => `${i.qty}× ${i.name}`).join(', ')} <small>{o.created.replace('T', ' ')}</small></span>{me.role === 'admin' && <select aria-label="Assign to" value={o.assigned_to || ''} onChange={async e => { await api('/orders', { id: o.id, assigned_to: e.target.value }); load(); }}><option value="">No one</option>{team.map(s => <option key={s.id}>{s.name}</option>)}</select>}<button onClick={() => step(o)}>{o.status === 'new' ? 'Start preparing' : 'Mark served'}</button></p>)}</section>)}
    <section className="card"><h2>Completed orders</h2>{[['all','All'],['food','Kitchen'],['bar','Bar']].map(([v, l]) => <button key={v} className={tab === v ? 'on' : ''} onClick={() => setTab(v)}>{l}</button>)}{mine.filter(o => o.status === 'served' && (tab === 'all' || o.type === tab)).reverse().map(o => <p className="row" key={o.id}><span>#{String(o.no).padStart(2, '0')} <b>{o.place}</b> {o.customer} {o.items.map(i => `${i.qty}× ${i.name}`).join(', ')}, Rs. {o.items.reduce((a, i) => a + i.qty * i.price, 0)}<br/><small>{o.created.replace('T', ' ')}</small></span>{o.paid ? <b>Paid</b> : sessionStorage.getItem('role') === 'staff' ? null : <a href={'/billing?bill=' + encodeURIComponent(o.res ? `reservation/${o.res}` : `table/${o.place}`)}>Go to bill</a>}</p>)}</section></>;
}
