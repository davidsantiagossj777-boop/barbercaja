/**
 * Capa de persistencia en localStorage para BarberCaja.
 * Maneja configuración, registros históricos y exportación/importación JSON.
 */

import { toLocalDateStr, toLocalTimeStr } from './format.js';

const STORAGE_KEY = 'barbercaja_data_v1';

export const DEFAULT_SETTINGS = {
  defaultPrice: 20000,
  defaultPercentage: 50
};

/**
 * Genera un ID único resistente a colisiones para registros offline.
 */
export function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `bc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function sanitizeSettings(raw) {
  const price = Math.round(Number(raw?.defaultPrice));
  const pct = Number(raw?.defaultPercentage);
  return {
    defaultPrice: Number.isFinite(price) && price > 0 ? price : DEFAULT_SETTINGS.defaultPrice,
    defaultPercentage:
      Number.isFinite(pct) && pct >= 0 && pct <= 100 ? Math.round(pct * 100) / 100 : DEFAULT_SETTINGS.defaultPercentage
  };
}

function sanitizeRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const type = raw.type;
  if (type !== 'cut' && type !== 'vale' && type !== 'personal') return null;

  const date = typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date)
    ? raw.date
    : toLocalDateStr();
  const time = typeof raw.time === 'string' && /^\d{2}:\d{2}$/.test(raw.time)
    ? raw.time
    : '12:00';
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId();
  const createdAt = typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : new Date().toISOString();

  if (type === 'cut') {
    const price = Math.round(Number(raw.price));
    const percentage = Number(raw.percentage);
    if (!Number.isFinite(price) || price <= 0) return null;
    const validPct = Number.isFinite(percentage) && percentage >= 0 && percentage <= 100
      ? Math.round(percentage * 100) / 100
      : DEFAULT_SETTINGS.defaultPercentage;
    return {
      id,
      type: 'cut',
      date,
      time,
      price,
      percentage: validPct,
      note: typeof raw.note === 'string' ? raw.note.trim().slice(0, 120) : '',
      createdAt
    };
  }

  // vale o personal
  const amount = Math.round(Number(raw.amount));
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return {
    id,
    type,
    date,
    time,
    amount,
    description: typeof raw.description === 'string' ? raw.description.trim().slice(0, 120) : '',
    createdAt
  };
}

/**
 * Carga el estado completo desde localStorage.
 */
export function loadState() {
  try {
    const rawText = localStorage.getItem(STORAGE_KEY);
    if (!rawText) {
      return {
        settings: { ...DEFAULT_SETTINGS },
        records: []
      };
    }
    const parsed = JSON.parse(rawText);
    const settings = sanitizeSettings(parsed?.settings);
    const records = Array.isArray(parsed?.records)
      ? parsed.records.map(sanitizeRecord).filter(Boolean)
      : [];
    return { settings, records };
  } catch {
    return {
      settings: { ...DEFAULT_SETTINGS },
      records: []
    };
  }
}

/**
 * Guarda el estado completo en localStorage.
 */
export function saveState(state) {
  const payload = {
    version: 1,
    settings: sanitizeSettings(state.settings),
    records: Array.isArray(state.records) ? state.records : []
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

/**
 * Crea un nuevo registro de corte congelando el precio y porcentaje de ese instante.
 */
export function createCutRecord({ price, percentage, note = '', date, time }) {
  const now = new Date();
  return sanitizeRecord({
    id: generateId(),
    type: 'cut',
    date: date || toLocalDateStr(now),
    time: time || toLocalTimeStr(now),
    price,
    percentage,
    note,
    createdAt: now.toISOString()
  });
}

/**
 * Crea un nuevo registro de vale de barbería o gasto personal.
 */
export function createExpenseRecord({ type, amount, description, date, time }) {
  const now = new Date();
  return sanitizeRecord({
    id: generateId(),
    type: type === 'personal' ? 'personal' : 'vale',
    date: date || toLocalDateStr(now),
    time: time || toLocalTimeStr(now),
    amount,
    description,
    createdAt: now.toISOString()
  });
}

/**
 * Construye el JSON de respaldo descargable.
 */
export function buildBackupPayload(state) {
  return {
    app: 'BarberCaja',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: sanitizeSettings(state.settings),
    records: state.records
  };
}

/**
 * Valida y normaliza un objeto JSON importado desde archivo de respaldo.
 */
export function parseBackupPayload(jsonText) {
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('El archivo no es un JSON válido.');
  }

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.records)) {
    throw new Error('El archivo no tiene el formato de respaldo de BarberCaja.');
  }

  const cleanRecords = parsed.records.map(sanitizeRecord).filter(Boolean);
  if (parsed.records.length > 0 && cleanRecords.length === 0) {
    throw new Error('No se encontraron registros válidos dentro del respaldo.');
  }

  const cleanSettings = parsed.settings ? sanitizeSettings(parsed.settings) : null;
  return {
    settings: cleanSettings,
    records: cleanRecords,
    skippedCount: parsed.records.length - cleanRecords.length
  };
}

/**
 * Limpia todos los datos de BarberCaja de localStorage.
 */
export function clearAllData() {
  localStorage.removeItem(STORAGE_KEY);
  return {
    settings: { ...DEFAULT_SETTINGS },
    records: []
  };
}
