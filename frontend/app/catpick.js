'use client';
import { useEffect, useState } from 'react';
import { api } from './api';
export default function CatPick({ value, onChange }) {
  const [cats, setCats] = useState([]);
  useEffect(() => { api('/categories').then(setCats); }, []);
  return <><label>Menu category<select value={value.cat || ''} onChange={e => onChange({ ...value, cat: e.target.value, sub: '' })}><option value="">Automatic</option>{cats.filter(c => !c.parent).map(c => <option key={c.id}>{c.name}</option>)}</select></label>
    <label>Subcategory (shown on bill)<select value={value.sub || ''} onChange={e => onChange({ ...value, sub: e.target.value })}><option value="">None</option>{cats.filter(c => c.parent && c.parent === value.cat).map(c => <option key={c.id}>{c.name}</option>)}</select></label></>;
}
