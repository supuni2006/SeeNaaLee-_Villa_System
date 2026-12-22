'use client';
import { useState } from 'react';

export default function Toasts({ note, inv, close }) {
  const [hidden, setHidden] = useState([]);
  const low = inv.filter(x => +x.qty <= +x.reorder_at && !hidden.includes(`${x.id}:${x.qty}`));
  if (!note && !low.length) return null;
  return <div className="card" aria-live="polite" style={{ background: '#fff4e0', borderColor: '#e08a00', padding: '2px 12px', marginBottom: 10, fontSize: 14 }}>
    {note && <p className="row" style={{ margin: '4px 0', paddingBottom: 0, border: 0, alignItems: 'center' }}>🔔 Available stock: {note}<button style={{ padding: '0 8px', margin: 0 }} aria-label="Close" onClick={close}>✕</button></p>}
    {low.map(x => <p className="row" style={{ margin: '4px 0', paddingBottom: 0, border: 0, alignItems: 'center' }} key={x.id}>⚠️ {+x.qty <= 0 ? `${x.name} is out of stock` : `Low stock: ${x.name}, only ${x.qty} left`}
      <button style={{ padding: '0 8px', margin: 0 }} aria-label="Close" onClick={() => setHidden([...hidden, `${x.id}:${x.qty}`])}>✕</button></p>)}
  </div>;
}
