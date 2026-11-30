/* Confirmation popup (pay, unpay, delete forever, empty trash, reset) */
import { $, closeOnBackdrop } from '../assets/js/utils/dom.js';
import { esc, fmtMoney, fmtLong, methodName } from '../assets/js/utils/format.js';
import { uploadFieldHTML, makeUpload } from './uploadField.js';

let dialog;
let receiptUpload;
let ctx = null;

export function mountConfirmDialog() {
  document.body.insertAdjacentHTML('beforeend', `
    <dialog id="confirmDialog" class="modal modal--sm" aria-labelledby="confirmTitle">
      <form method="dialog">
        <h2 id="confirmTitle"></h2>
        <div id="confirmBody"></div>
        <div class="field" id="confirmWhen" hidden>
          <label for="paidWhen">Paid on</label>
          <input id="paidWhen" type="datetime-local" required>
        </div>
        <div class="field" id="confirmUpload" hidden>
          <span class="label">Receipt <span class="optional">(optional)</span></span>
          ${uploadFieldHTML({ id: 'receiptDrop', emptyText: 'Attach proof of payment', alt: 'Receipt preview' })}
        </div>
        <div class="modal-actions">
          <button value="cancel" class="btn btn-secondary">Cancel</button>
          <button value="ok" class="btn btn-primary" id="confirmOk">OK</button>
        </div>
      </form>
    </dialog>`);

  dialog = $('#confirmDialog');
  receiptUpload = makeUpload($('#receiptDrop'));
  closeOnBackdrop(dialog);
  dialog.addEventListener('close', () => {
    if (dialog.open) return; // a late "closed" signal from a popup already replaced by a new one
    const current = ctx;
    ctx = null;
    if (current && dialog.returnValue === 'ok') current.onOk(receiptUpload.value, $('#paidWhen').value);
  });
}

/** The current local date and time as "YYYY-MM-DDTHH:MM" (what a datetime-local box uses). */
function nowLocal() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

/** Ask the user to confirm. onOk(receiptImage, paidWhen) runs only if they press the OK button.
    upload: show the receipt box and the "Paid on" date and time (set to now, can be changed). */
export function openConfirm({ title, body, ok, danger = false, upload = false, onOk = () => {} }) {
  ctx = { onOk };
  $('#confirmTitle').textContent = title;
  $('#confirmBody').innerHTML = body;
  $('#confirmUpload').hidden = !upload;
  const when = $('#paidWhen');
  $('#confirmWhen').hidden = !upload;
  when.disabled = !upload; // a hidden, empty "required" box must not block other popups
  when.value = when.max = nowLocal();
  receiptUpload.set(null);
  const okBtn = $('#confirmOk');
  okBtn.textContent = ok;
  okBtn.className = `btn ${danger ? 'btn-danger' : 'btn-primary'}`;
  dialog.returnValue = '';
  dialog.showModal();
  okBtn.focus();
}

/** The Bill / Payment / Due / Method / Amount summary shown in pay and unpay popups. */
export function paymentDetails(bill, idx, extra = '') {
  const ins = bill.installments[idx];
  const n = bill.installments.length;
  return `<dl class="details">
    <div><dt>Bill</dt><dd>${esc(bill.title)}</dd></div>
    ${n > 1 ? `<div><dt>Payment</dt><dd>${idx + 1} of ${n}</dd></div>` : ''}
    <div><dt>Due</dt><dd>${fmtLong(ins.due)}</dd></div>
    <div><dt>Method</dt><dd>${methodName(bill)}</dd></div>
    ${extra}
    <div class="total"><dt>Amount</dt><dd>${fmtMoney(ins.amount)}</dd></div>
  </dl>`;
}
