'use client';
import { useEffect, useState } from 'react';
import { makeInvoice } from './invoice';
import { api } from './api';
const rs = n => 'Rs. ' + (+n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
const label = i => i.sub || i.name;
const nos = c => c.nos.map(n => '#' + String(n).padStart(2, '0')).join(', ');
const totals = c => [['Food and drinks', c.fnb], ['Service charge (10%)', c.service], ['Taxes', c.tax], ['Total', c.total]].filter(l => l[1]);
const lines = c => [`Orders ${nos(c)}`, `${c.place} ${c.customer}`, c.time.replace('T', ' '),
  ...c.items.map(i => `${i.qty} x ${label(i)}: ${rs(i.qty * i.price)}`), ...totals(c).map(([l, v]) => `${l}: ${rs(v)}`), ...(c.room ? ['Room charges are not included'] : [])];
export default function BillCards({ only = '' }) {
  const [cards, setCards] = useState([]), [phones, setPhones] = useState({}), [show, setShow] = useState('unpaid'), [method, setMethod] = useState('cash'), [msg, setMsg] = useState('');
  const load = () => api('/bill-cards').then(all => setCards(all.filter(c => c.place.startsWith(only)))).catch(e => setMsg(e.message));
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, []);
  function whatsapp(c) {
    let p = (phones[c.key] ?? c.phone).replace(/\D/g, ''); if (p.startsWith('0')) p = '94' + p.slice(1);
    if (p.length < 10) return setMsg("Enter the customer's phone number on the bill");
    window.open(`https://wa.me/${p}?text=${encodeURIComponent(['SeeNaaLee Villa bill', ...lines(c), 'Thank you, come again!'].join('\n'))}`);
  }
  const fileName = c => `SeeNaaLee-bill-${c.place.replace(/[^a-z0-9]+/gi, '-')}.pdf`;
  async function pdf(c) {
    try { (await makeInvoice(c)).save(fileName(c)); } catch (e) { setMsg(e.message); }
  }
  async function printOne(c) {
    const w = window.open('');
    if (!w) return setMsg('Allow pop-ups to print');
    try { const d = await makeInvoice(c); d.autoPrint(); w.location.href = d.output('bloburl'); } catch (e) { w.close(); setMsg(e.message); }
  }
  const stateOf = c => c.cancelled ? 'cancelled' : c.paid ? 'paid' : 'unpaid';
  const serve = async c => { for (const id of c.ids) await api('/orders', { id, status: 'served' }); };
  async function act(job, next) { try { await job(); setShow(next); setMsg(''); load(); } catch (e) { setMsg(e.message); load(); } }
  const pay = c => confirm(`${c.ready ? '' : 'Mark as served and '}record ${rs(c.total)} paid by ${method}?`) && act(async () => { if (!c.ready) await serve(c); await api('/pay/table/' + encodeURIComponent(c.place), { method, ids: c.ids }); }, 'paid');
  const cancel = c => confirm(`Cancel orders ${nos(c)}? Stock will be returned.`) && act(() => api('/cancel-bill', { ids: c.ids }), 'cancelled');
  const list = cards.filter(c => stateOf(c) === show);
  return <section className="card"><h2>Customer bills</h2>
    <div className="noprint">{['unpaid', 'paid', 'cancelled'].map(t => <button key={t} className={show === t ? 'on' : ''} onClick={() => setShow(t)} style={{ textTransform: 'capitalize' }}>{t} ({cards.filter(c => stateOf(c) === t).length})</button>)}
      <select aria-label="Payment method" value={method} onChange={e => setMethod(e.target.value)}><option>cash</option><option>card</option><option>bank</option></select></div>
    <p role="status">{msg}</p>{!list.length && <p>No bills here.</p>}
    <div className="bills">{list.map(c => <article className="bill" key={c.key}>
      <header><img src="/logo.png" alt="" /><div><b>{c.place}</b><br/><small>{nos(c)}</small></div><em style={{ textTransform: 'capitalize', color: c.cancelled ? '#c0392b' : undefined }}>{stateOf(c)}</em></header>
      <p>{c.customer}<br/><small>{c.time.replace('T', ' ')}</small></p>
      {c.items.map((i, n) => <p className="row" key={n}>{i.qty}× {label(i)}<span>{rs(i.qty * i.price)}</span></p>)}
      {totals(c).map(([l, v]) => <p className="row" key={l}>{l}<b>{rs(v)}</b></p>)}
      {c.room && <small>Room charges are not included</small>}
      <div className="noprint"><input type="tel" aria-label="Customer phone" placeholder="Customer phone" value={phones[c.key] ?? c.phone} onChange={e => setPhones({ ...phones, [c.key]: e.target.value })}/>
        <button onClick={() => whatsapp(c)}>WhatsApp</button><button onClick={() => printOne(c)}>Print</button><button onClick={() => pdf(c)}>PDF</button>
        {!c.paid && !c.cancelled && <p>{!c.room && <button onClick={() => pay(c)}>Paid</button>}
          {sessionStorage.getItem('role') === 'admin' && <button style={{ background: '#c0392b' }} onClick={() => cancel(c)}>Cancel</button>}</p>}</div></article>)}</div></section>;
}
