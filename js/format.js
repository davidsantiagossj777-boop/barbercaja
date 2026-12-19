/**
 * Utilidades de formato para moneda COP, fechas locales y horas.
 */

export const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

export const MONTHS_SHORT_ES = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun',
  'jul', 'ago', 'sep', 'oct', 'nov', 'dic'
];

export const WEEKDAYS_SHORT_ES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export const WEEKDAYS_FULL_ES = [
  'Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'
];

/**
 * Formatea un número en pesos colombianos (COP) sin decimales y con punto de miles.
 * Ej: 20000 -> "$20.000", -5000 -> "-$5.000"
 */
export function formatCOP(value) {
  const num = Math.round(Number(value) || 0);
  const sign = num < 0 ? '-' : '';
  const absStr = Math.abs(num)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}$${absStr}`;
}

/**
 * Convierte texto ingresado por el usuario a entero positivo COP.
 */
export function parseAmountInput(raw) {
  const digits = String(raw ?? '').replace(/[^\d]/g, '');
  if (!digits) return 0;
  return parseInt(digits, 10) || 0;
}

/**
 * Formatea dígitos mientras el usuario escribe en un campo numérico (ej: "20.000").
 */
export function formatNumberInput(value) {
  const num = parseAmountInput(value);
  if (!num) return '';
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Devuelve fecha local en formato YYYY-MM-DD.
 */
export function toLocalDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Devuelve hora local en formato HH:mm (24h).
 */
export function toLocalTimeStr(date = new Date()) {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Convierte "YYYY-MM-DD" a objeto Date local a mediodía para evitar saltos DST.
 */
export function parseLocalDate(dateStr) {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

/**
 * Convierte "HH:mm" a formato legible 12 horas (ej: "2:35 p. m.").
 */
export function formatTime12h(timeStr) {
  if (!timeStr || !timeStr.includes(':')) return '';
  const [hRaw, mRaw] = timeStr.split(':').map(Number);
  const h = Number.isFinite(hRaw) ? hRaw : 0;
  const m = String(Number.isFinite(mRaw) ? mRaw : 0).padStart(2, '0');
  const period = h >= 12 ? 'p. m.' : 'a. m.';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${period}`;
}

/**
 * Formato largo legible: "Sábado, 19 de dic" o con año si se indica.
 */
export function formatDateLong(dateStr, includeYear = false) {
  const dt = parseLocalDate(dateStr);
  const weekday = WEEKDAYS_FULL_ES[dt.getDay()];
  const day = dt.getDate();
  const month = MONTHS_SHORT_ES[dt.getMonth()];
  return includeYear
    ? `${weekday}, ${day} ${month} ${dt.getFullYear()}`
    : `${weekday}, ${day} ${month}`;
}

/**
 * Formato compacto: "19 dic 2026".
 */
export function formatDateShort(dateStr) {
  const dt = parseLocalDate(dateStr);
  return `${dt.getDate()} ${MONTHS_SHORT_ES[dt.getMonth()]} ${dt.getFullYear()}`;
}

/**
 * Devuelve rango { from, to } para la semana actual (Lunes a Domingo).
 */
export function getCurrentWeekRange(refDate = new Date()) {
  const dt = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate(), 12);
  const dayOfWeek = dt.getDay(); // 0=Dom..6=Sáb
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(dt);
  monday.setDate(dt.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return {
    from: toLocalDateStr(monday),
    to: toLocalDateStr(sunday)
  };
}

/**
 * Devuelve rango { from, to } para la quincena actual (1-15 o 16-fin de mes).
 */
export function getCurrentFortnightRange(refDate = new Date()) {
  const y = refDate.getFullYear();
  const m = refDate.getMonth();
  const d = refDate.getDate();
  if (d <= 15) {
    return {
      from: toLocalDateStr(new Date(y, m, 1, 12)),
      to: toLocalDateStr(new Date(y, m, 15, 12))
    };
  }
  const lastDay = new Date(y, m + 1, 0, 12).getDate();
  return {
    from: toLocalDateStr(new Date(y, m, 16, 12)),
    to: toLocalDateStr(new Date(y, m, lastDay, 12))
  };
}

/**
 * Devuelve rango { from, to } para el mes actual.
 */
export function getCurrentMonthRange(refDate = new Date()) {
  const y = refDate.getFullYear();
  const m = refDate.getMonth();
  const lastDay = new Date(y, m + 1, 0, 12).getDate();
  return {
    from: toLocalDateStr(new Date(y, m, 1, 12)),
    to: toLocalDateStr(new Date(y, m, lastDay, 12))
  };
}

/**
 * Escapa caracteres HTML para evitar inyecciones al renderizar notas/descripciones.
 */
export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
