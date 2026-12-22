'use client';
import { useEffect, useState } from 'react';
import { api } from '../api';
import Toasts from './toasts';
export default function POS() {
  const [menu, setMenu] = useState([]), [places, setPlaces] = useState([]), [orders, setOrders] = useState([]);
  const [place, setPlace] = useState(''), [cart, setCart] = useState({}), [covers, setCovers] = useState(1), [msg, setMsg] = useState('');
  const [tab, setTab] = useState('all');
  const [inv, setInv] = useState([]), [note, setNote] = useState('');
  const load = () => { api('/inventory').then(setInv); return api('/orders').then(o => setOrders(o)); };
  useEffect(() => { api('/menu').then(setMenu);
    Promise.all([api('/tables'), api('/reservations')]).then(([t, r]) => setPlaces([...t.map(x => x.name), ...r.filter(x => x.status === 'in').map(x => 'Room ' + x.room)]));
    load(); const i = setInterval(load, 5000); return () => clearInterval(i); }, []);
  async function send() { try { const names = Object.keys(cart).map(id => menu.find(m => m.id == id)?.stock).filter(Boolean); await api('/order', { place, covers, items: cart }); setCart({}); setMsg('Order sent'); load(); const fresh = await api('/inventory'); setNote(fresh.filter(x => names.includes(x.name)).map(x => `${x.name}: ${x.qty} left`).join(', ')); } catch (e) { setMsg(e.message); } }
  const step = async o => { await api('/orders', { id: o.id, status: o.status === 'new' ? 'preparing' : 'served' }); load(); };
  return <><h1>Restaurant and bar POS</h1><Toasts note={note} inv={inv} close={() => setNote('')}/><div className="chips">{places.map(p => <button key={p} className={p === place ? 'on' : ''} onClick={() => setPlace(p)}>{p}</button>)}</div>
    <div className="two"><section className="card"><div className="menu">{menu.map(m => <button key={m.id} onClick={() => setCart({ ...cart, [m.id]: (cart[m.id] || 0) + 1 })}>{m.category === 'bar' ? '🍸' : '🍛'}<br/>{m.name}<br/>Rs. {m.price}{inv.filter(x => x.name === m.stock).map(x => <small key={x.id}><br/>{x.qty} left</small>)}</button>)}</div></section>
    <section className="card"><h2>{place || 'Choose a table or room'}</h2>{Object.entries(cart).map(([id, q]) => <p className="row" key={id}>{q}× {menu.find(m => m.id == id)?.name}<button onClick={() => { const c = { ...cart }; delete c[id]; setCart(c); }}>Remove</button></p>)}
      <label>Covers<input type="number" min="0" value={covers} onChange={e => setCovers(e.target.value)}/></label><button disabled={!place} onClick={send}>Send order</button><p>{msg}</p></section></div>
    {['food','bar'].map(t => <section className="card" key={t}><h2>{t === 'food' ? 'Kitchen' : 'Bar'} queue</h2>{orders.filter(o => o.type === t && o.status !== 'served').map(o => <p className="row" key={o.id}><span><b>{o.place}</b> {o.items.map(i => `${i.qty}× ${i.name}`).join(', ')}</span><button onClick={() => step(o)}>{o.status === 'new' ? 'Start preparing' : 'Mark served'}</button></p>)}</section>)}
    <section className="card"><h2>Completed orders</h2>{[['all','All'],['food','Kitchen'],['bar','Bar']].map(([v, l]) => <button key={v} className={tab === v ? 'on' : ''} onClick={() => setTab(v)}>{l}</button>)}{orders.filter(o => o.status === 'served' && (tab === 'all' || o.type === tab)).reverse().map(o => <p className="row" key={o.id}><span>#{o.id} <b>{o.place}</b> {o.items.map(i => `${i.qty}× ${i.name}`).join(', ')}, Rs. {o.items.reduce((a, i) => a + i.qty * i.price, 0)}<br/><small>{o.created.replace('T', ' ')}</small></span>{o.paid ? <b>Paid</b> : <a href={'/billing?bill=' + encodeURIComponent(o.res ? `reservation/${o.res}` : `table/${o.place}`)}>Go to bill</a>}</p>)}</section></>;
}
