'use client';
import { useEffect, useState } from 'react';
import { downloadReport } from '../reportPdf';
import { api } from '../api';
import TableProfit from '../tableprofit';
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
    const got = sum(pays, 'total');
    const sections = [['Bills', pays.map(p => [when(p.created), p.name, rs(p.total)])]];
    return { r, got, count: pays.length, pays, summary: [['Total', got]], sections };
  }
  const days = [today, ...data.pays.map(x => dayOf(x.created))].filter(Boolean);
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
        <b style={{ fontSize: 24 }}>{rs(x.got)}</b><small>{x.count} paid bills</small></button>; })}</div>
    <section className="card"><h2>{title(kind, open.r)}</h2><p>{open.r[0]} 00:00 to {open.r[1]} 23:59</p><button onClick={pdf}>Download PDF</button>
      <div className="scroll"><table><thead><tr><th>Date and time</th><th>Table</th><th>Bill</th></tr></thead><tbody>{open.pays.map(p => <tr key={p.id}><td>{when(p.created)}</td><td>{p.name}</td><td>{rs(p.total)}</td></tr>)}</tbody></table></div>
      <p><b>Total: {rs(open.got)}</b></p></section>
    <TableProfit from={open.r[0]} to={open.r[1]}/></>;
}
