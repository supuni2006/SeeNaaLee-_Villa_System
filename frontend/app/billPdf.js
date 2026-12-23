import { jsPDF } from 'jspdf';
const rs = n => 'Rs. ' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function makePdf(name, bill, logo) {
  const d = new jsPDF(), L = 21.4, R = 188.9;
  const size = d.getImageProperties(logo), k = 33.7 / Math.max(size.width, size.height);
  d.addImage(logo, 'PNG', 105 - size.width * k / 2, 11.4, size.width * k, size.height * k);
  d.setFont('helvetica', 'normal').setFontSize(23).text('SeeNaaLee Villa', 105, 57, { align: 'center' });
  const row = (a, b, y) => { d.text(a, L, y); d.text(b, R, y, { align: 'right' }); };
  d.setFontSize(14); row('Invoice for ' + name, new Date(bill.created || Date.now()).toLocaleString('en-GB'), 74);
  d.setLineWidth(0.3).line(L, 79.5, R, 79.5);
  let y = 93.7;
  [['Room charges', bill.room], ['Hall charges', bill.hall], ['Food and beverage', bill.fnb], ['Service charge (10%)', bill.service], ['Taxes', bill.tax]]
    .filter(l => l[1]).forEach(([a, v]) => { row(a, rs(v), y); y += 12.75; });
  d.setFont('helvetica', 'bold'); row('Total', rs(bill.total), y);
  d.text('Thank you for staying with us!', 105, y + 32.8, { align: 'center' });
  return d;
}
export async function downloadBill(name, bill) {
  const img = new Image(); img.src = '/logo.png'; await img.decode();
  makePdf(name, bill, img).save(`SeeNaaLee-bill-${name.replace(/[^a-z0-9]+/gi, '-')}.pdf`);
}
