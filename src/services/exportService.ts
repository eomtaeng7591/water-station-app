import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { orderService } from './orderService';
import { reportService } from './reportService';
import { creditService } from './creditService';
import { supabase } from './supabase';

interface ExportOrder {
  receipt_no: string;
  customer_name: string;
  order_type: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  payment_type: string;
  delivery_status: string;
}

interface ExportSummary {
  date: string;
  order_count: number;
  walkin_total: number;
  delivery_total: number;
  cash_total: number;
  gcash_total: number;
  maya_total: number;
  credit_total: number;      // sold on credit this day — not received yet
  received_total: number;    // cash + GCash + Maya from this day's sales
  collected_total: number;   // old credit repaid this day
  grand_total: number;
}

interface CreditCollection { customer_name: string; amount: number; paid_at: string }
interface CreditOwed { customer_name: string; balance: number }

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function peso(n: number): string {
  return `&#8369;${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

async function fetchDailyReport(date: string): Promise<{
  summary: ExportSummary; orders: ExportOrder[]; collections: CreditCollection[]; owed: CreditOwed[];
}> {
  const [orders, collections, owed] = await Promise.all([
    orderService.getOrdersByDate(date),
    creditService.getPaymentsByDate(date),
    creditService.getOutstandingWithNames(),
  ]);

  const exportOrders: ExportOrder[] = orders.map(o => ({
    receipt_no: o.receipt_no ?? o.order_id,
    customer_name: o.customer?.customer_name ?? 'Walk-in',
    order_type: o.order_type,
    quantity: o.quantity,
    unit_price: o.unit_price,
    total_amount: o.total_amount,
    payment_type: o.payment_type,
    delivery_status: o.delivery_status,
  }));

  let walkinTotal = 0, deliveryTotal = 0, cashTotal = 0, gcashTotal = 0, mayaTotal = 0, creditTotal = 0;
  orders.forEach(o => {
    if (o.order_type === 'WALK-IN') walkinTotal += o.total_amount; else deliveryTotal += o.total_amount;
    if (o.payment_type === 'CASH') cashTotal += o.total_amount;
    else if (o.payment_type === 'GCASH') gcashTotal += o.total_amount;
    else if (o.payment_type === 'MAYA') mayaTotal += o.total_amount;
    else if (o.payment_type === 'CREDIT') creditTotal += o.total_amount;
  });
  const collectedTotal = collections.reduce((sum, c) => sum + c.amount, 0);

  return {
    summary: {
      date,
      order_count: orders.length,
      walkin_total: walkinTotal,
      delivery_total: deliveryTotal,
      cash_total: cashTotal,
      gcash_total: gcashTotal,
      maya_total: mayaTotal,
      credit_total: creditTotal,
      received_total: cashTotal + gcashTotal + mayaTotal,
      collected_total: collectedTotal,
      grand_total: walkinTotal + deliveryTotal,
    },
    orders: exportOrders,
    collections,
    owed,
  };
}

export async function exportDailyCSV(date: string): Promise<void> {
  const { summary, orders, collections, owed } = await fetchDailyReport(date);

  const lines = [
    'Receipt No,Customer,Type,Qty,Unit Price,Total,Payment,Status',
    ...orders.map(o =>
      [
        o.receipt_no,
        `"${o.customer_name}"`,
        o.order_type,
        o.quantity,
        Number(o.unit_price).toFixed(2),
        Number(o.total_amount).toFixed(2),
        o.payment_type === 'CREDIT' ? 'CREDIT (unpaid)' : o.payment_type,
        o.delivery_status,
      ].join(',')
    ),
    '',
    `Date,${summary.date}`,
    `Orders,${summary.order_count}`,
    `Walk-in Total,${summary.walkin_total.toFixed(2)}`,
    `Delivery Total,${summary.delivery_total.toFixed(2)}`,
    `Cash Total,${summary.cash_total.toFixed(2)}`,
    `GCash Total,${summary.gcash_total.toFixed(2)}`,
    `Maya Total,${summary.maya_total.toFixed(2)}`,
    `Credit (unpaid) Total,${summary.credit_total.toFixed(2)}`,
    `Grand Total (sales),${summary.grand_total.toFixed(2)}`,
    `Received from this day's sales,${summary.received_total.toFixed(2)}`,
    `Credit collected this day,${summary.collected_total.toFixed(2)}`,
    `Total money in,${(summary.received_total + summary.collected_total).toFixed(2)}`,
    '',
    'Credit Collected',
    'Customer,Amount',
    ...(collections.length ? collections.map(c => `"${c.customer_name}",${c.amount.toFixed(2)}`) : ['(none),0.00']),
    '',
    `"Outstanding Credit (as of ${new Date().toLocaleString('en-US')})"`,
    'Customer,Balance',
    ...(owed.length ? owed.map(c => `"${c.customer_name}",${c.balance.toFixed(2)}`) : ['(none),0.00']),
    `Total Outstanding,${owed.reduce((s, c) => s + c.balance, 0).toFixed(2)}`,
  ];

  const fileUri = `${FileSystem.documentDirectory}PurefectSales_${date}.csv`;
  await FileSystem.writeAsStringAsync(fileUri, lines.join('\n'), {
    encoding: FileSystem.EncodingType.UTF8,
  });
  await Sharing.shareAsync(fileUri, {
    mimeType: 'text/csv',
    dialogTitle: `Sales Report ${date}`,
    UTI: 'public.comma-separated-values-text',
  });
}

export async function exportDailyPDF(date: string): Promise<void> {
  const { summary, orders, collections, owed } = await fetchDailyReport(date);
  const owedTotal = owed.reduce((s, c) => s + c.balance, 0);
  const exportedAt = new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });

  const collectionsHtml = collections.length
    ? collections.map(c => `<tr><td>${esc(c.customer_name)}</td><td style="text-align:right">${peso(c.amount)}</td></tr>`).join('')
    : `<tr><td colspan="2" class="muted">No credit collected on this date</td></tr>`;
  const owedHtml = owed.length
    ? owed.map(c => `<tr><td>${esc(c.customer_name)}</td><td style="text-align:right;font-weight:600;color:#993556">${peso(c.balance)}</td></tr>`).join('')
    : `<tr><td colspan="2" class="muted">No outstanding credit</td></tr>`;

  const rowsHtml = orders.length
    ? orders
        .map(
          (o, i) => `
      <tr style="background:${o.payment_type === 'CREDIT' ? '#FBF1F5' : i % 2 === 0 ? '#fff' : '#f9fafb'}">
        <td>${o.receipt_no}</td>
        <td>${esc(o.customer_name)}</td>
        <td><span class="${o.order_type === 'DELIVERY' ? 'del' : 'wal'}">${o.order_type}</span></td>
        <td style="text-align:center">${o.quantity}</td>
        <td style="text-align:right">&#8369;${Number(o.unit_price).toFixed(2)}</td>
        <td style="text-align:right;font-weight:600">&#8369;${Number(o.total_amount).toFixed(2)}</td>
        <td>${o.payment_type === 'CREDIT' ? '<span class="cr">CREDIT · unpaid</span>' : o.payment_type}</td>
      </tr>`
        )
        .join('')
    : `<tr><td colspan="7" style="text-align:center;color:#999;padding:24px">No orders on this date</td></tr>`;

  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"/>
<style>
  *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  body{font-family:-apple-system,Arial,sans-serif;margin:0;padding:28px;color:#1a1a1a;font-size:13px}
  .cr{background:#993556;color:#fff;padding:2px 7px;border-radius:4px;font-size:10px;font-weight:700;white-space:nowrap}
  h2{font-size:14px;margin:22px 0 8px;color:#1a1a1a}
  .muted{color:#999;text-align:center;padding:12px}
  .money{width:100%;border-collapse:collapse;margin:0}
  .money td{border-bottom:1px solid #eee;padding:8px 10px;font-size:13px}
  .money td:last-child{text-align:right;font-weight:600}
  .money .minus td{color:#993556}
  .money .total td{border-top:2px solid #1D9E75;border-bottom:none;font-size:15px;font-weight:700;color:#1D9E75}
  .two{display:flex;gap:16px}
  .two > div{flex:1}
  .two table{margin-bottom:0}
  .two th{background:#f3f4f6;color:#444}
  .card.credit .val{color:#993556}
  tbody td:first-child{white-space:nowrap}
  .hdr{text-align:center;margin-bottom:24px}
  .hdr h1{color:#1D9E75;margin:0 0 4px;font-size:22px}
  .hdr p{color:#666;margin:0}
  table{width:100%;border-collapse:collapse;margin-bottom:24px}
  th{background:#1D9E75;color:#fff;padding:9px 10px;text-align:left;font-size:12px}
  td{padding:7px 10px;border-bottom:1px solid #eee;font-size:12px}
  .del{background:#EFF6FF;color:#1D4ED8;padding:2px 7px;border-radius:4px;font-size:11px}
  .wal{background:#F0FDF4;color:#15803D;padding:2px 7px;border-radius:4px;font-size:11px}
  .grid{display:flex;flex-wrap:wrap;gap:10px}
  .card{flex:1;min-width:130px;background:#f8f8f8;border-radius:8px;padding:12px 14px}
  .card .lbl{font-size:11px;color:#888;margin-bottom:3px}
  .card .val{font-size:16px;font-weight:700;color:#1D9E75}
  .grand{background:#1D9E75;color:#fff;border-radius:10px;padding:16px;text-align:center;margin-top:14px}
  .grand .lbl{font-size:11px;opacity:.85;margin-bottom:2px}
  .grand .val{font-size:28px;font-weight:700}
</style>
</head><body>
<div class="hdr">
  <h1>Purefect Water Station</h1>
  <p>Daily Sales Report &nbsp;&middot;&nbsp; ${summary.date}</p>
</div>
<table>
  <thead><tr><th>Receipt</th><th>Customer</th><th>Type</th><th>Qty</th><th>Price</th><th>Total</th><th>Payment</th></tr></thead>
  <tbody>${rowsHtml}</tbody>
</table>
<div class="grid">
  <div class="card"><div class="lbl">Orders</div><div class="val">${summary.order_count}</div></div>
  <div class="card"><div class="lbl">Walk-in</div><div class="val">${peso(summary.walkin_total)}</div></div>
  <div class="card"><div class="lbl">Delivery</div><div class="val">${peso(summary.delivery_total)}</div></div>
</div>
<div class="grid" style="margin-top:10px">
  <div class="card"><div class="lbl">Cash</div><div class="val">${peso(summary.cash_total)}</div></div>
  <div class="card"><div class="lbl">GCash</div><div class="val">${peso(summary.gcash_total)}</div></div>
  <div class="card"><div class="lbl">Maya</div><div class="val">${peso(summary.maya_total)}</div></div>
  <div class="card credit"><div class="lbl">Credit (unpaid)</div><div class="val">${peso(summary.credit_total)}</div></div>
</div>
<div class="grand">
  <div class="lbl">GRAND TOTAL (SALES)</div>
  <div class="val">${peso(summary.grand_total)}</div>
</div>

<h2>Money Received</h2>
<table class="money">
  <tr><td>Grand total (sales)</td><td>${peso(summary.grand_total)}</td></tr>
  <tr class="minus"><td>Less: sold on credit, not yet paid</td><td>&minus; ${peso(summary.credit_total)}</td></tr>
  <tr><td>Received from this day's sales (Cash + GCash + Maya)</td><td>${peso(summary.received_total)}</td></tr>
  <tr><td>Plus: old credit collected this day</td><td>+ ${peso(summary.collected_total)}</td></tr>
  <tr class="total"><td>Total money in</td><td>${peso(summary.received_total + summary.collected_total)}</td></tr>
</table>

<div class="two">
  <div>
    <h2>Credit Collected (${summary.date})</h2>
    <table><thead><tr><th>Customer</th><th style="text-align:right">Amount</th></tr></thead><tbody>${collectionsHtml}</tbody></table>
  </div>
  <div>
    <h2>Outstanding Credit</h2>
    <table><thead><tr><th>Customer</th><th style="text-align:right">Balance</th></tr></thead><tbody>${owedHtml}
      <tr><td style="font-weight:700">Total</td><td style="text-align:right;font-weight:700;color:#993556">${peso(owedTotal)}</td></tr>
    </tbody></table>
    <div style="font-size:10px;color:#999;margin-top:4px">As of ${exportedAt}</div>
  </div>
</div>
</body></html>`;

  const { uri } = await Print.printToFileAsync({ html, base64: false });
  const destUri = `${FileSystem.documentDirectory}PurefectSales_${date}.pdf`;
  await FileSystem.copyAsync({ from: uri, to: destUri });
  await Sharing.shareAsync(destUri, {
    mimeType: 'application/pdf',
    dialogTitle: `Sales Report ${date}`,
    UTI: 'com.adobe.pdf',
  });
}

interface MonthlyPayDay { cash: number; gcash: number; maya: number; credit: number; collected: number }

/** Per-day payment-method totals and credit collections for one month (local dates). */
async function fetchMonthlyPayments(year: number, month: number) {
  const startIso = new Date(year, month - 1, 1).toISOString();
  const endIso = new Date(year, month, 1).toISOString();
  const [ordersRes, collectRes, owed] = await Promise.all([
    supabase.from('orders').select('total_amount, ordered_at, payments(method)').gte('ordered_at', startIso).lt('ordered_at', endIso),
    supabase.from('credit_payments').select('amount, paid_at').gte('paid_at', startIso).lt('paid_at', endIso),
    creditService.getOutstandingWithNames(),
  ]);
  if (ordersRes.error) throw new Error(ordersRes.error.message);
  if (collectRes.error) throw new Error(collectRes.error.message);

  const byDate = new Map<string, MonthlyPayDay>();
  const day = (iso: string) => {
    const d = new Date(iso);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    let e = byDate.get(key);
    if (!e) { e = { cash: 0, gcash: 0, maya: 0, credit: 0, collected: 0 }; byDate.set(key, e); }
    return e;
  };
  (ordersRes.data ?? []).forEach((r: any) => {
    const amt = Number(r.total_amount ?? 0);
    const method = Array.isArray(r.payments) ? r.payments[0]?.method : r.payments?.method;
    const e = day(r.ordered_at);
    if (method === 'cash') e.cash += amt;
    else if (method === 'gcash') e.gcash += amt;
    else if (method === 'maya') e.maya += amt;
    else if (method === 'credit') e.credit += amt;
  });
  (collectRes.data ?? []).forEach((r: any) => { day(r.paid_at).collected += Number(r.amount ?? 0); });

  const totals = { cash: 0, gcash: 0, maya: 0, credit: 0, collected: 0 };
  byDate.forEach(e => {
    totals.cash += e.cash; totals.gcash += e.gcash; totals.maya += e.maya;
    totals.credit += e.credit; totals.collected += e.collected;
  });
  return { byDate, totals, owed };
}

export async function exportMonthlyCSV(year: number, month: number): Promise<void> {
  const [data, pay] = await Promise.all([reportService.getMonthlyStats(year, month), fetchMonthlyPayments(year, month)]);
  const monthLabel = `${year}-${String(month).padStart(2, '0')}`;
  const t = pay.totals;
  const received = t.cash + t.gcash + t.maya;

  const lines = [
    'Date,Walk-in,Delivery,Total Sales,Credit (unpaid),Credit Collected,Money In',
    ...data.days.map(d => {
      const p = pay.byDate.get(d.date);
      const credit = p?.credit ?? 0, collected = p?.collected ?? 0;
      return [
        d.date,
        Number(d.walkin_sales).toFixed(2),
        Number(d.delivery_sales).toFixed(2),
        Number(d.daily_total).toFixed(2),
        credit.toFixed(2),
        collected.toFixed(2),
        (Number(d.daily_total) - credit + collected).toFixed(2),
      ].join(',');
    }),
    '',
    `Month,${monthLabel}`,
    `Walk-in Total,${Number(data.walkin_total).toFixed(2)}`,
    `Delivery Total,${Number(data.delivery_total).toFixed(2)}`,
    `Cash Total,${t.cash.toFixed(2)}`,
    `GCash Total,${t.gcash.toFixed(2)}`,
    `Maya Total,${t.maya.toFixed(2)}`,
    `Credit (unpaid) Total,${t.credit.toFixed(2)}`,
    `Grand Total (sales),${Number(data.grand_total_sales).toFixed(2)}`,
    `Received from this month's sales,${received.toFixed(2)}`,
    `Credit collected this month,${t.collected.toFixed(2)}`,
    `Total money in,${(received + t.collected).toFixed(2)}`,
    '',
    `"Outstanding Credit (as of ${new Date().toLocaleString('en-US')})"`,
    'Customer,Balance',
    ...(pay.owed.length ? pay.owed.map(c => `"${c.customer_name}",${c.balance.toFixed(2)}`) : ['(none),0.00']),
    `Total Outstanding,${pay.owed.reduce((s, c) => s + c.balance, 0).toFixed(2)}`,
  ];

  const fileUri = `${FileSystem.documentDirectory}PurefectMonthly_${monthLabel}.csv`;
  await FileSystem.writeAsStringAsync(fileUri, lines.join('\n'), {
    encoding: FileSystem.EncodingType.UTF8,
  });
  await Sharing.shareAsync(fileUri, {
    mimeType: 'text/csv',
    dialogTitle: `Monthly Report ${monthLabel}`,
    UTI: 'public.comma-separated-values-text',
  });
}

export async function exportMonthlyPDF(year: number, month: number): Promise<void> {
  const [data, pay] = await Promise.all([reportService.getMonthlyStats(year, month), fetchMonthlyPayments(year, month)]);
  const t = pay.totals;
  const received = t.cash + t.gcash + t.maya;
  const owedTotal = pay.owed.reduce((s, c) => s + c.balance, 0);
  const exportedAt = new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
  const owedHtml = pay.owed.length
    ? pay.owed.map(c => `<tr><td>${esc(c.customer_name)}</td><td style="text-align:right;font-weight:600;color:#993556">${peso(c.balance)}</td></tr>`).join('')
    : `<tr><td colspan="2" class="muted">No outstanding credit</td></tr>`;
  const monthName = new Date(year, month - 1, 1).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long',
  });
  const monthLabel = `${year}-${String(month).padStart(2, '0')}`;

  // Days with sales or with credit repayments both belong in the table.
  const activeDays = data.days.filter(d => Number(d.daily_total) > 0 || (pay.byDate.get(d.date)?.collected ?? 0) > 0);
  const rowsHtml = activeDays.length
    ? activeDays.map((d, i) => {
      const p = pay.byDate.get(d.date);
      const credit = p?.credit ?? 0, collected = p?.collected ?? 0;
      return `
      <tr style="background:${i % 2 === 0 ? '#fff' : '#f9fafb'}">
        <td>${new Date(d.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</td>
        <td style="text-align:right">${peso(Number(d.walkin_sales))}</td>
        <td style="text-align:right">${peso(Number(d.delivery_sales))}</td>
        <td style="text-align:right;font-weight:600">${peso(Number(d.daily_total))}</td>
        <td style="text-align:right;color:#993556">${credit > 0 ? '&minus; ' + peso(credit) : '&ndash;'}</td>
        <td style="text-align:right">${collected > 0 ? '+ ' + peso(collected) : '&ndash;'}</td>
        <td style="text-align:right;font-weight:600;color:#1D9E75">${peso(Number(d.daily_total) - credit + collected)}</td>
      </tr>`;
    }).join('')
    : `<tr><td colspan="7" style="text-align:center;color:#999;padding:24px">No sales this month</td></tr>`;

  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"/>
<style>
  *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  body{font-family:-apple-system,Arial,sans-serif;margin:0;padding:28px;color:#1a1a1a;font-size:13px}
  h2{font-size:14px;margin:22px 0 8px;color:#1a1a1a}
  .muted{color:#999;text-align:center;padding:12px}
  .money{width:100%;border-collapse:collapse;margin:0}
  .money td{border-bottom:1px solid #eee;padding:8px 10px;font-size:13px}
  .money td:last-child{text-align:right;font-weight:600}
  .money .minus td{color:#993556}
  .money .total td{border-top:2px solid #1D9E75;border-bottom:none;font-size:15px;font-weight:700;color:#1D9E75}
  .owed th{background:#f3f4f6;color:#444}
  .card.credit .val{color:#993556}
  tbody td:first-child{white-space:nowrap}
  .hdr{text-align:center;margin-bottom:24px}
  .hdr h1{color:#1D9E75;margin:0 0 4px;font-size:22px}
  .hdr p{color:#666;margin:0}
  table{width:100%;border-collapse:collapse;margin-bottom:24px}
  th{background:#1D9E75;color:#fff;padding:9px 10px;text-align:left;font-size:12px}
  td{padding:7px 10px;border-bottom:1px solid #eee;font-size:12px}
  .grid{display:flex;flex-wrap:wrap;gap:10px}
  .card{flex:1;min-width:120px;background:#f8f8f8;border-radius:8px;padding:12px 14px}
  .card .lbl{font-size:11px;color:#888;margin-bottom:3px}
  .card .val{font-size:16px;font-weight:700;color:#1D9E75}
  .grand{background:#1D9E75;color:#fff;border-radius:10px;padding:16px;text-align:center;margin-top:14px}
  .grand .lbl{font-size:11px;opacity:.85;margin-bottom:2px}
  .grand .val{font-size:28px;font-weight:700}
</style>
</head><body>
<div class="hdr">
  <h1>Purefect Water Station</h1>
  <p>Monthly Sales Report &nbsp;&middot;&nbsp; ${monthName}</p>
</div>
<table>
  <thead><tr>
    <th>Date</th>
    <th style="text-align:right">Walk-in</th>
    <th style="text-align:right">Delivery</th>
    <th style="text-align:right">Sales</th>
    <th style="text-align:right">Credit<br/>(unpaid)</th>
    <th style="text-align:right">Credit<br/>Collected</th>
    <th style="text-align:right">Money In</th>
  </tr></thead>
  <tbody>${rowsHtml}</tbody>
</table>
<div class="grid">
  <div class="card"><div class="lbl">Walk-in Total</div><div class="val">${peso(Number(data.walkin_total))}</div></div>
  <div class="card"><div class="lbl">Delivery Total</div><div class="val">${peso(Number(data.delivery_total))}</div></div>
</div>
<div class="grid" style="margin-top:10px">
  <div class="card"><div class="lbl">Cash</div><div class="val">${peso(t.cash)}</div></div>
  <div class="card"><div class="lbl">GCash</div><div class="val">${peso(t.gcash)}</div></div>
  <div class="card"><div class="lbl">Maya</div><div class="val">${peso(t.maya)}</div></div>
  <div class="card credit"><div class="lbl">Credit (unpaid)</div><div class="val">${peso(t.credit)}</div></div>
</div>
<div class="grand">
  <div class="lbl">MONTHLY TOTAL (SALES)</div>
  <div class="val">${peso(Number(data.grand_total_sales))}</div>
</div>

<h2>Money Received</h2>
<table class="money">
  <tr><td>Monthly total (sales)</td><td>${peso(Number(data.grand_total_sales))}</td></tr>
  <tr class="minus"><td>Less: sold on credit, not yet paid</td><td>&minus; ${peso(t.credit)}</td></tr>
  <tr><td>Received from this month's sales (Cash + GCash + Maya)</td><td>${peso(received)}</td></tr>
  <tr><td>Plus: credit collected this month</td><td>+ ${peso(t.collected)}</td></tr>
  <tr class="total"><td>Total money in</td><td>${peso(received + t.collected)}</td></tr>
</table>

<h2>Outstanding Credit</h2>
<table class="owed"><thead><tr><th>Customer</th><th style="text-align:right">Balance</th></tr></thead><tbody>${owedHtml}
  <tr><td style="font-weight:700">Total</td><td style="text-align:right;font-weight:700;color:#993556">${peso(owedTotal)}</td></tr>
</tbody></table>
<div style="font-size:10px;color:#999;margin-top:4px">As of ${exportedAt}</div>
</body></html>`;

  const { uri } = await Print.printToFileAsync({ html, base64: false });
  const destUri = `${FileSystem.documentDirectory}PurefectMonthly_${monthLabel}.pdf`;
  await FileSystem.copyAsync({ from: uri, to: destUri });
  await Sharing.shareAsync(destUri, {
    mimeType: 'application/pdf',
    dialogTitle: `Monthly Report ${monthLabel}`,
    UTI: 'com.adobe.pdf',
  });
}
