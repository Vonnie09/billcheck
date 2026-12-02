/* Filter bar under the tabs: show only one Tag A, Tag B and/or payment method
   (All Bills, Next Bill, Ongoing Bills, Done Bills; hidden on Trash). */
import { METHODS } from '../config/settings.js';
import { $ } from '../assets/js/utils/dom.js';
import { esc } from '../assets/js/utils/format.js';
import { state, isFiltering } from '../assets/js/state.js';

// Each select filters one bill field (the select's id is "filter-<field>")
const FIELDS = [['tag', 'Tag A', 'All'], ['tag2', 'Tag B', 'All'], ['method', 'Method', 'All methods']];

export function mountFilterBar(target, onChange) {
  target.innerHTML = FIELDS.map(([key, label]) =>
    `<label class="filter-field"><span>${label}</span><select id="filter-${key}"></select></label>`).join('') +
    '<button class="link-btn" type="button" id="filterClear" hidden>Clear filters</button>';
  target.addEventListener('change', e => {
    state.filter[e.target.id.slice('filter-'.length)] = e.target.value;
    onChange();
  });
  $('#filterClear').addEventListener('click', () => {
    FIELDS.forEach(([key]) => { state.filter[key] = ''; });
    onChange();
  });
}

const options = (list, all, selected) =>
  `<option value="">${all}</option>` + list.map(([v, label]) => `<option value="${esc(v)}"${v === selected ? ' selected' : ''}>${esc(label)}</option>`).join('');

/** The values of one field in use, A–Z, as [value, label] (payment methods in their usual order). */
const choices = key => key === 'method'
  ? Object.keys(METHODS).filter(m => state.bills.some(b => b.method === m)).map(m => [m, METHODS[m]])
  : [...new Set(state.bills.map(b => b[key]).filter(Boolean))].sort().map(t => [t, t]);

/** Refresh the choices from the current bills; hidden on Trash or when there are no bills. */
export function renderFilterBar(target, tab) {
  target.hidden = tab === 'trash' || !state.bills.length;
  for (const [key, , all] of FIELDS) {
    const list = choices(key);
    // A filter whose value no longer exists (e.g. its last bill was deleted) is dropped
    if (state.filter[key] && !list.some(([v]) => v === state.filter[key])) state.filter[key] = '';
    $(`#filter-${key}`).innerHTML = options(list, all, state.filter[key]);
  }
  $('#filterClear').hidden = !isFiltering();
  target.classList.toggle('is-active', isFiltering());
}
