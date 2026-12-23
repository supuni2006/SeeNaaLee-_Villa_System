'use client';
import { useEffect, useState } from 'react';
const clean = s => s.toLowerCase().replace(/\b0+(?=\d)/g, '');
const text = el => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let s = '', n; while ((n = w.nextNode())) if (!n.parentElement.closest('select')) s += n.textContent + ' '; return clean(s.replace(/\s+/g, ' ')); };
export default function SearchBar() {
  const [q, setQ] = useState(''), [date, setDate] = useState('');
  useEffect(() => {
    const tests = [q.trim(), date].filter(Boolean).map(t => new RegExp(clean(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (/\d$/.test(t) ? '(?!\\d)' : '')));
    const run = () => document.querySelectorAll('main tbody tr, main article.bill, main .row').forEach(el => {
      if (el.matches('.row') && el.closest('article.bill, [data-nosearch]')) return;
      const s = tests.length ? text(el) : '';
      el.style.display = tests.every(r => r.test(s)) ? '' : 'none';
    });
    run();
    const watch = new MutationObserver(run);
    watch.observe(document.querySelector('main'), { childList: true, subtree: true, characterData: true });
    return () => watch.disconnect();
  }, [q, date]);
  return <div className="card noprint" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
    <input type="search" aria-label="Search" placeholder="Search table number, customer name..." value={q} onChange={e => setQ(e.target.value)} style={{ flex: '1 1 220px', width: 'auto' }}/>
    <input type="date" aria-label="Filter by date" value={date} onChange={e => setDate(e.target.value)} style={{ width: 'auto' }}/>
    <button onClick={() => { setQ(''); setDate(''); }}>Clear</button></div>;
}
