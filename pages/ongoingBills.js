/* "Ongoing Bills" tab: bills that still have payments left (and match the filter) */
import { $ } from '../assets/js/utils/dom.js';
import { shownBills, isDone, isFiltering } from '../assets/js/state.js';
import { renderBillGrid } from '../components/billGrid.js';

/** Returns the tab's count; draws the panel only when `draw` (its tab is open). */
export function renderOngoingBills(draw = true) {
  const bills = shownBills().filter(b => !isDone(b));
  if (draw) renderBillGrid($('#ongoingGrid'), bills, isFiltering() ? 'No ongoing bills match this filter.' : 'No ongoing bills. Everything is paid.');
  return bills.length;
}
