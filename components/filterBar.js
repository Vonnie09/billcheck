/* Filter bar under the tabs: show only one tag and/or payment method
   (All Bills, Next Bill, Ongoing Bills, Done Bills; hidden on Trash). */
import { METHODS } from '../config/settings.js';
import { $ } from '../assets/js/utils/dom.js';
import { esc } from '../assets/js/utils/format.js';
import { state, isFiltering } from '../assets/js/state.js';

export function mountFilterBar(target, onChange) {
  target.innerHTML = `
    <label class="filter-field"><span>Tag</span><select id="filterTag"></select></label>
    <label class="filter-field"><span>Method</span><select id="filterMethod"></select></label>
    <button class="link-btn" type="button" id="filterClear" hidden>Clear filters</button>`;
  target.addEventListener('change', e => {
    state.filter[e.target.id === 'filterTag' ? 'tag' : 'method'] = e.target.value;
    onChange();
  });
  $('#filterClear').addEventListener('click', () => {
    state.filter.tag = state.filter.method = '';
    onChange();
  });
}

const options = (list, all, selected) =>
  `<option value="">${all}</option>` + list.map(([v, label]) => `<option value="${esc(v)}"${v === selected ? ' selected' : ''}>${esc(label)}</option>`).join('');

/** Refresh the choices from the current bills; hidden on Trash or when there are no bills. */
export function renderFilterBar(target, tab) {
  const tags = [...new Set(state.bills.map(b => b.tag).filter(Boolean))].sort();
  const methods = Object.keys(METHODS).filter(m => state.bills.some(b => b.method === m));
  // A filter whose tag/method no longer exists (e.g. its last bill was deleted) is dropped
  if (state.filter.tag && !tags.includes(state.filter.tag)) state.filter.tag = '';
  if (state.filter.method && !methods.includes(state.filter.method)) state.filter.method = '';
  target.hidden = tab === 'trash' || !state.bills.length;
  $('#filterTag').innerHTML = options(tags.map(t => [t, t]), 'All tags', state.filter.tag);
  $('#filterMethod').innerHTML = options(methods.map(m => [m, METHODS[m]]), 'All methods', state.filter.method);
  $('#filterClear').hidden = !isFiltering();
  target.classList.toggle('is-active', isFiltering());
}
