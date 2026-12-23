'use client';
import { useEffect, useState } from 'react';
import { api } from '../api';
import { downloadBill } from '../billPdf';
import Receipt from '../receipt';
const rs = n => 'Rs. ' + n.toLocaleString(undefined, { minimumFractionDigits: 2 });
export default function Bills() {
  const [orders, setOrders] = useState([]), [bill, setBill] = useState(), [phone, setPhone] = useState(''), [method, setMethod] = useState('cash'), [msg, setMsg] = useState('');
  const load = () => api('/orders').then(setOrders).catch(e => setMsg(e.message));
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, []);
  const unpaid = orders.filter(o => !o.paid && !o.res);
  const tables = [...new Set(unpaid.map(o => o.place))];
  async function view(place) {
    setMsg(''); setPhone('');
    try { setBill({ place, items: unpaid.filter(o => o.place === place).flatMap(o => o.items), ...await api('/bill/table/' + encodeURIComponent(place)) }); }
    catch (e) { setMsg(e.message); }
  }
  const totals = bill ? [['Food and beverage', bill.fnb], ['Service charge (10%)', bill.service], ['Taxes', bill.tax], ['Total', bill.total]].filter(l => l[1]) : [];
  function send() {
    let p = phone.replace(/\D/g, ''); if (p.startsWith('0')) p = '94' + p.slice(1);
    if (p.length < 10) return setMsg("Enter the customer's phone number");
    const text = ['SeeNaaLee Villa bill', bill.place, ...bill.items.map(i => `${i.qty} x ${i.name}: ${rs(i.qty * i.price)}`), ...totals.map(([l, v]) => `${l}: ${rs(v)}`), 'Thank you, come again!'].join('\n');
    window.open(`https://wa.me/${p}?text=${encodeURIComponent(text)}`);
  }
  async function pay() {
    try { await api('/pay/table/' + encodeURIComponent(bill.place), { method }); setBill({ ...bill, paid: true }); setMsg(`Bill completed for ${bill.place}`); load(); }
    catch (e) { setMsg(e.message); }
  }
  return <>{bill && <Receipt name={bill.place} bill={bill}/>}<h1>Bills</h1>
    <section className="card noprint"><h2>Unpaid tables</h2>{!tables.length && <p>No unpaid bills.</p>}
      {tables.map(t => { const waiting = unpaid.some(o => o.place === t && o.status !== 'served'); return <p className="row" key={t}><b>{t}</b>{waiting ? <small>Serve all orders first</small> : <button onClick={() => view(t)}>View bill</button>}</p>; })}</section>
    <p>{msg}</p>
    {bill && <section className="card invoice"><h2><img src="/logo.png" alt="" />SeeNaaLee Villa bill</h2><p>{bill.place}{bill.paid && ', paid'}</p>
      {bill.items.map((i, n) => <p className="row" key={n}>{i.qty}× {i.name}<span>{rs(i.qty * i.price)}</span></p>)}
      {totals.map(([l, v]) => <p className="row" key={l}>{l}<b>{rs(v)}</b></p>)}
      <label className="noprint">Customer phone<input type="tel" placeholder="07X XXX XXXX" value={phone} onChange={e => setPhone(e.target.value)}/></label>
      <button onClick={send}>Send on WhatsApp</button><button onClick={() => print()}>Print</button><button onClick={() => downloadBill(bill.place, bill)}>Download PDF</button>
      {!bill.paid && <><select value={method} onChange={e => setMethod(e.target.value)}><option>cash</option><option>card</option><option>bank</option></select><button onClick={pay}>Complete bill</button></>}</section>}</>;
}
