import { jsPDF } from 'jspdf';
const money = n => 'Rs. ' + (+n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export async function makeInvoice(c) {
  const logo = new Image(); logo.src = '/logo.png'; await logo.decode();
  const d = new jsPDF(), L = 21.4, R = 188.9;
  const size = d.getImageProperties(logo), k = 33.7 / Math.max(size.width, size.height);
  d.addImage(logo, 'PNG', 105 - size.width * k / 2, 11.4, size.width * k, size.height * k);
  d.setFont('helvetica', 'normal').setFontSize(23).text('SeeNaaLee Villa', 105, 57, { align: 'center' });
  const row = (a, b, y) => { d.text(a, L, y); d.text(b, R, y, { align: 'right' }); };
  d.setFontSize(14); row('Invoice for ' + c.place, new Date(c.time || Date.now()).toLocaleString('en-GB'), 74);
  d.setLineWidth(0.3).line(L, 79.5, R, 79.5);
  let y = 93.7;
  (c.items || []).forEach(i => {
    if (y > 250) { d.addPage(); y = 25; }
    row(`${i.qty} x ${i.sub ? i.sub + ' - ' : ''}${i.name}`, money(i.qty * i.price), y); y += 8;
  });
  if (y > 220) { d.addPage(); y = 25; } else y += 6;
  [['Food and beverage', c.fnb], ['Service charge (10%)', c.service], ['Taxes', c.tax]]
    .filter(l => l[1]).forEach(([a, v]) => { row(a, money(v), y); y += 12.75; });
  d.setFont('helvetica', 'bold'); row('Total', money(c.total), y);
  d.text('Thank you for staying with us!', 105, y + 32.8, { align: 'center' });
  return d;
}
