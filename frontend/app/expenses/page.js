'use client';
import { useEffect, useState } from 'react';
import { api } from '../api';
const TYPES = ['wages', 'electricity', 'water', 'gas', 'internet and phone', 'repairs', 'rent', 'transport', 'other'];
const today = () => new Date().toLocaleDateString('en-CA');
const rs = n => 'Rs. ' + (+n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
const total = list => list.reduce((a, x) => a + (+x.amount || 0), 0);
export default function Expenses() {
  const blank = { date: today(), type: 'wages', note: '', amount: '' };
  const [list, setList] = useState([]), [f, setF] = useState(blank), [month, setMonth] = useState(today().slice(0, 7)), [msg, setMsg] = useState('');
  const load = () => api('/expenses').then(setList).catch(e => setMsg(e.message));
  useEffect(() => { load(); }, []);
  async function run(path, body, done) { try { await api(path, body); setMsg(done); setF(blank); load(); } catch (e) { setMsg(e.message); } }
  const rows = list.filter(x => x.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date));
  const input = (key, label, type, required = true) => <label>{label}<input type={type} min={type === 'number' ? 1 : undefined} step="any" required={required} value={f[key]} onChange={e => setF({ ...f, [key]: e.target.value })}/></label>;
  return <><h1>Expenses</h1><p role="status">{msg}</p>
    <section className="card"><h2>{f.id ? 'Edit expense' : 'Add expense'}</h2><form onSubmit={e => { e.preventDefault(); run('/expenses', { ...f, amount: +f.amount }, 'Expense saved'); }}>
      {input('date', 'Date', 'date')}<label>Type<select value={f.type} onChange={e => setF({ ...f, type: e.target.value })}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></label>
      {input('note', 'Details', 'text', false)}{input('amount', 'Amount', 'number')}<button>{f.id ? 'Save changes' : 'Add expense'}</button>{f.id && <button type="button" onClick={() => setF(blank)}>Cancel</button>}</form></section>
    <section className="card"><label>Month<input type="month" value={month} onChange={e => e.target.value && setMonth(e.target.value)}/></label>
      <h2>Total: {rs(total(rows))}</h2><p>{TYPES.map(t => [t, total(rows.filter(x => x.type === t))]).filter(x => x[1]).map(([t, v]) => `${t}: ${rs(v)}`).join(' | ')}</p>
      <div className="scroll"><table><thead><tr>{['Date', 'Type', 'Details', 'Amount', ''].map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>
        {rows.map(x => <tr key={x.id}><td>{x.date}</td><td>{x.type}</td><td>{x.note || '-'}</td><td>{rs(x.amount)}</td>
          <td><button onClick={() => setF(x)}>Edit</button><button onClick={() => confirm('Delete this expense?') && run(`/delete/expenses/${x.id}`, {}, 'Expense deleted')}>Delete</button></td></tr>)}</tbody></table></div></section></>;
}
