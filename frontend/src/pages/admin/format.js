/* Display helpers for the admin panel. Times are shown in IST, like the rest of the business. */

const DATE_TIME = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
const DATE = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const TIME = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "numeric",
  minute: "2-digit",
});

export const formatDateTime = (iso) => DATE_TIME.format(new Date(iso));
export const formatDate = (iso) => DATE.format(new Date(iso));
export const formatTime = (iso) => TIME.format(new Date(iso));

/** "5 min ago", "3 h ago", "2 days ago"; past a week, the date. */
export function timeAgo(iso, now = Date.now()) {
  const minutes = Math.round((now - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days <= 7) return days === 1 ? "yesterday" : `${days} days ago`;
  return formatDate(iso);
}

/** wa.me link for a phone number (digits only; a 10-digit number is taken as Indian). */
export function whatsAppHref(phone) {
  let digits = String(phone).replace(/\D/g, "");
  if (digits.length === 10) digits = `91${digits}`;
  return `https://wa.me/${digits}`;
}

export const telHref = (phone) => `tel:${String(phone).replace(/[^\d+]/g, "")}`;

export const ENQUIRY_STATUSES = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "closed", label: "Closed" },
];

export const SOURCE_LABELS = { services: "Services page", contact: "Contact page" };
