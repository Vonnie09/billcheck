/* Text, money and status formatting */
import { CURRENCY, LOCALE, METHODS } from '../../../config/settings.js';
import { parseISO, today } from './dates.js';

export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

/** Escape text before putting it into HTML. */
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export const fmtMoney = n => CURRENCY + Number(n).toLocaleString(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtDate = (iso, opts = { month: 'short', day: 'numeric' }) => parseISO(iso).toLocaleDateString('en-US', opts);
export const fmtLong = iso => {
  const sameYear = parseISO(iso).getFullYear() === today().getFullYear();
  return fmtDate(iso, { weekday: 'short', month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) });
};

/** How far away a number of days is: "5 days", then "3 months" past 60 days, then "2 years" past a year. */
const span = days => days <= 60 ? plural(days, 'day')
  : days < 365 ? plural(Math.round(days / 30.4), 'month')
  : plural(Math.round(days / 365), 'year');

/** "2 days late", "Due today", "In 5 days", "In 3 months", "1 year late" */
export const statusText = d => d < 0 ? `${span(-d)} late` : d === 0 ? 'Due today' : d === 1 ? 'Due tomorrow' : `In ${span(d)}`;
export const pillClass = d => d < 0 ? 'is-overdue' : d <= 3 ? 'is-soon' : '';
/** A bill's payment method as plain text: the typed name for "Others" (e.g. "Coins.ph"). */
export const methodText = b => (b.method === 'other' && b.methodLabel) || METHODS[b.method] || 'Other';
/** Same, made safe to put into HTML (the typed name comes from the user). */
export const methodName = b => esc(methodText(b));

/** "3:26 PM" from "15:26" */
export const fmtTime = hhmm => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};
/** "Paid Dec 1, 3:26 PM" (time only if it was recorded) */
export const fmtPaid = ins => `${fmtDate(ins.paidAt)}${ins.paidTime ? `, ${fmtTime(ins.paidTime)}` : ''}`;
