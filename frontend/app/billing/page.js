'use client';
import { useEffect, useState } from 'react';
import { api } from '../api';
const rs = n => 'Rs. ' + n.toLocaleString(undefined, { minimumFractionDigits: 2 });
export default function Billing() {
  const [opts, setOpts] = useState([]), [ref, setRef] = useState(''), [b, setB] = useState(), [method, setMethod] = useState('cash'), [msg, setMsg] = useState('');
  useEffect(() => { Promise.all([api('/reservations'), api('/events'), api('/tables')]).then(([r, e, t]) => setOpts([
    ...r.filter(x => x.status !== 'cancelled').map(x => [`reservation/${x.id}`, `Room ${x.room}, ${x.guest}`]),
    ...e.map(x => [`event/${x.id}`, `Event, ${x.client}`]), ...t.map(x => [`table/${x.name}`, x.name])])); }, []);
  async function pick(v) { setRef(v); setMsg(''); setB(v ? await api('/bill/' + v) : null); }
  useEffect(() => { const q = new URLSearchParams(window.location.search).get('bill'); if (q) pick(q).catch(e => setMsg(e.message)); }, []);
  async function pay() { try { await api('/pay/' + ref, { method }); setMsg('Payment recorded'); } catch (e) { setMsg(e.message); } }
  const lines = b ? [['Room charges', b.room], ['Hall charges', b.hall], ['Food and beverage', b.fnb], ['Service charge (10%)', b.service], ['Taxes', b.tax], ['Total', b.total]].filter(l => l[1] || l[0] === 'Total') : [];
  function shareText() {
    let p = b.phone.replace(/\D/g, ''); if (p.startsWith('0')) p = '94' + p.slice(1);
    const text = `SeeNaaLee Villa invoice\n${b.name}\n` + lines.map(l => `${l[0]}: ${rs(l[1])}`).join('\n') + '\nThank you for staying with us!';
    window.open(`https://wa.me/${p}?text=${encodeURIComponent(text)}`);
  }
  return <><h1>Billing and payments</h1><select value={ref} onChange={e => pick(e.target.value)}><option value="">Choose a bill</option>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    {b && <section className="card invoice"><h2><img src="/logo.png" alt="" />SeeNaaLee Villa invoice</h2><p>{b.name}</p>{lines.map(([l, v]) => <p className="row" key={l}>{l}<b>{rs(v)}</b></p>)}
      <select value={method} onChange={e => setMethod(e.target.value)}><option>cash</option><option>card</option><option>bank</option></select>
      <button onClick={pay}>Record payment</button><button onClick={shareText}>Send text on WhatsApp</button><button onClick={() => print()}>Print</button><p>{msg}</p></section>}</>;
}
