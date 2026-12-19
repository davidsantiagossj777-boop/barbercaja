import {
  MONTHS_ES,
  escapeHtml,
  formatCOP,
  formatDateLong,
  formatNumberInput,
  formatTime12h,
  getCurrentFortnightRange,
  getCurrentMonthRange,
  getCurrentWeekRange,
  parseAmountInput,
  toLocalDateStr,
  toLocalTimeStr
} from './format.js';

import {
  buildMonthDayMap,
  buildWhatsAppSummary,
  filterByDateRange,
  getCutEarnings,
  sortRecords,
  summarizeRecords
} from './calculations.js';

import {
  buildBackupPayload,
  clearAllData,
  createCutRecord,
  createExpenseRecord,
  loadState,
  parseBackupPayload,
  saveState
} from './storage.js';

// ==================== ESTADO DE LA APLICACIÓN ====================
let appState = loadState();

const nowInit = new Date();
const todayInit = toLocalDateStr(nowInit);
const weekInit = getCurrentWeekRange(nowInit);

const uiState = {
  activeTab: 'inicio',
  calYear: nowInit.getFullYear(),
  calMonth: nowInit.getMonth(),
  selectedCalDate: todayInit,
  rangeFrom: weekInit.from,
  rangeTo: weekInit.to,
  activeRangePreset: 'week',
  deferredInstallPrompt: null
};

// ==================== ELEMENTOS DOM ====================
const el = {
  headerSubtitle: document.getElementById('header-subtitle'),
  headerRatePill: document.getElementById('header-rate-pill'),
  headerRateText: document.getElementById('header-rate-text'),
  btnInstallPwa: document.getElementById('btn-install-pwa'),

  navItems: document.querySelectorAll('.nav-item'),
  tabViews: document.querySelectorAll('.tab-view'),

  // Inicio
  btnOpenCut: document.getElementById('btn-open-cut'),
  btnExpressCut: document.getElementById('btn-express-cut'),
  expressCutPrice: document.getElementById('express-cut-price'),
  cutBtnSub: document.getElementById('cut-btn-sub'),
  btnOpenExpense: document.getElementById('btn-open-expense'),

  todayLabel: document.getElementById('today-label'),
  todayNet: document.getElementById('today-net'),
  todayCuts: document.getElementById('today-cuts'),
  todayEarnings: document.getElementById('today-earnings'),
  todayVales: document.getElementById('today-vales'),
  todayPersonalNote: document.getElementById('today-personal-note'),

  monthLabel: document.getElementById('month-label'),
  monthNet: document.getElementById('month-net'),
  monthCuts: document.getElementById('month-cuts'),
  monthEarnings: document.getElementById('month-earnings'),
  monthVales: document.getElementById('month-vales'),
  monthPersonalNote: document.getElementById('month-personal-note'),

  todayMovementsCount: document.getElementById('today-movements-count'),
  todayMovementsList: document.getElementById('today-movements-list'),

  // Calendario
  calPrev: document.getElementById('cal-prev'),
  calNext: document.getElementById('cal-next'),
  calTodayBtn: document.getElementById('cal-today-btn'),
  calMonthTitle: document.getElementById('cal-month-title'),
  calGrid: document.getElementById('cal-grid'),
  calSelectedDateLabel: document.getElementById('cal-selected-date-label'),
  btnCalAddCut: document.getElementById('btn-cal-add-cut'),
  btnCalAddExpense: document.getElementById('btn-cal-add-expense'),
  calDayCuts: document.getElementById('cal-day-cuts'),
  calDayEarnings: document.getElementById('cal-day-earnings'),
  calDayVales: document.getElementById('cal-day-vales'),
  calDayNet: document.getElementById('cal-day-net'),
  calDayPersonalNote: document.getElementById('cal-day-personal-note'),
  calDayList: document.getElementById('cal-day-list'),

  // Resumen
  rangePresetBtns: document.querySelectorAll('[data-range]'),
  rangeFrom: document.getElementById('range-from'),
  rangeTo: document.getElementById('range-to'),
  repNet: document.getElementById('rep-net'),
  repCuts: document.getElementById('rep-cuts'),
  repGross: document.getElementById('rep-gross'),
  repEarnings: document.getElementById('rep-earnings'),
  repShop: document.getElementById('rep-shop'),
  repVales: document.getElementById('rep-vales'),
  repPersonal: document.getElementById('rep-personal'),
  btnCopyWhatsapp: document.getElementById('btn-copy-whatsapp'),
  whatsappPreviewText: document.getElementById('whatsapp-preview-text'),

  // Ajustes
  settingsForm: document.getElementById('settings-form'),
  setPrice: document.getElementById('set-price'),
  setPercentage: document.getElementById('set-percentage'),
  settingsRatePreview: document.getElementById('settings-rate-preview'),
  btnExportJson: document.getElementById('btn-export-json'),
  inputImportJson: document.getElementById('input-import-json'),
  storageStatsText: document.getElementById('storage-stats-text'),
  btnClearAll: document.getElementById('btn-clear-all'),

  // Modales
  modalBackdrop: document.getElementById('modal-backdrop'),
  sheetCut: document.getElementById('sheet-cut'),
  sheetCutTitle: document.getElementById('sheet-cut-title'),
  cutForm: document.getElementById('cut-form'),
  cutEditId: document.getElementById('cut-edit-id'),
  cutBannerPrice: document.getElementById('cut-banner-price'),
  cutBannerPct: document.getElementById('cut-banner-pct'),
  cutBannerEarned: document.getElementById('cut-banner-earned'),
  extraChips: document.querySelectorAll('.extra-chip'),
  toggleCutOptions: document.getElementById('toggle-cut-options'),
  toggleCutChevron: document.getElementById('toggle-cut-chevron'),
  cutExtraFields: document.getElementById('cut-extra-fields'),
  cutPrice: document.getElementById('cut-price'),
  cutPct: document.getElementById('cut-pct'),
  cutNote: document.getElementById('cut-note'),
  cutDate: document.getElementById('cut-date'),
  cutTime: document.getElementById('cut-time'),
  cutSubmitBtn: document.getElementById('cut-submit-btn'),

  sheetExpense: document.getElementById('sheet-expense'),
  sheetExpenseTitle: document.getElementById('sheet-expense-title'),
  expenseForm: document.getElementById('expense-form'),
  expenseEditId: document.getElementById('expense-edit-id'),
  expenseAmount: document.getElementById('expense-amount'),
  expenseDesc: document.getElementById('expense-desc'),
  expenseDate: document.getElementById('expense-date'),
  expenseTime: document.getElementById('expense-time'),
  expenseSubmitBtn: document.getElementById('expense-submit-btn'),
  amountChips: document.querySelectorAll('.amount-chip'),
  descChips: document.querySelectorAll('.desc-chip'),

  sheetConfirm: document.getElementById('sheet-confirm'),
  confirmTitle: document.getElementById('confirm-title'),
  confirmBody: document.getElementById('confirm-body'),

  toastContainer: document.getElementById('toast-container')
};

// ==================== UTILIDADES UI ====================

function triggerHaptic() {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(20);
  }
}

function showToast(message, options = {}) {
  const { isError = false, undoCallback = null, duration = 3400 } = options;
  const toast = document.createElement('div');
  toast.className = `toast${isError ? ' error' : ''}`;

  const msgSpan = document.createElement('span');
  msgSpan.textContent = message;
  toast.appendChild(msgSpan);

  if (typeof undoCallback === 'function') {
    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'toast-undo-btn';
    undoBtn.textContent = 'Deshacer';
    undoBtn.addEventListener('click', () => {
      undoCallback();
      toast.remove();
    });
    toast.appendChild(undoBtn);
  }

  el.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, duration);
}

function closeAllSheets() {
  el.modalBackdrop.classList.add('hidden');
  el.sheetCut.classList.add('hidden');
  el.sheetExpense.classList.add('hidden');
  el.sheetConfirm.classList.add('hidden');
}

function openSheet(sheetEl) {
  closeAllSheets();
  el.modalBackdrop.classList.remove('hidden');
  sheetEl.classList.remove('hidden');
}

function switchTab(tabName) {
  uiState.activeTab = tabName;
  el.navItems.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  el.tabViews.forEach((view) => {
    view.classList.toggle('active', view.id === `tab-${tabName}`);
  });
  renderAll();
}

// ==================== RENDERIZADO ====================

function renderHeader() {
  const now = new Date();
  const todayStr = toLocalDateStr(now);
  const { defaultPrice, defaultPercentage } = appState.settings;
  const earnedDefault = Math.round(defaultPrice * (defaultPercentage / 100));

  el.headerSubtitle.textContent = formatDateLong(todayStr, false);
  el.headerRateText.textContent = `${formatCOP(defaultPrice)} · ${defaultPercentage}%`;
  el.expressCutPrice.textContent = formatCOP(defaultPrice);
  el.cutBtnSub.textContent = `Por defecto ${formatCOP(defaultPrice)} · Ganas ${formatCOP(earnedDefault)}`;
}

function buildMovementRowHtml(rec) {
  const timeLabel = formatTime12h(rec.time);

  if (rec.type === 'cut') {
    const earned = getCutEarnings(rec);
    const title = rec.note ? `Corte · ${escapeHtml(rec.note)}` : 'Corte de cabello';
    return `
      <div class="movement-item" data-id="${escapeHtml(rec.id)}">
        <div class="movement-left">
          <div class="movement-icon cut" aria-hidden="true">✂️</div>
          <div class="movement-info">
            <span class="movement-title">${title}</span>
            <span class="movement-meta">${timeLabel} · Cobrado ${formatCOP(rec.price)} (${rec.percentage}%)</span>
          </div>
        </div>
        <div class="movement-right">
          <div class="movement-amounts">
            <span class="movement-main-amt emerald-text">+${formatCOP(earned)}</span>
            <span class="movement-sub-amt">Mi ganancia</span>
          </div>
          <div class="item-actions">
            <button type="button" class="row-action-btn" data-action="edit" data-id="${escapeHtml(rec.id)}" aria-label="Editar">✏️</button>
            <button type="button" class="row-action-btn delete" data-action="delete" data-id="${escapeHtml(rec.id)}" aria-label="Eliminar">🗑️</button>
          </div>
        </div>
      </div>
    `;
  }

  const isVale = rec.type === 'vale';
  const icon = isVale ? '🧾' : '💸';
  const typeTag = isVale ? 'Vale barbería (se descuenta)' : 'Gasto personal (informativo)';
  const title = rec.description ? escapeHtml(rec.description) : (isVale ? 'Vale barbería' : 'Gasto personal');
  const amtClass = isVale ? 'red-text' : '';
  const amtPrefix = isVale ? '-' : '';

  return `
    <div class="movement-item" data-id="${escapeHtml(rec.id)}">
      <div class="movement-left">
        <div class="movement-icon ${isVale ? 'vale' : 'personal'}" aria-hidden="true">${icon}</div>
        <div class="movement-info">
          <span class="movement-title">${title}</span>
          <span class="movement-meta">${timeLabel} · ${typeTag}</span>
        </div>
      </div>
      <div class="movement-right">
        <div class="movement-amounts">
          <span class="movement-main-amt ${amtClass}">${amtPrefix}${formatCOP(rec.amount)}</span>
          <span class="movement-sub-amt">${isVale ? 'Descuento' : 'Personal'}</span>
        </div>
        <div class="item-actions">
          <button type="button" class="row-action-btn" data-action="edit" data-id="${escapeHtml(rec.id)}" aria-label="Editar">✏️</button>
          <button type="button" class="row-action-btn delete" data-action="delete" data-id="${escapeHtml(rec.id)}" aria-label="Eliminar">🗑️</button>
        </div>
      </div>
    </div>
  `;
}

function renderMovementsList(container, records, emptyMessage) {
  if (!records.length) {
    container.innerHTML = `<div class="empty-state">${escapeHtml(emptyMessage)}</div>`;
    return;
  }
  const sorted = sortRecords(records, 'desc');
  container.innerHTML = sorted.map(buildMovementRowHtml).join('');
}

function renderInicio() {
  const now = new Date();
  const todayStr = toLocalDateStr(now);
  const monthPrefix = todayStr.slice(0, 7);

  const todayRecords = appState.records.filter((r) => r.date === todayStr);
  const monthRecords = appState.records.filter((r) => r.date.startsWith(monthPrefix));

  const todaySummary = summarizeRecords(todayRecords);
  const monthSummary = summarizeRecords(monthRecords);

  el.todayLabel.textContent = formatDateLong(todayStr, false);
  el.todayCuts.textContent = String(todaySummary.cutsCount);
  el.todayEarnings.textContent = formatCOP(todaySummary.myEarnings);
  el.todayVales.textContent = formatCOP(todaySummary.valesTotal);
  el.todayNet.textContent = formatCOP(todaySummary.netToCollect);

  if (todaySummary.personalTotal > 0) {
    el.todayPersonalNote.textContent = `Gastos personales hoy (no descuentan): ${formatCOP(todaySummary.personalTotal)}`;
    el.todayPersonalNote.classList.remove('hidden');
  } else {
    el.todayPersonalNote.classList.add('hidden');
  }

  el.monthLabel.textContent = `${MONTHS_ES[now.getMonth()]} ${now.getFullYear()}`;
  el.monthCuts.textContent = String(monthSummary.cutsCount);
  el.monthEarnings.textContent = formatCOP(monthSummary.myEarnings);
  el.monthVales.textContent = formatCOP(monthSummary.valesTotal);
  el.monthNet.textContent = formatCOP(monthSummary.netToCollect);

  if (monthSummary.personalTotal > 0) {
    el.monthPersonalNote.textContent = `Gastos personales del mes (no descuentan): ${formatCOP(monthSummary.personalTotal)}`;
    el.monthPersonalNote.classList.remove('hidden');
  } else {
    el.monthPersonalNote.classList.add('hidden');
  }

  el.todayMovementsCount.textContent = String(todayRecords.length);
  renderMovementsList(
    el.todayMovementsList,
    todayRecords,
    'Aún no hay movimientos hoy. Toca "+ Registrar Corte" cuando termines tu primer cliente.'
  );
}

function renderCalendario() {
  const { calYear, calMonth, selectedCalDate } = uiState;
  const todayStr = toLocalDateStr();
  el.calMonthTitle.textContent = `${MONTHS_ES[calMonth]} ${calYear}`;

  const firstDay = new Date(calYear, calMonth, 1, 12);
  const daysInMonth = new Date(calYear, calMonth + 1, 0, 12).getDate();
  // Lunes = 0 .. Domingo = 6
  const startOffset = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;

  const monthMap = buildMonthDayMap(appState.records, calYear, calMonth);
  const cells = [];

  for (let i = 0; i < startOffset; i++) {
    cells.push('<div class="cal-cell empty" aria-hidden="true"></div>');
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const info = monthMap.get(dateStr);
    const isToday = dateStr === todayStr;
    const isSelected = dateStr === selectedCalDate;

    let indicators = '';
    if (info) {
      if (info.cutsCount > 0) {
        indicators += `<span class="cal-cut-badge" title="${info.cutsCount} cortes">${info.cutsCount}</span>`;
      }
      if (info.valesCount > 0) {
        indicators += `<span class="dot dot-vale" title="Vale barbería"></span>`;
      }
      if (info.personalCount > 0) {
        indicators += `<span class="dot dot-personal" title="Gasto personal"></span>`;
      }
    }

    const classes = ['cal-cell'];
    if (isToday) classes.push('today');
    if (isSelected) classes.push('selected');

    cells.push(`
      <button type="button" class="${classes.join(' ')}" data-cal-date="${dateStr}">
        <span class="cal-day-num">${day}</span>
        <span class="cal-indicators">${indicators}</span>
      </button>
    `);
  }

  el.calGrid.innerHTML = cells.join('');

  // Detalle del día seleccionado
  const dayRecords = appState.records.filter((r) => r.date === selectedCalDate);
  const daySummary = summarizeRecords(dayRecords);

  el.calSelectedDateLabel.textContent = formatDateLong(selectedCalDate, true);
  el.calDayCuts.textContent = String(daySummary.cutsCount);
  el.calDayEarnings.textContent = formatCOP(daySummary.myEarnings);
  el.calDayVales.textContent = formatCOP(daySummary.valesTotal);
  el.calDayNet.textContent = formatCOP(daySummary.netToCollect);

  if (daySummary.personalTotal > 0) {
    el.calDayPersonalNote.textContent = `Gastos personales de este día: ${formatCOP(daySummary.personalTotal)}`;
    el.calDayPersonalNote.classList.remove('hidden');
  } else {
    el.calDayPersonalNote.classList.add('hidden');
  }

  renderMovementsList(
    el.calDayList,
    dayRecords,
    'Sin registros en esta fecha. Usa "+ Corte" o "- Vale" arriba si olvidaste anotar algo.'
  );
}

function renderResumen() {
  el.rangeFrom.value = uiState.rangeFrom;
  el.rangeTo.value = uiState.rangeTo;

  el.rangePresetBtns.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.range === uiState.activeRangePreset);
  });

  const from = uiState.rangeFrom <= uiState.rangeTo ? uiState.rangeFrom : uiState.rangeTo;
  const to = uiState.rangeFrom <= uiState.rangeTo ? uiState.rangeTo : uiState.rangeFrom;

  const filtered = filterByDateRange(appState.records, from, to);
  const summary = summarizeRecords(filtered);

  el.repNet.textContent = formatCOP(summary.netToCollect);
  el.repCuts.textContent = String(summary.cutsCount);
  el.repGross.textContent = formatCOP(summary.grossTotal);
  el.repEarnings.textContent = formatCOP(summary.myEarnings);
  el.repShop.textContent = formatCOP(summary.shopShare);
  el.repVales.textContent = `-${formatCOP(summary.valesTotal)}`;
  el.repPersonal.textContent = formatCOP(summary.personalTotal);

  el.whatsappPreviewText.textContent = buildWhatsAppSummary(appState.records, from, to);
}

function updateSettingsPreview() {
  const price = parseAmountInput(el.setPrice.value);
  const pct = Math.max(0, Math.min(100, Number(el.setPercentage.value) || 0));
  const earned = Math.round(price * (pct / 100));
  el.settingsRatePreview.innerHTML =
    `Con ${formatCOP(price)} al ${pct}%, ganas <strong class="emerald-text">${formatCOP(earned)}</strong> por corte.`;
}

function renderAjustes() {
  el.setPrice.value = formatNumberInput(appState.settings.defaultPrice);
  el.setPercentage.value = String(appState.settings.defaultPercentage);
  updateSettingsPreview();

  const totalCuts = appState.records.filter((r) => r.type === 'cut').length;
  const totalExpenses = appState.records.length - totalCuts;
  el.storageStatsText.textContent =
    `Guardados localmente: ${totalCuts} corte${totalCuts === 1 ? '' : 's'} y ${totalExpenses} vale${totalExpenses === 1 ? '' : 's'}/gasto${totalExpenses === 1 ? '' : 's'}.`;
}

function renderAll() {
  renderHeader();
  if (uiState.activeTab === 'inicio') renderInicio();
  if (uiState.activeTab === 'calendario') renderCalendario();
  if (uiState.activeTab === 'resumen') renderResumen();
  if (uiState.activeTab === 'ajustes') renderAjustes();
}

// ==================== FLUJOS DE CORTES Y VALES ====================

function updateCutBanner() {
  const price = parseAmountInput(el.cutPrice.value);
  const pct = Math.max(0, Math.min(100, Number(el.cutPct.value) || 0));
  const earned = Math.round(price * (pct / 100));

  el.cutBannerPrice.textContent = formatCOP(price);
  el.cutBannerPct.textContent = String(pct);
  el.cutBannerEarned.textContent = formatCOP(earned);

  const isEditing = Boolean(el.cutEditId.value);
  el.cutSubmitBtn.textContent = isEditing
    ? `Guardar Cambios · ${formatCOP(price)}`
    : `Guardar Corte · ${formatCOP(price)}`;
}

function setCutOptionsExpanded(expanded) {
  el.cutExtraFields.classList.toggle('hidden', !expanded);
  el.toggleCutOptions.setAttribute('aria-expanded', String(expanded));
  el.toggleCutChevron.textContent = expanded ? '▴' : '▾';
}

function openCutSheet({ editRecord = null, presetDate = null } = {}) {
  const now = new Date();
  const basePrice = appState.settings.defaultPrice;
  const basePct = appState.settings.defaultPercentage;

  el.extraChips.forEach((chip) => chip.classList.remove('active'));

  if (editRecord) {
    el.sheetCutTitle.textContent = 'Editar Corte';
    el.cutEditId.value = editRecord.id;
    el.cutPrice.value = formatNumberInput(editRecord.price);
    el.cutPct.value = String(editRecord.percentage);
    el.cutNote.value = editRecord.note || '';
    el.cutDate.value = editRecord.date;
    el.cutTime.value = editRecord.time;
    setCutOptionsExpanded(true);
  } else {
    el.sheetCutTitle.textContent = 'Registrar Corte';
    el.cutEditId.value = '';
    el.cutPrice.value = formatNumberInput(basePrice);
    el.cutPct.value = String(basePct);
    el.cutNote.value = '';
    el.cutDate.value = presetDate || toLocalDateStr(now);
    el.cutTime.value = toLocalTimeStr(now);
    // Si viene de una fecha distinta a hoy en calendario, mostramos el bloque desplegado para que vea la fecha preseleccionada
    setCutOptionsExpanded(Boolean(presetDate && presetDate !== toLocalDateStr(now)));
    el.extraChips[0]?.classList.add('active');
  }

  updateCutBanner();
  openSheet(el.sheetCut);
}

function openExpenseSheet({ editRecord = null, presetDate = null } = {}) {
  const now = new Date();
  const typeRadios = el.expenseForm.querySelectorAll('input[name="expenseType"]');
  typeRadios.forEach((r) => {
    r.checked = false;
  });

  if (editRecord) {
    el.sheetExpenseTitle.textContent = 'Editar Movimiento';
    el.expenseEditId.value = editRecord.id;
    typeRadios.forEach((r) => {
      r.checked = r.value === editRecord.type;
    });
    el.expenseAmount.value = formatNumberInput(editRecord.amount);
    el.expenseDesc.value = editRecord.description || '';
    el.expenseDate.value = editRecord.date;
    el.expenseTime.value = editRecord.time;
    el.expenseSubmitBtn.textContent = 'Guardar Cambios';
  } else {
    el.sheetExpenseTitle.textContent = 'Registrar Vale / Gasto';
    el.expenseEditId.value = '';
    el.expenseAmount.value = '';
    el.expenseDesc.value = '';
    el.expenseDate.value = presetDate || toLocalDateStr(now);
    el.expenseTime.value = toLocalTimeStr(now);
    el.expenseSubmitBtn.textContent = 'Guardar Movimiento';
  }

  openSheet(el.sheetExpense);
}

function saveExpressCut() {
  const newCut = createCutRecord({
    price: appState.settings.defaultPrice,
    percentage: appState.settings.defaultPercentage,
    note: ''
  });
  appState.records.push(newCut);
  saveState(appState);
  triggerHaptic();
  renderAll();

  const earned = getCutEarnings(newCut);
  showToast(`Corte guardado · ${formatCOP(newCut.price)} (+${formatCOP(earned)})`, {
    undoCallback: () => {
      appState.records = appState.records.filter((r) => r.id !== newCut.id);
      saveState(appState);
      renderAll();
      showToast('Corte deshecho');
    }
  });
}

function promptDeleteRecord(id) {
  const rec = appState.records.find((r) => r.id === id);
  if (!rec) return;

  const label = rec.type === 'cut'
    ? `este corte de ${formatCOP(rec.price)}`
    : `${rec.type === 'vale' ? 'este vale' : 'este gasto personal'} de ${formatCOP(rec.amount)}`;

  el.confirmTitle.textContent = 'Eliminar registro';
  el.confirmBody.innerHTML = `
    <p>¿Seguro que deseas eliminar ${escapeHtml(label)}?</p>
    <div class="confirm-actions">
      <button type="button" class="secondary-action-btn" data-close-sheet>Cancelar</button>
      <button type="button" id="btn-confirm-delete" class="danger-action-btn">Eliminar</button>
    </div>
  `;

  el.confirmBody.querySelector('#btn-confirm-delete').addEventListener('click', () => {
    appState.records = appState.records.filter((r) => r.id !== id);
    saveState(appState);
    closeAllSheets();
    renderAll();
    showToast('Registro eliminado');
  });

  openSheet(el.sheetConfirm);
}

function startEditRecord(id) {
  const rec = appState.records.find((r) => r.id === id);
  if (!rec) return;
  if (rec.type === 'cut') {
    openCutSheet({ editRecord: rec });
  } else {
    openExpenseSheet({ editRecord: rec });
  }
}

// ==================== IMPORTACIÓN Y BORRADO DOBLE ====================

function openImportConfirmSheet(parsedBackup) {
  const total = parsedBackup.records.length;
  el.confirmTitle.textContent = 'Importar respaldo';
  el.confirmBody.innerHTML = `
    <p>Se encontraron <strong>${total}</strong> registro${total === 1 ? '' : 's'} válido${total === 1 ? '' : 's'} en el archivo.</p>
    <p>¿Cómo deseas restaurar este respaldo?</p>
    <div class="backup-actions">
      <button type="button" id="btn-import-replace" class="primary-action-btn emerald-btn">
        Reemplazar todo con el respaldo
      </button>
      <button type="button" id="btn-import-merge" class="secondary-action-btn">
        Combinar sin borrar los actuales
      </button>
      <button type="button" class="secondary-action-btn" data-close-sheet>Cancelar</button>
    </div>
  `;

  el.confirmBody.querySelector('#btn-import-replace').addEventListener('click', () => {
    appState.records = parsedBackup.records;
    if (parsedBackup.settings) {
      appState.settings = parsedBackup.settings;
    }
    saveState(appState);
    closeAllSheets();
    renderAll();
    showToast(`Respaldo restaurado (${total} registros)`);
  });

  el.confirmBody.querySelector('#btn-import-merge').addEventListener('click', () => {
    const existingIds = new Set(appState.records.map((r) => r.id));
    let added = 0;
    for (const rec of parsedBackup.records) {
      if (!existingIds.has(rec.id)) {
        appState.records.push(rec);
        added += 1;
      }
    }
    saveState(appState);
    closeAllSheets();
    renderAll();
    showToast(`Se agregaron ${added} registro${added === 1 ? '' : 's'} nuevo${added === 1 ? '' : 's'}`);
  });

  openSheet(el.sheetConfirm);
}

function openClearDataDoubleConfirm() {
  const count = appState.records.length;
  el.confirmTitle.textContent = 'Paso 1 de 2 · Advertencia';
  el.confirmBody.innerHTML = `
    <p>Estás a punto de borrar <strong>${count}</strong> registro${count === 1 ? '' : 's'} y reiniciar tu configuración por defecto.</p>
    <p>Te recomendamos exportar un respaldo JSON antes si no quieres perder tu historial.</p>
    <div class="confirm-actions">
      <button type="button" class="secondary-action-btn" data-close-sheet>Cancelar</button>
      <button type="button" id="btn-clear-step2" class="danger-action-btn">Continuar</button>
    </div>
  `;

  el.confirmBody.querySelector('#btn-clear-step2').addEventListener('click', () => {
    el.confirmTitle.textContent = 'Paso 2 de 2 · Confirmación final';
    el.confirmBody.innerHTML = `
      <p>Escribe <strong>BORRAR</strong> para confirmar que deseas eliminar todos los datos de BarberCaja:</p>
      <label class="field-group">
        <input type="text" id="clear-confirm-input" autocomplete="off" placeholder="Escribe BORRAR" />
      </label>
      <div class="confirm-actions">
        <button type="button" class="secondary-action-btn" data-close-sheet>Cancelar</button>
        <button type="button" id="btn-clear-final" class="danger-action-btn" disabled>Borrar todo</button>
      </div>
    `;

    const inputEl = el.confirmBody.querySelector('#clear-confirm-input');
    const finalBtn = el.confirmBody.querySelector('#btn-clear-final');

    inputEl.addEventListener('input', () => {
      const ok = inputEl.value.trim().toUpperCase() === 'BORRAR';
      finalBtn.disabled = !ok;
      finalBtn.style.opacity = ok ? '1' : '0.45';
    });
    finalBtn.style.opacity = '0.45';

    finalBtn.addEventListener('click', () => {
      appState = clearAllData();
      closeAllSheets();
      renderAll();
      showToast('Todos los datos fueron borrados');
    });

    inputEl.focus();
  });

  openSheet(el.sheetConfirm);
}

// ==================== EVENT LISTENERS ====================

function bindEvents() {
  // Navegación inferior
  el.navItems.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  el.headerRatePill.addEventListener('click', () => switchTab('ajustes'));

  // Cerrar modales
  el.modalBackdrop.addEventListener('click', closeAllSheets);
  document.addEventListener('click', (evt) => {
    if (evt.target.closest('[data-close-sheet]')) {
      closeAllSheets();
    }
    const actionBtn = evt.target.closest('[data-action]');
    if (actionBtn) {
      const { action, id } = actionBtn.dataset;
      if (action === 'delete') promptDeleteRecord(id);
      if (action === 'edit') startEditRecord(id);
    }
  });

  // Botones Inicio
  el.btnOpenCut.addEventListener('click', () => openCutSheet());
  el.btnExpressCut.addEventListener('click', saveExpressCut);
  el.btnOpenExpense.addEventListener('click', () => openExpenseSheet());

  // Modal Corte
  el.toggleCutOptions.addEventListener('click', () => {
    const isExpanded = el.toggleCutOptions.getAttribute('aria-expanded') === 'true';
    setCutOptionsExpanded(!isExpanded);
  });

  el.cutPrice.addEventListener('input', () => {
    el.cutPrice.value = formatNumberInput(el.cutPrice.value);
    updateCutBanner();
  });

  el.cutPct.addEventListener('input', updateCutBanner);

  el.extraChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      el.extraChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      const addAmount = Number(chip.dataset.extraAdd) || 0;
      const base = appState.settings.defaultPrice;
      el.cutPrice.value = formatNumberInput(base + addAmount);
      el.cutNote.value = chip.dataset.extraNote || '';
      updateCutBanner();
    });
  });

  el.cutForm.addEventListener('submit', (evt) => {
    evt.preventDefault();
    const price = parseAmountInput(el.cutPrice.value);
    const pct = Number(el.cutPct.value);
    if (!price || price <= 0) {
      showToast('Ingresa un valor válido mayor a $0', { isError: true });
      return;
    }
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
      showToast('El porcentaje debe estar entre 0 y 100', { isError: true });
      return;
    }

    const editId = el.cutEditId.value;
    const dateVal = el.cutDate.value || toLocalDateStr();
    const timeVal = el.cutTime.value || toLocalTimeStr();
    const noteVal = el.cutNote.value.trim();

    if (editId) {
      const idx = appState.records.findIndex((r) => r.id === editId);
      if (idx !== -1) {
        appState.records[idx] = {
          ...appState.records[idx],
          price,
          percentage: Math.round(pct * 100) / 100,
          note: noteVal,
          date: dateVal,
          time: timeVal
        };
      }
      saveState(appState);
      closeAllSheets();
      renderAll();
      showToast('Corte actualizado');
    } else {
      const created = createCutRecord({
        price,
        percentage: pct,
        note: noteVal,
        date: dateVal,
        time: timeVal
      });
      appState.records.push(created);
      saveState(appState);
      triggerHaptic();
      closeAllSheets();
      renderAll();
      showToast(`Corte guardado · ${formatCOP(created.price)} (+${formatCOP(getCutEarnings(created))})`);
    }
  });

  // Modal Vale / Gasto
  el.expenseAmount.addEventListener('input', () => {
    el.expenseAmount.value = formatNumberInput(el.expenseAmount.value);
  });

  el.amountChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      el.expenseAmount.value = formatNumberInput(chip.dataset.amt);
    });
  });

  el.descChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      el.expenseDesc.value = chip.dataset.desc;
    });
  });

  el.expenseForm.addEventListener('submit', (evt) => {
    evt.preventDefault();
    const selectedType = el.expenseForm.querySelector('input[name="expenseType"]:checked')?.value;
    if (!selectedType) {
      showToast('Selecciona si es vale de la barbería o gasto personal', { isError: true });
      return;
    }

    const amount = parseAmountInput(el.expenseAmount.value);
    if (!amount || amount <= 0) {
      showToast('Ingresa un monto válido mayor a $0', { isError: true });
      return;
    }

    const description = el.expenseDesc.value.trim();
    if (!description) {
      showToast('Escribe una descripción breve', { isError: true });
      return;
    }

    const dateVal = el.expenseDate.value || toLocalDateStr();
    const timeVal = el.expenseTime.value || toLocalTimeStr();
    const editId = el.expenseEditId.value;

    if (editId) {
      const idx = appState.records.findIndex((r) => r.id === editId);
      if (idx !== -1) {
        appState.records[idx] = {
          ...appState.records[idx],
          type: selectedType,
          amount,
          description,
          date: dateVal,
          time: timeVal
        };
      }
      saveState(appState);
      closeAllSheets();
      renderAll();
      showToast('Movimiento actualizado');
    } else {
      const created = createExpenseRecord({
        type: selectedType,
        amount,
        description,
        date: dateVal,
        time: timeVal
      });
      appState.records.push(created);
      saveState(appState);
      triggerHaptic();
      closeAllSheets();
      renderAll();
      const label = selectedType === 'vale' ? 'Vale barbería' : 'Gasto personal';
      showToast(`${label} guardado · ${formatCOP(created.amount)}`);
    }
  });

  // Calendario
  el.calPrev.addEventListener('click', () => {
    uiState.calMonth -= 1;
    if (uiState.calMonth < 0) {
      uiState.calMonth = 11;
      uiState.calYear -= 1;
    }
    renderCalendario();
  });

  el.calNext.addEventListener('click', () => {
    uiState.calMonth += 1;
    if (uiState.calMonth > 11) {
      uiState.calMonth = 0;
      uiState.calYear += 1;
    }
    renderCalendario();
  });

  el.calTodayBtn.addEventListener('click', () => {
    const now = new Date();
    uiState.calYear = now.getFullYear();
    uiState.calMonth = now.getMonth();
    uiState.selectedCalDate = toLocalDateStr(now);
    renderCalendario();
  });

  el.calGrid.addEventListener('click', (evt) => {
    const cell = evt.target.closest('[data-cal-date]');
    if (!cell) return;
    uiState.selectedCalDate = cell.dataset.calDate;
    renderCalendario();
  });

  el.btnCalAddCut.addEventListener('click', () => {
    openCutSheet({ presetDate: uiState.selectedCalDate });
  });

  el.btnCalAddExpense.addEventListener('click', () => {
    openExpenseSheet({ presetDate: uiState.selectedCalDate });
  });

  // Resumen / Cuadre de caja
  el.rangePresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.range;
      const now = new Date();
      let range;
      if (preset === 'today') {
        const d = toLocalDateStr(now);
        range = { from: d, to: d };
      } else if (preset === 'week') {
        range = getCurrentWeekRange(now);
      } else if (preset === 'fortnight') {
        range = getCurrentFortnightRange(now);
      } else {
        range = getCurrentMonthRange(now);
      }
      uiState.rangeFrom = range.from;
      uiState.rangeTo = range.to;
      uiState.activeRangePreset = preset;
      renderResumen();
    });
  });

  const handleCustomDateChange = () => {
    if (el.rangeFrom.value) uiState.rangeFrom = el.rangeFrom.value;
    if (el.rangeTo.value) uiState.rangeTo = el.rangeTo.value;
    uiState.activeRangePreset = '';
    renderResumen();
  };

  el.rangeFrom.addEventListener('change', handleCustomDateChange);
  el.rangeTo.addEventListener('change', handleCustomDateChange);

  el.btnCopyWhatsapp.addEventListener('click', async () => {
    const from = uiState.rangeFrom <= uiState.rangeTo ? uiState.rangeFrom : uiState.rangeTo;
    const to = uiState.rangeFrom <= uiState.rangeTo ? uiState.rangeTo : uiState.rangeFrom;
    const text = buildWhatsAppSummary(appState.records, from, to);

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      showToast('Resumen copiado para WhatsApp');
    } catch {
      showToast('No se pudo copiar automático; revisa la vista previa abajo', { isError: true });
    }
  });

  // Ajustes
  el.setPrice.addEventListener('input', () => {
    el.setPrice.value = formatNumberInput(el.setPrice.value);
    updateSettingsPreview();
  });

  el.setPercentage.addEventListener('input', updateSettingsPreview);

  el.settingsForm.addEventListener('submit', (evt) => {
    evt.preventDefault();
    const price = parseAmountInput(el.setPrice.value);
    const pct = Number(el.setPercentage.value);
    if (!price || price <= 0) {
      showToast('Ingresa un precio por defecto válido', { isError: true });
      return;
    }
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
      showToast('El porcentaje debe ser entre 0 y 100', { isError: true });
      return;
    }
    appState.settings = {
      defaultPrice: price,
      defaultPercentage: Math.round(pct * 100) / 100
    };
    saveState(appState);
    renderAll();
    showToast('Configuración guardada');
  });

  el.btnExportJson.addEventListener('click', () => {
    const payload = buildBackupPayload(appState);
    const jsonStr = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `barbercaja-respaldo-${toLocalDateStr()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Respaldo JSON descargado');
  });

  el.inputImportJson.addEventListener('change', async (evt) => {
    const file = evt.target.files?.[0];
    evt.target.value = '';
    if (!file) return;

    try {
      const content = await file.text();
      const parsedBackup = parseBackupPayload(content);
      openImportConfirmSheet(parsedBackup);
    } catch (err) {
      showToast(err.message || 'Error al leer el respaldo', { isError: true });
    }
  });

  el.btnClearAll.addEventListener('click', openClearDataDoubleConfirm);

  // Instalación PWA
  window.addEventListener('beforeinstallprompt', (evt) => {
    evt.preventDefault();
    uiState.deferredInstallPrompt = evt;
    el.btnInstallPwa.classList.remove('hidden');
  });

  el.btnInstallPwa.addEventListener('click', async () => {
    if (!uiState.deferredInstallPrompt) return;
    uiState.deferredInstallPrompt.prompt();
    await uiState.deferredInstallPrompt.userChoice;
    uiState.deferredInstallPrompt = null;
    el.btnInstallPwa.classList.add('hidden');
  });

  window.addEventListener('appinstalled', () => {
    uiState.deferredInstallPrompt = null;
    el.btnInstallPwa.classList.add('hidden');
    showToast('BarberCaja instalada en tu dispositivo');
  });
}

// ==================== INICIALIZACIÓN Y SERVICE WORKER ====================

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Silencioso si se abre desde file:// sin servidor HTTP
      });
    });
  }
}

bindEvents();
renderAll();
registerServiceWorker();
