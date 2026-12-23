'use client';
import { useEffect, useState } from 'react';
import { api } from '../api';
import { downloadBill } from '../billPdf';
import Receipt from '../receipt';
const rs = n => 'Rs. ' + n.toLocaleString(undefined, { minimumFractionDigits: 2 });
const css = `
.bcards{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:20px;margin:0 0 24px;perspective:900px}
.bcards .bcard{margin:0;padding:20px;text-align:left;border-radius:16px;text-transform:capitalize;display:flex;flex-direction:column;gap:6px;box-shadow:0 10px 0 rgba(0,0,0,.18),0 20px 28px rgba(20,45,70,.25);transition:transform .25s;animation:float 4s ease-in-out infinite}
.bcards .bcard:nth-child(2){animation-delay:.5s}.bcards .bcard:nth-child(3){animation-delay:1s}
.bcard strong{font-size:40px;line-height:1}
.bcards .bcard:hover,.bcards .bcard:focus-visible{animation:none;transform:translateY(-10px) rotateX(10deg) rotateY(-6deg)}
.bcards .bcard.active{outline:3px solid #14263a;outline-offset:3px}
@keyframes float{50%{translate:0 -8px}}
@media(prefers-reduced-motion:reduce){.bcards .bcard{animation:none;transition:none}}
@media print{.bcards{display:none}}
`;
export default function Billing() {
  const [opts, setOpts] = useState([]), [ref, setRef] = useState(''), [b, setB] = useState(), [method, setMethod] = useState('cash'), [msg, setMsg] = useState('');
  const [orders, setOrders] = useState([]), [stays, setStays] = useState([]);
  const [tab, setTab] = useState('pending'), [paid, setPaid] = useState([]), [busy, setBusy] = useState(true);
  async function load() {
    const [r, e, t, o, p] = await Promise.all(['reservations', 'events', 'tables', 'orders', 'payments'].map(k => api('/' + k)));
    const today = new Date().toLocaleDateString('en-CA');
    // completed = service finished but money still due; pending = still in progress
    const all = [
      ...r.filter(x => x.status !== 'cancelled').map(x => [`reservation/${x.id}`, `Room ${x.room}, ${x.guest}`, x.status === 'out']),
      ...e.map(x => [`event/${x.id}`, `Event, ${x.client}`, x.date < today]),
      ...t.map(x => [`table/${x.name}`, x.name, !o.some(y => y.place === x.name && !y.res && !y.paid && y.status !== 'served')])];
    const due = await Promise.all(all.map(async ([v, label, done]) => {
      const { total } = await api('/bill/' + v.split('/').map(encodeURIComponent).join('/'));
      return { v, label, total, state: done ? 'completed' : 'pending' };
    }));
    setOpts(due.filter(x => x.total > 0));
    setOrders(o); setStays(r); setPaid(p.reverse()); setBusy(false);
  }
  useEffect(() => { load().catch(e => { setMsg(e.message); setBusy(false); }); }, []);
  async function pick(v) { setRef(v); setMsg(''); setB(v ? await api('/bill/' + v) : null); }
  useEffect(() => { const q = new URLSearchParams(window.location.search).get('bill'); if (q) pick(q).catch(e => setMsg(e.message)); }, []);
  async function pay() { try { await api('/pay/' + ref, { method }); setMsg('Payment recorded'); setB(await api('/bill/' + ref)); await load(); } catch (e) { setMsg(e.message); } }
  const lines = b ? [['Room charges', b.room], ['Hall charges', b.hall], ['Food and beverage', b.fnb], ['Service charge (10%)', b.service], ['Taxes', b.tax], ['Total', b.total]].filter(l => l[1] || l[0] === 'Total') : [];
  const groups = { pending: opts.filter(x => x.state === 'pending'), completed: opts.filter(x => x.state === 'completed'), paid };
  const cards = [['pending', '⏳', '#d98a1f'], ['completed', '✅', '#3e6381'], ['paid', '💰', '#379873']];
  const sum = list => list.reduce((n, x) => n + x.total, 0);
  function choose(t) { setTab(t); setRef(''); setB(null); setMsg(''); }
  const itemsIn = list => list.flatMap(o => o.items);
  const openItems = v => { const [kind, id] = v.split('/'); return itemsIn(orders.filter(o => !o.paid && (kind === 'table' ? !o.res && o.place === id : kind === 'reservation' && o.res === Number(id)))); };
  // a paid order carries the same time as its payment
  const paidItems = x => itemsIn(orders.filter(o => o.paid && o.paid_at === x.created && (o.res ? stays.some(r => r.id === o.res && r.guest === x.name) : o.place === x.name)));
  const itemRows = list => list.map((i, n) => <p className="row" key={n}><span>{i.qty} × {i.name}</span><span>{rs(i.qty * i.price)}</span></p>);
  function shareText() {
    let p = b.phone.replace(/\D/g, ''); if (p.startsWith('0')) p = '94' + p.slice(1);
    const text = `SeeNaaLee Villa invoice\n${b.name}\n` + openItems(ref).map(i => `${i.qty} x ${i.name}: ${rs(i.qty * i.price)}\n`).join('') + lines.map(l => `${l[0]}: ${rs(l[1])}`).join('\n') + '\nThank you for staying with us!';
    window.open(`https://wa.me/${p}?text=${encodeURIComponent(text)}`);
  }
  return <>{b && <Receipt name={b.name} bill={b}/>}<style>{css}</style><h1>Billing and payments</h1>
    <div className="bcards">{cards.map(([k, icon, color]) => <button key={k} className={tab === k ? 'bcard active' : 'bcard'} style={{ background: color }} aria-pressed={tab === k} onClick={() => choose(k)}>
      <span>{icon} {k}</span><strong>{busy ? '…' : groups[k].length}</strong><small>{rs(sum(groups[k]))}</small></button>)}</div>
    {tab !== 'paid' ? <select value={ref} onChange={e => pick(e.target.value).catch(x => setMsg(x.message))}><option value="">Choose a {tab} bill</option>{groups[tab].map(x => <option key={x.v} value={x.v}>{x.label} ({rs(x.total)})</option>)}</select>
      : paid.map(x => <section className="card invoice" key={x.id}><p><b>{x.name}</b><br /><small>{x.method}, {x.created.replace('T', ' ')}</small></p>
        {itemRows(paidItems(x))}{x.room > 0 && <p className="row">Room charges<span>{rs(x.room)}</span></p>}{x.hall > 0 && <p className="row">Hall charges<span>{rs(x.hall)}</span></p>}
        {x.fnb > 0 && !paidItems(x).length && <p>Item details were not recorded for this bill.</p>}<p className="row">Total paid<b>{rs(x.total)}</b></p></section>)}
    {tab !== 'paid' && !b && groups[tab].map(x => <section className="card invoice" key={x.v}><p><b>{x.label}</b></p>{itemRows(openItems(x.v))}
      <p className="row">Total with charges<b>{rs(x.total)}</b></p><button onClick={() => pick(x.v).catch(e => setMsg(e.message))}>Open bill</button></section>)}
    {!busy && !groups[tab].length && <p>No {tab} bills.</p>}
    {!b && <p>{msg}</p>}
    {b && <section className="card invoice"><h2><img src="/logo.png" alt="" />SeeNaaLee Villa invoice</h2><p>{b.name}</p>{itemRows(openItems(ref))}{lines.map(([l, v]) => <p className="row" key={l}>{l}<b>{rs(v)}</b></p>)}
      <select value={method} onChange={e => setMethod(e.target.value)}><option>cash</option><option>card</option><option>bank</option></select>
      <button onClick={pay} disabled={!b.total}>Record payment</button><button onClick={shareText}>Send text on WhatsApp</button><button onClick={() => print()}>Print</button><button disabled={!b.total} onClick={() => downloadBill(b.name, b)}>Download PDF</button><p>{msg}</p></section>}</>;
}
