const rs = n => 'Rs. ' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const css = `.receipt{display:none}
@media print{
@page{size:A4;margin:12mm 25mm}
body{background:#fff}
body:has(.receipt) aside,body:has(.receipt) .toasts,main:has(>.receipt)>:not(.receipt){display:none!important}
.receipt{display:block;color:#000;font:15px Arial,Helvetica,sans-serif;text-align:center}
.receipt img{width:110px;height:110px;object-fit:contain}
.receipt h2{font:28px Arial,Helvetica,sans-serif;margin:10px 0 45px}
.receipt p{display:flex;justify-content:space-between;text-align:left;margin:0 0 28px}
.receipt .head{border-bottom:1px solid #000;padding-bottom:12px;margin-bottom:32px}
.receipt .total{font-weight:700}
.receipt .thanks{display:block;text-align:center;font-weight:700;margin-top:90px}
}`;
export default function Receipt({ name, bill }) {
  const lines = [['Room charges', bill.room], ['Hall charges', bill.hall], ['Food and beverage', bill.fnb], ['Service charge (10%)', bill.service], ['Taxes', bill.tax]].filter(l => l[1]);
  return <div className="receipt"><style>{css}</style><img src="/logo.png" alt="" /><h2>SeeNaaLee Villa</h2>
    <p className="head"><span>Invoice for {name}</span><span>{new Date().toLocaleString('en-GB')}</span></p>
    {lines.map(([l, v]) => <p key={l}><span>{l}</span><span>{rs(v)}</span></p>)}
    <p className="total"><span>Total</span><span>{rs(bill.total)}</span></p>
    <p className="thanks">Thank you for staying with us!</p></div>;
}
