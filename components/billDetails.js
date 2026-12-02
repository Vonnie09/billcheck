/* "Bill details" popup: everything about one bill and each of its payments.
   Opened by tapping a Next payment / Up next card or a bill card. */
import { FREQ } from '../config/settings.js';
import { $, closeOnBackdrop } from '../assets/js/utils/dom.js';
import { daysUntil, daysBetween, parseISO } from '../assets/js/utils/dates.js';
import { esc, fmtMoney, fmtLong, fmtPaid, statusText, pillClass, methodName } from '../assets/js/utils/format.js';
import { findBill, billTags } from '../assets/js/state.js';

let dialog;
let billId = null;

export function mountBillDetails() {
  document.body.insertAdjacentHTML('beforeend', `
    <dialog id="detailsDialog" class="modal" aria-labelledby="detailsTitle">
      <div class="modal-head">
        <h2 id="detailsTitle"></h2>
        <form method="dialog">
          <button class="icon-btn" aria-label="Close">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          </button>
        </form>
      </div>
      <div id="detailsBody"></div>
    </dialog>`);
  dialog = $('#detailsDialog');
  closeOnBackdrop(dialog);
}

/** One payment as a row: date, "Payment 2 of 6", paid date or due date, amount, status, Pay / Undo. */
function rowHTML(bill, ins, i, n) {
  const d = daysUntil(ins.due);
  const dt = parseISO(ins.due);
  const early = ins.paid && daysBetween(ins.paidAt, ins.due) > 0;
  return `
    <li class="row">
      <div class="row-date"><b>${dt.getDate()}</b><span>${dt.toLocaleDateString('en-US', { month: 'short' })}</span></div>
      <div style="min-width:0">
        <div class="row-title">${n > 1 ? `Payment ${i + 1} of ${n}` : 'Payment'}</div>
        <div class="row-sub">${ins.paid ? `Paid ${fmtPaid(ins)}${early ? ' · early' : ''}` : `Due ${fmtLong(ins.due)}`}</div>
      </div>
      <div class="row-right">
        <div class="row-amt">${fmtMoney(ins.amount)}</div>
        ${ins.paid ? '<span class="pill is-paid">Paid ✓</span>' : `<span class="pill ${pillClass(d)}">${statusText(d)}</span>`}
      </div>
      <button class="btn btn-secondary btn-sm" type="button" data-action="${ins.paid ? 'unpay' : 'pay'}" data-bill="${esc(bill.id)}" data-idx="${i}">${ins.paid ? 'Undo' : 'Pay'}</button>
    </li>`;
}

function renderDetails(bill) {
  const ins = bill.installments;
  const n = ins.length;
  const paidN = ins.filter(i => i.paid).length;
  const paid = ins.reduce((s, i) => s + (i.paid ? i.amount : 0), 0);
  const line = (dt, dd, cls = '') => `<div${cls ? ` class="${cls}"` : ''}><dt>${dt}</dt><dd>${dd}</dd></div>`;
  const thumb = bill.methodImg
    ? ` <button class="thumb" type="button" data-action="view-method" data-bill="${esc(bill.id)}" aria-label="View payment method image"><img src="${esc(bill.methodImg)}" alt="" width="28" height="28"></button>`
    : '';
  const tags = billTags(bill);

  $('#detailsTitle').textContent = bill.title;
  $('#detailsBody').innerHTML = `
    ${tags.length ? `<div class="details-tags">${tags.map(t => `<span class="tag-chip">${esc(t)}</span>`).join('')}</div>` : ''}
    <dl class="details">
      ${line('Total amount', fmtMoney(bill.total))}
      ${bill.rate ? line('Amount borrowed', fmtMoney(bill.total - bill.interest)) + line('Total interest', fmtMoney(bill.interest)) + line('Monthly interest rate', `${bill.rate}%`) : ''}
      ${line('Plan', n === 1 ? 'One-time payment' : `${n} payments, ${FREQ[bill.freq] || FREQ.monthly}`)}
      ${line('First due', fmtLong(ins[0].due))}
      ${n > 1 ? line('Last due', fmtLong(ins[n - 1].due)) : ''}
      ${line('Payment method', `${methodName(bill)}${thumb}`)}
      ${line('Paid', `${paidN} of ${n} · ${fmtMoney(paid)}`)}
      ${line('Left to pay', fmtMoney(bill.total - paid), 'total')}
    </dl>
    <h3 class="group-title">Payments</h3>
    <ol class="list card">${ins.map((x, i) => rowHTML(bill, x, i, n)).join('')}</ol>`;
}

export function openBillDetails(bill) {
  billId = bill.id;
  renderDetails(bill);
  if (!dialog.open) dialog.showModal();
}

/** Keep it current while open (e.g. after paying from inside it); close it if the bill is gone. */
export function refreshBillDetails() {
  if (!dialog?.open) return;
  const bill = findBill(billId);
  if (bill) renderDetails(bill);
  else dialog.close();
}
