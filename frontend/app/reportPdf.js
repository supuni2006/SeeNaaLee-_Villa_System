import { jsPDF } from 'jspdf';
const money = n => 'Rs. ' + (+n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function makeReport(kind, title, report, logo) {
  const d = new jsPDF(), L = 21.4, R = 188.9;
  const size = d.getImageProperties(logo), k = 33.7 / Math.max(size.width, size.height);
  d.addImage(logo, 'PNG', 105 - size.width * k / 2, 11.4, size.width * k, size.height * k);
  d.setFont('helvetica', 'normal').setFontSize(23).text('SeeNaaLee Villa', 105, 57, { align: 'center' });
  d.setFontSize(12).text(kind[0].toUpperCase() + kind.slice(1) + ' report: ' + title, L, 74);
  d.text(new Date().toLocaleString('en-GB'), R, 74, { align: 'right' });
  d.setLineWidth(0.3).line(L, 79.5, R, 79.5);
  let y = 91;
  const row = (left, right, bold, fontSize = 14, gap = 10) => {
    d.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(fontSize);
    const parts = d.splitTextToSize(String(left), 120);
    if (y + parts.length * 6 > 282) { d.addPage(); y = 20; }
    d.text(parts, L, y); d.text(String(right), R, y, { align: 'right' });
    y += gap + (parts.length - 1) * 6;
  };
  report.summary.forEach(([label, value], i) => row(label, money(value), i === report.summary.length - 1));
  report.sections.forEach(([name, rows]) => {
    y += 6;
    if (y > 262) { d.addPage(); y = 20; }
    row(name + ' (' + rows.length + ')', '', true, 14, 9);
    if (!rows.length) row('None', '', false, 11, 8);
    rows.forEach(r => row(r.slice(0, -1).join(', '), r[r.length - 1], false, 11, 8));
  });
  return d;
}
export async function downloadReport(kind, title, report) {
  const logo = new Image(); logo.src = '/logo.png'; await logo.decode();
  makeReport(kind, title, report, logo).save('SeeNaaLee-' + kind + '-report-' + report.r[0] + '.pdf');
}
