/* One bill card, with a box for each installment */
import { FREQ } from '../config/settings.js';
import { billTags } from '../assets/js/state.js';
import { daysUntil, daysBetween } from '../assets/js/utils/dates.js';
import { esc, fmtMoney, fmtDate, fmtLong, fmtPaid, statusText, pillClass, methodName } from '../assets/js/utils/format.js';

const TRASH_ICON = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';

/** One installment box (or one wide box for a one-time bill). */
function installmentHTML(bill, ins, i, n, nextIdx) {
  const d = daysUntil(ins.due);
  const cls = ins.paid ? 'is-paid' : d < 0 ? 'is-overdue' : i === nextIdx ? 'is-next' : '';
  const action = ins.paid ? 'unpay' : 'pay';
  const early = ins.paid && daysBetween(ins.paidAt, ins.due) > 0; // paid before the due date
  const label = ins.paid
    ? `Payment ${i + 1} paid on ${fmtPaid(ins)}${early ? ' (early)' : ''}, due ${fmtDate(ins.due)}. Click to undo.`
    : `Payment ${i + 1} of ${n}, ${fmtMoney(ins.amount)}, due ${fmtLong(ins.due)}. Click to mark as paid.`;
  const attrs = `type="button" data-action="${action}" data-bill="${esc(bill.id)}" data-idx="${i}" title="${esc(label)}" aria-label="${esc(bill.title)}: ${esc(label)}"`;

  if (n === 1) {
    const right = ins.paid
      ? `<span class="pill is-paid">${early ? 'Paid early' : 'Paid'} ${fmtPaid(ins)} ✓</span>`
      : `<span class="pill ${pillClass(d)}">${statusText(d)}</span>`;
    return `<button class="part part--wide ${cls}" ${attrs}><span>Due ${fmtLong(ins.due)}</span>${right}</button>`;
  }
  // Paid boxes show the day it was paid (the full date and time are in the popup when tapped)
  return `<button class="part ${cls}" ${attrs}>
    <span class="part-n">${i + 1}/${n}${ins.paid ? ' ✓' : ''}</span>
    <span class="part-date">${fmtDate(ins.paid ? ins.paidAt : ins.due)}</span>
    ${early ? '<span class="part-early">early</span>' : ''}
  </button>`;
}

export function billCardHTML(b) {
  const n = b.installments.length;
  const paidN = b.installments.filter(i => i.paid).length;
  const done = paidN === n;
  const nextIdx = b.installments.findIndex(i => !i.paid);
  const left = b.installments.reduce((s, i) => s + (i.paid ? 0 : i.amount), 0);
  // Boxes per row: up to 6 on wide cards, fewer on narrow (phone) cards
  const cols = n <= 6 ? n : n <= 12 ? Math.ceil(n / 2) : 6;
  const colsNarrow = n <= 4 ? n : n <= 6 || n === 9 ? 3 : 4;
  // Equal split (a 1-cent difference from rounding still counts): "6 × ₱7,000.00 monthly"; edited amounts: "3 payments, monthly"
  const amounts = b.installments.map(i => i.amount);
  const equal = Math.max(...amounts) - Math.min(...amounts) <= 0.011;
  const freq = FREQ[b.freq] || FREQ.monthly;
  const plan = n === 1 ? 'One-time payment' : equal ? `${n} × ${fmtMoney(amounts[n - 1])} ${freq}` : `${n} payments, ${freq}`;
  const thumb = b.methodImg
    ? `<button class="thumb" type="button" data-action="view-method" data-bill="${esc(b.id)}" aria-label="View payment method image"><img src="${esc(b.methodImg)}" alt="" width="28" height="28" loading="lazy" decoding="async"></button>`
    : '';

  return `
    <article class="card bill${done ? ' is-done' : ''}" data-card="${esc(b.id)}">
      <div class="bill-head">
        <div>
          <h3 class="bill-title"><button class="card-open" type="button" data-action="details" data-bill="${esc(b.id)}" aria-label="${esc(b.title)}: view details">${esc(b.title)}</button></h3>
          <p class="bill-amount">${fmtMoney(b.total)}</p>
        </div>
        <button class="icon-btn" type="button" data-action="delete" data-bill="${esc(b.id)}" aria-label="Move ${esc(b.title)} to trash" title="Move to trash">${TRASH_ICON}</button>
      </div>
      <p class="bill-plan">${plan}</p>
      ${b.rate ? `<p class="bill-plan">Total interest ${fmtMoney(b.interest)} · ${b.rate}% a month</p>` : ''}
      <div class="bill-meta"><span>${methodName(b)}</span>${thumb}${billTags(b).length ? `<span class="tag-chips">${billTags(b).map(t => `<span class="tag-chip">${esc(t)}</span>`).join('')}</span>` : ''}</div>
      <div class="parts" style="--cols:${cols};--cols-narrow:${colsNarrow}">
        ${b.installments.map((ins, i) => installmentHTML(b, ins, i, n, nextIdx)).join('')}
      </div>
      ${n > 1 ? `
        <div class="progress"><span style="width:${(paidN / n) * 100}%"></span></div>
        <div class="bill-foot"><span>${paidN} of ${n} paid</span><span>${done ? 'Fully paid' : `${fmtMoney(left)} left`}</span></div>` : ''}
    </article>`;
}
