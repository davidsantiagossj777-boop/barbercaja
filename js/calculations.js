/**
 * Cálculos contables puros para BarberCaja.
 * Regla clave: cada corte usa SU propio price y percentage guardados en el registro.
 */

import { formatCOP, formatDateShort, formatTime12h, WEEKDAYS_SHORT_ES, parseLocalDate } from './format.js';

/**
 * Calcula la ganancia del barbero para un corte usando su propio precio y porcentaje.
 */
export function getCutEarnings(cut) {
  const price = Math.round(Number(cut.price) || 0);
  const pct = Number(cut.percentage) || 0;
  return Math.round(price * (pct / 100));
}

/**
 * Calcula la parte correspondiente a la barbería para un corte.
 */
export function getCutShopShare(cut) {
  const price = Math.round(Number(cut.price) || 0);
  return price - getCutEarnings(cut);
}

/**
 * Resume una lista de registros (cortes, vales de barbería y gastos personales).
 */
export function summarizeRecords(records) {
  let cutsCount = 0;
  let grossTotal = 0;
  let myEarnings = 0;
  let shopShare = 0;
  let valesTotal = 0;
  let valesCount = 0;
  let personalTotal = 0;
  let personalCount = 0;

  for (const rec of records) {
    if (rec.type === 'cut') {
      cutsCount += 1;
      const price = Math.round(Number(rec.price) || 0);
      const earned = getCutEarnings(rec);
      grossTotal += price;
      myEarnings += earned;
      shopShare += price - earned;
    } else if (rec.type === 'vale') {
      valesCount += 1;
      valesTotal += Math.round(Number(rec.amount) || 0);
    } else if (rec.type === 'personal') {
      personalCount += 1;
      personalTotal += Math.round(Number(rec.amount) || 0);
    }
  }

  return {
    cutsCount,
    grossTotal,
    myEarnings,
    shopShare,
    valesTotal,
    valesCount,
    personalTotal,
    personalCount,
    netToCollect: myEarnings - valesTotal
  };
}

/**
 * Filtra registros por rango de fechas [from, to] inclusivo (YYYY-MM-DD).
 */
export function filterByDateRange(records, fromDate, toDate) {
  return records.filter((rec) => {
    if (fromDate && rec.date < fromDate) return false;
    if (toDate && rec.date > toDate) return false;
    return true;
  });
}

/**
 * Ordena registros cronológicamente (por fecha, hora y creación).
 * @param {'asc' | 'desc'} order
 */
export function sortRecords(records, order = 'desc') {
  const dir = order === 'asc' ? 1 : -1;
  return [...records].sort((a, b) => {
    const keyA = `${a.date}T${a.time || '00:00'}`;
    const keyB = `${b.date}T${b.time || '00:00'}`;
    if (keyA !== keyB) return keyA < keyB ? -1 * dir : 1 * dir;
    const ca = a.createdAt || '';
    const cb = b.createdAt || '';
    if (ca !== cb) return ca < cb ? -1 * dir : 1 * dir;
    return 0;
  });
}

/**
 * Agrupa estadísticas por día para un mes dado (year, monthIndex 0..11).
 */
export function buildMonthDayMap(records, year, monthIndex) {
  const prefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}-`;
  const map = new Map();

  for (const rec of records) {
    if (!rec.date || !rec.date.startsWith(prefix)) continue;
    let bucket = map.get(rec.date);
    if (!bucket) {
      bucket = {
        date: rec.date,
        records: [],
        cutsCount: 0,
        valesCount: 0,
        personalCount: 0,
        myEarnings: 0,
        valesTotal: 0
      };
      map.set(rec.date, bucket);
    }
    bucket.records.push(rec);
    if (rec.type === 'cut') {
      bucket.cutsCount += 1;
      bucket.myEarnings += getCutEarnings(rec);
    } else if (rec.type === 'vale') {
      bucket.valesCount += 1;
      bucket.valesTotal += Math.round(Number(rec.amount) || 0);
    } else if (rec.type === 'personal') {
      bucket.personalCount += 1;
    }
  }

  return map;
}

/**
 * Genera texto formateado para compartir el cuadre de caja por WhatsApp.
 */
export function buildWhatsAppSummary(records, fromDate, toDate) {
  const filtered = sortRecords(filterByDateRange(records, fromDate, toDate), 'asc');
  const totals = summarizeRecords(filtered);

  const lines = [
    `💈 *CUADRE DE CAJA - BARBERCAJA*`,
    `📅 Periodo: ${formatDateShort(fromDate)} al ${formatDateShort(toDate)}`,
    ``,
    `✂️ *Total cortes:* ${totals.cutsCount}`,
    `💵 *Generado bruto (100%):* ${formatCOP(totals.grossTotal)}`,
    `💚 *Mi ganancia:* ${formatCOP(totals.myEarnings)}`,
    `🏪 *Parte barbería:* ${formatCOP(totals.shopShare)}`,
    `🔻 *Vales barbería:* -${formatCOP(totals.valesTotal)}`,
    `✅ *NETO A PAGAR:* *${formatCOP(totals.netToCollect)}*`
  ];

  if (totals.personalTotal > 0) {
    lines.push(`📝 _Gastos personales (informativo): ${formatCOP(totals.personalTotal)}_`);
  }

  // Agrupación día por día
  const byDay = new Map();
  for (const rec of filtered) {
    if (!byDay.has(rec.date)) byDay.set(rec.date, []);
    byDay.get(rec.date).push(rec);
  }

  if (byDay.size > 0) {
    lines.push('', `📋 *DETALLE POR DÍA:*`);
    for (const [dateStr, dayRecords] of byDay.entries()) {
      const dayStats = summarizeRecords(dayRecords);
      const dt = parseLocalDate(dateStr);
      const dayIdx = dt.getDay() === 0 ? 6 : dt.getDay() - 1;
      const dayName = WEEKDAYS_SHORT_ES[dayIdx];
      const valesLabel = dayStats.valesTotal > 0 ? ` | Vales: -${formatCOP(dayStats.valesTotal)}` : '';
      lines.push(
        `• *${dayName} ${formatDateShort(dateStr)}:* ${dayStats.cutsCount} corte${dayStats.cutsCount === 1 ? '' : 's'} | Ganancia: ${formatCOP(dayStats.myEarnings)}${valesLabel} → Neto: *${formatCOP(dayStats.netToCollect)}*`
      );
      // Detalle breve de vales de ese día para total transparencia al cobrar
      for (const rec of dayRecords) {
        if (rec.type === 'vale') {
          lines.push(`   ↳ Vale (${formatTime12h(rec.time)}): ${rec.description} (-${formatCOP(rec.amount)})`);
        }
      }
    }
  } else {
    lines.push('', '_Sin movimientos registrados en este periodo._');
  }

  return lines.join('\n');
}
