'use client';
import { useEffect, useState } from 'react';
import { api } from '../api';
import BillCards from '../billcards';
const iso = d => d.toLocaleDateString('en-CA');
const rs = n => 'Rs. ' + (+n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
const sum = (list, key) => list.reduce((a, x) => a + (+x[key] || 0), 0);
const when = t => t?.replace('T', ' ');
export default function Billing() {
  const [data, setData] = useState({ orders: [], pays: [], buys: [], costs: [], res: [], events: [] });
  const [view, setView] = useState('pending'), [ref, setRef] = useState(''), [bill, setBill] = useState(), [method, setMethod] = useState('cash'), [msg, setMsg] = useState('');
  const load = () => Promise.all(['orders', 'payments', 'purchases', 'reservations', 'events', 'expenses'].map(k => api('/' + k)))
    .then(([orders, pays, buys, res, events, costs]) => setData({ orders, pays, buys, res, events, costs })).catch(e => setMsg(e.message));
  async function pick(v) { setRef(v); setMsg(''); if (v.startsWith('table/')) { setBill(); setTimeout(() => document.querySelector('.bills')?.scrollIntoView({ behavior: 'smooth' }), 800); return; } try { setBill(await api('/bill/' + v)); } catch (e) { setMsg(e.message); } }
  useEffect(() => {
    load(); const t = setInterval(load, 10000);
    const q = new URLSearchParams(window.location.search).get('bill'); if (q) pick(q);
    return () => clearInterval(t);
  }, []);
  const { orders, pays, buys, res, events, costs } = data;
  const groups = { pending: orders.filter(o => o.status === 'new'), open: orders.filter(o => o.status === 'preparing'), completed: orders.filter(o => o.status === 'served') };
  const cards = [['pending', 'Pending orders', groups.pending.length, '#e08a00'], ['open', 'Open orders', groups.open.length, '#3e6381'], ['completed', 'Completed orders', groups.completed.length, '#379873'], ['paid', 'Paid bills', pays.length, '#2f4f6b']];
  const monday = new Date(); monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const periods = [['This week', d => d >= iso(monday)], ['This month', d => d.startsWith(iso(new Date()).slice(0, 7))]].map(([label, test]) => {
    const p = pays.filter(x => test(x.created?.slice(0, 10) || '')), b = buys.filter(x => test(x.created?.slice(0, 10) || ''));
    return { label, got: sum(p, 'total'), tax: sum(p, 'tax'), spent: sum(b, 'cost'), other: sum(costs.filter(x => test(x.date)), 'amount'), left: sum(p, 'total') - sum(p, 'tax') - sum(b, 'cost') - sum(costs.filter(x => test(x.date)), 'amount'), count: p.length };
  });
  const unpaid = [
    ...res.filter(r => !r.paid && r.status !== 'cancelled').map(r => [`reservation/${r.id}`, `Room ${r.room}, ${r.guest}`]),
    ...events.filter(e => !e.paid).map(e => [`event/${e.id}`, `Event, ${e.client}`])];
  const lines = bill ? [['Room charges', bill.room], ['Hall charges', bill.hall], ['Food and beverage', bill.fnb], ['Service charge (10%)', bill.service], ['Taxes', bill.tax], ['Total', bill.total]].filter(l => l[1] || l[0] === 'Total') : [];
  async function pay() {
    if (!confirm(`Record ${rs(bill.total)} paid by ${method}?`)) return;
    try { await api('/pay/' + ref, { method }); setBill({ ...bill, paid: true }); setMsg('Payment recorded'); load(); } catch (e) { setMsg(e.message); }
  }
  function share() {
    let p = bill.phone.replace(/\D/g, ''); if (p.startsWith('0')) p = '94' + p.slice(1);
    const text = ['SeeNaaLee Villa invoice', bill.name, ...lines.map(([l, v]) => `${l}: ${rs(v)}`), 'Thank you for staying with us!'].join('\n');
    window.open(`https://wa.me/${p}?text=${encodeURIComponent(text)}`);
  }
  const rows = view === 'paid' ? pays : groups[view];
  return <><h1>Billing and payments</h1><p role="status">{msg}</p>
    <div className="deck noprint">{cards.map(([k, label, n, color]) => <button key={k} className={'tile' + (view === k ? ' active' : '')} style={{ '--c': color }} onClick={() => { setView(k); setTimeout(() => document.getElementById('list')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })); }}><span>{label}</span><b>{n}</b></button>)}</div>
    <section className="card noprint" id="list"><h2>{cards.find(c => c[0] === view)[1]}</h2>{!rows.length && <p>Nothing here yet.</p>}
      {rows.slice().reverse().slice(0, 50).map(x => view === 'paid'
        ? <p className="row" key={x.id}><span>#{String(x.no).padStart(2, '0')} <b>{x.name}</b>, {rs(x.total)}, {x.method}<br/><small>{when(x.created)}{x.by && ` by ${x.by}`}</small></span><b>Paid</b></p>
        : <p className="row" key={x.id}><span>#{String(x.no).padStart(2, '0')} <b>{x.place}</b> {x.customer} {x.items.map(i => `${i.qty}× ${i.sub || i.name}`).join(', ')}, {rs(x.items.reduce((a, i) => a + i.qty * i.price, 0))}<br/><small>{when(x.created)}{(x.served_by || x.assigned_to || x.taken_by) && `, ${x.served_by || x.assigned_to || x.taken_by}`}</small></span>
          {x.paid ? <b>Paid</b> : <button onClick={() => pick(x.res ? `reservation/${x.res}` : `table/${x.place}`)}>Go to bill</button>}</p>)}</section>
    <div className="two noprint">{periods.map(p => <section className="card lift" key={p.label}><h2>{p.label}</h2>
      {[[`Money received (${p.count} bills)`, p.got], ['Taxes', p.tax], ['Purchases', p.spent], ['Expenses', p.other]].map(([l, v]) => <p className="row" key={l}>{l}<b>{rs(v)}</b></p>)}
      <p className="row">Estimated profit<b style={{ color: p.left < 0 ? '#c0392b' : '#2b7a5c', fontSize: 22 }}>{rs(p.left)}</b></p></section>)}</div>
    <section className="card noprint"><h2>Unpaid bills</h2>{!unpaid.length && <p>Everything is paid.</p>}<div>{unpaid.map(([v, l]) => <button key={v} className={ref === v ? 'on' : ''} onClick={() => pick(v)}>{l}</button>)}</div></section>
    {bill && <section className="card invoice"><h2><img src="/logo.png" alt="" />SeeNaaLee Villa invoice</h2><p>{bill.name}{bill.paid && ', paid'}</p>
      {lines.map(([l, v]) => <p className="row" key={l}>{l}<b>{rs(v)}</b></p>)}
      <div className="noprint">{!bill.paid && bill.total > 0 && <><select aria-label="Payment method" value={method} onChange={e => setMethod(e.target.value)}><option>cash</option><option>card</option><option>bank</option></select><button onClick={pay}>Record payment</button></>}
        <button onClick={share}>Send on WhatsApp</button><button onClick={() => print()}>Print</button><button onClick={() => { setBill(); setRef(''); }}>Close</button></div></section>}<BillCards/></>;
}
