'use client';
import { useEffect, useState } from 'react';
export default function Profile({ user }) {
  const key = 'photo:' + (user.id || user.role);
  const [photo, setPhoto] = useState('');
  useEffect(() => { setPhoto(localStorage.getItem(key) || ''); }, [key]);
  async function change(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const img = await createImageBitmap(file), side = Math.min(img.width, img.height);
      const c = document.createElement('canvas');
      c.width = c.height = 96;
      c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 96, 96);
      const data = c.toDataURL('image/jpeg', 0.85);
      localStorage.setItem(key, data);
      setPhoto(data);
    } catch { alert('Could not use that file. Try a JPG or PNG photo.'); }
  }
  return <div className="me">
    <label className="pic" title="Change photo">{photo ? <img src={photo} alt="Your photo" /> : user.name[0]}<input type="file" accept="image/*" onChange={change} /></label>
    <div><b>{user.name}</b><span className="tag">{user.role === 'admin' ? 'Admin' : 'Staff'}</span><span className="tag live">Online</span></div></div>;
}
