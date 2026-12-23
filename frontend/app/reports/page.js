'use client';
import { useEffect, useState } from 'react';
import { downloadReport } from '../reportPdf';
import { api } from '../api';
const iso = d => d.toLocaleDateString('en-CA');
const at = day => new Date(day + 'T12:00');
const rs = n => 'Rs. ' + (+n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
const sum = (list, key) => list.reduce((a, x) => a + (+x[key] || 0), 0);
const dayOf = t => (t || '').slice(0, 10);
const when = t => (t || '').replace('T', ' ');
function range(kind, day) {
  const a = at(day), b = at(day);
  if (kind === 'weekly') { a.setDate(a.getDate() - (a.getDay() + 6) % 7); b.setTime(a.getTime()); b.setDate(a.getDate() + 6); }
  if (kind === 'monthly') { a.setDate(1); b.setMonth(b.getMonth() + 1, 0); }
  return [iso(a), iso(b)];
}
const title = (kind, [a, b]) => kind === 'daily' ? at(a).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  : kind === 'monthly' ? at(a).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : `Week ${a} to ${b}`;
export default function Reports() {
  const [data, setData] = useState(), [kind, setKind] = useState('daily'), [sel, setSel] = useState(''), [msg, setMsg] = useState('');
  useEffect(() => {
    const load = () => Promise.all(['/payments', '/purchases', '/expenses', '/bill-cards'].map(p => api(p)))
      .then(([pays, buys, costs, cards]) => { setData({ pays, buys, costs, cancelled: cards.filter(c => c.cancelled) }); setMsg(''); }).catch(e => setMsg(e.message));
    load(); const t = setInterval(load, 30000); return () => clearInterval(t);
  }, []);
  if (!data) return <><h1>Reports</h1><p>{msg || 'Loading…'}</p></>;
  const today = iso(new Date());
  function report(start) {
    const r = range(kind, start), inside = d => d >= r[0] && d <= r[1];
    const pays = data.pays.filter(x => inside(dayOf(x.created))), buys = data.buys.filter(x => inside(dayOf(x.created)));
    const costs = data.costs.filter(x => inside(x.date)), cancelled = data.cancelled.filter(x => inside(dayOf(x.time)));
    const got = sum(pays, 'total'), tax = sum(pays, 'tax'), bought = sum(buys, 'cost'), spent = sum(costs, 'amount');
    const summary = [['Money received', got], ['Cash', sum(pays.filter(p => p.method === 'cash'), 'total')], ['Card', sum(pays.filter(p => p.method === 'card'), 'total')], ['Bank', sum(pays.filter(p => p.method === 'bank'), 'total')],
      ['Service charge included', sum(pays, 'service')], ['Taxes included', tax], ['Purchases', bought], ['Expenses', spent], ['Estimated profit', got - tax - bought - spent]];
    const sections = [
      ['Paid bills', pays.map(p => [when(p.created), p.name, p.method, p.by || '-', rs(p.total)])],
      ['Purchases', buys.map(p => [when(p.created), p.item, `Qty ${p.qty}`, p.supplier || '-', rs(p.cost)])],
      ['Expenses', costs.map(x => [x.date, x.type, x.note || '-', rs(x.amount)])],
      ['Cancelled orders', cancelled.map(c => [when(c.time), c.place, c.nos.map(n => '#' + n).join(' '), rs(c.total)])]];
    return { r, got, profit: got - tax - bought - spent, count: pays.length, summary, sections };
  }
  const days = [today, ...data.pays.map(x => dayOf(x.created)), ...data.buys.map(x => dayOf(x.created)), ...data.costs.map(x => x.date), ...data.cancelled.map(x => dayOf(x.time))].filter(Boolean);
  const starts = [...new Set(days.map(d => range(kind, d)[0]))].sort().reverse();
  const current = starts.includes(sel) ? sel : range(kind, today)[0];
  const open = report(current);
  async function pdf() {
    try { await downloadReport(kind, title(kind, open.r), open); } catch (e) { setMsg(e.message); }
  }
  return <><h1>Reports</h1><p role="status">{msg}</p>
    <div>{['daily', 'weekly', 'monthly'].map(k => <button key={k} className={kind === k ? 'on' : ''} style={{ textTransform: 'capitalize' }} onClick={() => { setKind(k); setSel(''); }}>{k}</button>)}</div>
    <div className="deck" style={{ marginTop: 16 }}>{starts.map(s => { const x = report(s), now = x.r[0] <= today && today <= x.r[1];
      return <button key={s} className={'tile' + (s === current ? ' active' : '')} style={{ '--c': now ? '#379873' : '#3e6381' }} onClick={() => setSel(s)}>
        <span>{title(kind, x.r)}</span><br/><small>{kind === 'daily' ? x.r[0] : `${x.r[0]} to ${x.r[1]}`}{now ? ' (in progress)' : ''}</small>
        <b style={{ fontSize: 24 }}>{rs(x.got)}</b><small>{x.count} paid bills, profit {rs(x.profit)}</small></button>; })}</div>
    <section className="card"><h2>{title(kind, open.r)}</h2><p>{open.r[0]} 00:00 to {open.r[1]} 23:59</p><button onClick={pdf}>Download PDF</button></section></>;
}
