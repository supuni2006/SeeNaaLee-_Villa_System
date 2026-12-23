'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '../api';
// field: name, or name:type, or name=option|option
const F = {
  rooms: ['rooms', 'number type rate:number status=clean|dirty|maintenance'],
  reservations: ['reservations', 'guest phone room check_in:date check_out:date source=front_desk|walk-in|online status=booked|in|out|cancelled'],
  events: ['events', 'client phone hall=Main_hall|Garden date:date guests:number amount:number resources notes'],
  inventory: ['inventory', 'name unit qty:number reorder_at:number price:number'],
  purchases: ['purchases', 'item supplier qty:number cost:number'],
  menu: ['menu', 'name category=food|bar price:number stock'],
  tables: ['tables', 'name seats:number'],
  reports: ['payments', '']
};
function Table({ name }) {
  const [kind, spec] = F[name]; const [rows, setRows] = useState([]); const [edit, setEdit] = useState({}); const [err, setErr] = useState('');
  const load = () => api('/' + kind).then(setRows).catch(e => setErr(e.message));
  useEffect(() => { load(); }, [name]);
  const staff = sessionStorage.getItem('role') === 'staff';
  let fields = spec ? spec.split(' ').map(s => { const [n, opts] = s.split('='); const [key, type] = n.split(':'); return { key, type, opts: opts?.split('|').map(o => o.replace('_', ' ')) }; }) : [];
  if (staff && kind === 'reservations') fields = fields.filter(f => f.key !== 'status');
  async function send(x) { try { await api('/' + kind, x); setEdit({}); setErr(''); load(); } catch (e) { setErr(e.message); } }
  async function remove(id) { if (!confirm('Delete this record?')) return; try { await api(`/delete/${kind}/${id}`, {}); setEdit({}); setErr(''); load(); } catch (e) { setErr(e.message); } }
  const list = name === 'guest-services' ? rows.filter(r => r.place.startsWith('Room')) : rows;
  if (['rooms','tables'].includes(name)) list.sort((a, b) => String(a.number ?? a.name).localeCompare(String(b.number ?? b.name), undefined, { numeric: true }));
  const cols = fields.length ? fields.map(f => f.key) : name === 'reports' ? ['created','name','method','room','fnb','hall','service','tax','total'] : ['created','place','type','items','status'];
  if (name === 'purchases') cols.unshift('created');
  if (kind === 'reservations') cols.push('by');
  const sum = (m) => list.filter(p => !m || p.method === m).reduce((a, p) => a + p.total, 0).toLocaleString();
  return <section className="card"><h2>{name.replace('-', ' ')}</h2>
    {name === 'reports' && <p>Total: Rs. {sum()} | Cash: {sum('cash')} | Card: {sum('card')} | Bank: {sum('bank')} <button onClick={() => print()}>Print</button></p>}
    {fields.length > 0 && <form onSubmit={e => { e.preventDefault(); send(edit); }}>
      {fields.map(f => <label key={f.key}>{f.key.replace('_', ' ')}{f.opts
        ? <select value={edit[f.key] || f.opts[0]} onChange={e => setEdit({ ...edit, [f.key]: e.target.value })}>{f.opts.map(o => <option key={o}>{o}</option>)}</select>
        : <input type={f.type || 'text'} required={!['stock','notes','resources'].includes(f.key)} value={edit[f.key] ?? ''} onChange={e => setEdit({ ...edit, [f.key]: e.target.value })}/>}</label>)}
      <button onClick={() => fields.forEach(f => { if (f.opts) edit[f.key] ||= f.opts[0]; })}>{edit.id ? 'Save changes' : 'Add'}</button></form>}
    <p className="err">{err}</p><div className="scroll"><table><thead><tr><th>No.</th>{cols.map(c => <th key={c}>{c === 'by' ? 'Added by' : c === 'created' ? 'Date and time' : c.replace('_', ' ')}</th>)}<th/></tr></thead><tbody>
      {list.map((r, n) => <tr key={r.id} className={+r.qty <= +r.reorder_at ? 'low' : ''}><td>{n + 1}</td>{cols.map(c => <td key={c}>{c === 'by' ? r.by || (r.source === 'online' ? 'Guest (online)' : 'Unknown') : c === 'created' ? r.created?.replace('T', ' ') : c === 'items' ? r.items.map(i => `${i.qty}× ${i.name}`).join(', ') : r[c]}</td>)}
        <td>{!(staff && kind === 'reservations') && <>{fields.length > 0 && kind !== 'purchases' && <button onClick={() => setEdit(r)}>Edit</button>}
        {kind === 'reservations' && ['booked','in'].includes(r.status) && <button onClick={() => send({ id: r.id, status: r.status === 'booked' ? 'in' : 'out' })}>{r.status === 'booked' ? 'Check in' : 'Check out'}</button>}
        {kind === 'orders' && r.status !== 'served' && <button onClick={() => send({ id: r.id, status: r.status === 'new' ? 'preparing' : 'served' })}>{r.status === 'new' ? 'Start preparing' : 'Mark served'}</button>}<button onClick={() => remove(r.id)}>Delete</button></>}</td></tr>)}
    </tbody></table></div></section>;
}
export default function Page() {
  const { section } = useParams();
  const names = { inventory: ['inventory','purchases'], settings: ['menu','tables'] }[section] || [section];
  return names.map(n => F[n] ? <Table key={n} name={n}/> : <p key={n}>Page not found</p>);
}
