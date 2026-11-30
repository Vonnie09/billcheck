/* "All Bills" tab: every bill (that matches the filter), unpaid first */
import { $ } from '../assets/js/utils/dom.js';
import { shownBills, isFiltering } from '../assets/js/state.js';
import { renderBillGrid } from '../components/billGrid.js';

/** Returns the tab's count; draws the panel only when `draw` (its tab is open). */
export function renderAllBills(draw = true) {
  const bills = shownBills();
  if (draw) renderBillGrid($('#billGrid'), bills, isFiltering() ? 'No bills match this filter.' : 'No bills yet. Tap + to add one.');
  return bills.length;
}
