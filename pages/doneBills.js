/* "Done Bills" tab: fully paid bills (that match the filter) */
import { $ } from '../assets/js/utils/dom.js';
import { shownBills, isDone, isFiltering } from '../assets/js/state.js';
import { renderBillGrid } from '../components/billGrid.js';

/** Returns the tab's count; draws the panel only when `draw` (its tab is open). */
export function renderDoneBills(draw = true) {
  const bills = shownBills().filter(isDone);
  if (draw) renderBillGrid($('#doneGrid'), bills, isFiltering() ? 'No finished bills match this filter.' : 'No finished bills yet. Bills move here once every payment is made.');
  return bills.length;
}
