/* "New bill" popup opened by the + button */
import { METHODS, FREQ, MIN_PAYMENTS, MAX_PAYMENTS, CURRENCY } from '../config/settings.js';
import { $, closeOnBackdrop } from '../assets/js/utils/dom.js';
import { toISO, today, addDays } from '../assets/js/utils/dates.js';
import { clamp, uid, esc, fmtMoney, fmtDate } from '../assets/js/utils/format.js';
import { buildSchedule, flatInterest } from '../assets/js/utils/schedule.js';
import { attachMoneyInput, parseMoney, formatMoneyInput } from '../assets/js/utils/moneyInput.js';
import { state, save, allTags } from '../assets/js/state.js';
import { setTab } from '../assets/js/render.js';
import { uploadFieldHTML, makeUpload } from './uploadField.js';
import { toast } from './toast.js';

const CLOSE_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

let dialog;
let form;
let methodUpload;
let planKey = ''; // total|first due|count|frequency the installment rows were built from

export function mountBillForm() {
  document.body.insertAdjacentHTML('beforeend', `
    <dialog id="billDialog" class="modal" aria-labelledby="billDialogTitle">
      <form id="billForm" novalidate>
        <div class="modal-head">
          <h2 id="billDialogTitle">New bill</h2>
          <button type="button" class="icon-btn" data-close aria-label="Close">${CLOSE_ICON}</button>
        </div>

        <div class="field">
          <label for="billTitle">Title</label>
          <input id="billTitle" name="billTitle" type="text" maxlength="60" placeholder="Electricity, rent, laptop…" required autocomplete="off" aria-describedby="billTitleError">
          <p class="field-error" id="billTitleError" hidden>Enter a name for this bill.</p>
        </div>

        <div class="field-row">
          <div class="field">
            <label for="tag">Tag A <span class="optional">(optional)</span></label>
            <input id="tag" name="tag" type="text" maxlength="30" list="tagList" placeholder="Utilities…" autocomplete="off">
          </div>
          <div class="field">
            <label for="tag2">Tag B <span class="optional">(optional)</span></label>
            <input id="tag2" name="tag2" type="text" maxlength="30" list="tagList" placeholder="Credit card…" autocomplete="off">
          </div>
          <datalist id="tagList"></datalist>
        </div>

        <div class="field-row">
          <div class="field">
            <label for="amount">Amount (${CURRENCY})</label>
            <input id="amount" name="amount" type="text" inputmode="decimal" autocomplete="off" placeholder="1,500.00" required aria-describedby="amountError">
            <p class="field-error" id="amountError" hidden>Enter an amount above ${CURRENCY}0.</p>
          </div>
          <div class="field">
            <label for="due" id="dueLabel">Due date</label>
            <input id="due" name="due" type="date" required aria-describedby="dueError">
            <p class="field-error" id="dueError" hidden>Pick a due date.</p>
          </div>
        </div>

        <label class="check">
          <input type="checkbox" name="isInstallment" id="isInstallment">
          <span>Pay in installments</span>
        </label>

        <div id="instFields" hidden>
          <div class="field-row">
            <div class="field">
              <label for="count">Number of payments</label>
              <input id="count" name="count" type="number" min="${MIN_PAYMENTS}" max="${MAX_PAYMENTS}" value="6" inputmode="numeric">
            </div>
            <div class="field">
              <label for="freq">Every</label>
              <select id="freq" name="freq">
                <option value="monthly">Month</option>
                <option value="biweekly">2 weeks</option>
                <option value="weekly">Week</option>
              </select>
            </div>
          </div>
          <div class="field-row">
            <div class="field">
              <label for="rate">Monthly interest rate (%) <span class="optional">(optional)</span></label>
              <input id="rate" name="rate" type="text" inputmode="decimal" autocomplete="off" placeholder="4.45" aria-describedby="rateError">
              <p class="field-error" id="rateError" hidden>Enter a rate from 0 to 100.</p>
            </div>
            <div class="field">
              <span class="label">Total interest amount</span>
              <output class="interest-out" id="interestOut" for="rate amount count">—</output>
            </div>
          </div>
          <p class="hint" id="instPreview" hidden></p>
          <div class="inst-list" id="instList" hidden></div>
          <p class="field-error" id="instError" hidden>Every payment needs an amount above ${CURRENCY}0.</p>
        </div>

        <div class="field">
          <label for="method">Payment method</label>
          <select id="method" name="method">
            ${Object.entries(METHODS).map(([k, label]) => `<option value="${k}">${label}</option>`).join('')}
          </select>
        </div>

        <div class="field" id="methodLabelField" hidden>
          <label for="methodLabel">Payment method name</label>
          <input id="methodLabel" name="methodLabel" type="text" maxlength="30" placeholder="Coins.ph, Palawan, GoTyme…" autocomplete="off" aria-describedby="methodLabelError">
          <p class="field-error" id="methodLabelError" hidden>Enter the payment method's name.</p>
        </div>

        <div class="field">
          <span class="label">Payment method image <span class="optional">(optional)</span></span>
          ${uploadFieldHTML({ id: 'methodDrop', emptyText: 'Upload a QR code, card, or account screenshot', alt: 'Uploaded payment method preview' })}
        </div>

        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary">Add bill</button>
        </div>
      </form>
    </dialog>`);

  dialog = $('#billDialog');
  form = $('#billForm');
  methodUpload = makeUpload($('#methodDrop'));
  attachMoneyInput(form.elements.amount);

  dialog.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => dialog.close()));
  closeOnBackdrop(dialog);
  form.addEventListener('input', e => {
    if (e.target.id) setError(e.target, false);
    if (e.target.classList.contains('inst-amt')) { e.target.classList.remove('is-invalid'); $('#instError').hidden = true; }
    updatePreview();
  });
  form.addEventListener('change', updatePreview);
  form.addEventListener('submit', onSubmit);
}

export function openBillForm() {
  form.reset();
  [form.elements.billTitle, form.elements.amount, form.elements.due, form.elements.methodLabel, form.elements.rate].forEach(x => setError(x, false));
  form.elements.due.value = toISO(addDays(today(), 7));
  methodUpload.set(null);
  // Suggest the tags already used
  $('#tagList').innerHTML = allTags().map(t => `<option value="${esc(t)}">`).join('');
  planKey = '';
  updatePreview();
  dialog.showModal();
  setTimeout(() => form.elements.billTitle.focus(), 50);
}

/** The monthly interest rate typed (0 when empty; NaN when not a number from 0 to 100). */
function rateValue() {
  const text = form.elements.rate.value.trim();
  const rate = text === '' ? 0 : Number(text);
  return rate >= 0 && rate <= 100 ? rate : NaN;
}

/** The installment rows' amounts (NaN where a box is empty or invalid). */
const rowAmounts = () => [...form.querySelectorAll('.inst-amt')].map(i => Math.round(parseMoney(i.value) * 100) / 100);

/** Keeps the installment rows and the summary line in sync with the form. */
function updatePreview() {
  const f = form.elements;
  const preview = $('#instPreview');
  const list = $('#instList');
  const inst = f.isInstallment.checked;
  $('#instFields').hidden = !inst;
  $('#methodLabelField').hidden = f.method.value !== 'other';
  $('#dueLabel').textContent = inst ? 'First due date' : 'Due date';
  const total = parseMoney(f.amount.value);
  if (!inst || !f.due.value || !(total > 0)) {
    preview.hidden = list.hidden = true;
    list.innerHTML = '';
    $('#interestOut').textContent = '—';
    planKey = '';
    return;
  }
  const count = clamp(parseInt(f.count.value, 10) || MIN_PAYMENTS, MIN_PAYMENTS, MAX_PAYMENTS);
  const rate = rateValue() || 0;
  const interest = flatInterest(total, rate, count, f.freq.value);
  const key = [total, f.due.value, count, f.freq.value, rate].join('|');
  if (key !== planKey) {
    // Rebuild the editable rows (only when the plan itself changes, so edits survive other typing)
    planKey = key;
    list.innerHTML = buildSchedule(total + interest, f.due.value, count, f.freq.value).map((p, i) => `
      <label class="inst-row" data-due="${p.due}">
        <span class="inst-n">${i + 1}/${count}</span>
        <span class="inst-date">${fmtDate(p.due, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
        <input class="inst-amt" type="text" inputmode="decimal" autocomplete="off" value="${formatMoneyInput(p.amount.toFixed(2))}" aria-label="Payment ${i + 1} amount">
      </label>`).join('');
    list.querySelectorAll('.inst-amt').forEach(attachMoneyInput);
  }
  list.hidden = false;
  const amounts = rowAmounts();
  const sum = amounts.reduce((s, a) => s + (a > 0 ? a : 0), 0);
  const edited = Math.round(sum * 100) !== Math.round((total + interest) * 100);
  // With a rate, the interest is what the payments add up to above the amount borrowed (so edited rows match the lender's exact figure)
  const paidInterest = Math.max(0, sum - total);
  $('#interestOut').textContent = rate ? fmtMoney(paidInterest) : '—';
  const lastDue = list.lastElementChild.dataset.due;
  preview.hidden = false;
  preview.textContent = `${count} payments, ${FREQ[f.freq.value]}, total ${fmtMoney(sum)}${rate ? ` (${fmtMoney(total)} + ${fmtMoney(paidInterest)} interest)` : ''}${edited ? ' (edited)' : ''}. Last payment on ${fmtDate(lastDue, { month: 'short', day: 'numeric', year: 'numeric' })}. You can change any payment below.`;
}

/** Show or hide a field's red outline and its message underneath (read out by screen readers). */
function setError(input, on) {
  const msg = $(`#${input.id}Error`);
  if (!msg) return;
  input.classList.toggle('is-invalid', on);
  input.setAttribute('aria-invalid', String(on));
  msg.hidden = !on;
}

function onSubmit(e) {
  e.preventDefault();
  const f = form.elements;
  const title = f.billTitle.value.trim();
  const total = Math.round(parseMoney(f.amount.value) * 100) / 100;
  const other = f.method.value === 'other';
  const methodLabel = f.methodLabel.value.trim();
  const inst = f.isInstallment.checked;
  const rate = inst ? rateValue() : 0;
  const checks = [[f.billTitle, !title], [f.amount, !(total > 0)], [f.due, !f.due.value], [f.methodLabel, other && !methodLabel], [f.rate, Number.isNaN(rate)]];
  checks.forEach(([input, bad]) => setError(input, bad));
  const firstBad = checks.find(([, bad]) => bad);
  if (firstBad) {
    firstBad[0].focus();
    return;
  }

  let installments;
  if (inst) {
    // Use the (possibly edited) amount of each row
    const rows = [...form.querySelectorAll('.inst-row')];
    const amounts = rowAmounts();
    const bad = rows.filter((r, i) => !(amounts[i] > 0));
    bad.forEach(r => r.querySelector('.inst-amt').classList.add('is-invalid'));
    $('#instError').hidden = !bad.length;
    if (bad.length) {
      bad[0].querySelector('.inst-amt').focus();
      return;
    }
    installments = rows.map((r, i) => ({ due: r.dataset.due, amount: amounts[i], paid: false, paidAt: null, receipt: null }));
  } else {
    installments = buildSchedule(total, f.due.value, 1, 'monthly');
  }

  const bill = {
    id: uid(), title,
    total: Math.round(installments.reduce((s, i) => s + i.amount, 0) * 100) / 100,
    freq: inst ? f.freq.value : 'monthly',
    method: f.method.value,
    methodImg: methodUpload.value,
    createdAt: Date.now(),
    installments,
  };
  const tag = f.tag.value.trim();
  const tag2 = f.tag2.value.trim();
  if (tag) bill.tag = tag;
  if (tag2 && tag2 !== tag) bill.tag2 = tag2;
  if (other) bill.methodLabel = methodLabel;
  if (rate > 0) Object.assign(bill, { rate, interest: Math.max(0, Math.round((bill.total - total) * 100) / 100) });

  state.bills.push(bill);
  if (!save()) { state.bills.pop(); return; }
  dialog.close();
  setTab('all'); // also redraws
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $(`#billGrid [data-card="${bill.id}"]`)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
  toast(`“${title}” added`);
}
