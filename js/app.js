(() => {
  'use strict';

  const STORAGE_PREFIX = 'pangs_job_planner_v1::';
  const DEFAULT_ROW_COUNT = 10;

  const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const DAYS_SHORT_ID = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];
  const MONTHS_ID = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const MONTHS_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  // DOM Elements
  const datePicker = document.getElementById('sheet-date-picker');
  const saveStatus = document.getElementById('save-status');
  const metaYear = document.getElementById('meta-year');
  const metaDay = document.getElementById('meta-day');
  const metaDate = document.getElementById('meta-date');
  const metaMonth = document.getElementById('meta-month');
  const wishlistNote = document.getElementById('wishlist-note');
  const wishInputs = Array.from(document.querySelectorAll('.wish-input'));
  const jobsTbody = document.getElementById('jobs-tbody');
  const boardCaption = document.getElementById('job-table-caption');
  const thDueDate = document.getElementById('th-due-date');
  const standardTableWrapper = document.getElementById('standard-table-wrapper');
  const monthlyTrackerWrapper = document.getElementById('monthly-tracker-wrapper');
  const monthlyTrackerContainer = document.getElementById('monthly-tracker-container');
  const topGrid = document.querySelector('.top-grid');
  const mainBoard = document.querySelector('.main-board');
  const calendarViewSection = document.getElementById('calendar-view-section');
  const calMonthPill = document.getElementById('cal-month-pill');
  const calGridBody = document.getElementById('cal-grid-body');
  const calPrevMonth = document.getElementById('cal-prev-month');
  const calNextMonth = document.getElementById('cal-next-month');
  const calWishInputs = Array.from(document.querySelectorAll('.cal-wish-input'));
  const calReminderInputs = Array.from(document.querySelectorAll('.cal-reminder-input'));
  const calNavTabs = Array.from(document.querySelectorAll('.cal-nav-tab'));

  // Nav Hub Elements (Tombol Pindah Halaman + Periode + Progress)
  const pageSwitchButtons = Array.from(document.querySelectorAll('.page-switch-btn'));
  const btnPrevPeriod = document.getElementById('btn-prev-period');
  const btnNextPeriod = document.getElementById('btn-next-period');
  const activePeriodBadge = document.getElementById('active-period-badge');
  const progressSummary = document.getElementById('progress-summary');
  const progressFill = document.getElementById('progress-fill');

  const btnBackPlanner = document.getElementById('btn-back-planner');
  const btnAddRow = document.getElementById('btn-add-row');
  const importInput = document.getElementById('import-file-input');
  const btnExportXlsx = document.getElementById('btn-export-xlsx');
  const btnExportCsv = document.getElementById('btn-export-csv');
  const btnPrint = document.getElementById('btn-print');
  const btnClear = document.getElementById('btn-clear');

  const resetDialog = document.getElementById('confirm-reset-dialog');
  const resetDateLabel = document.getElementById('reset-date-label');

  // Auth / Cloud Elements (Supabase PostgreSQL)
  const btnAuthOpen = document.getElementById('btn-auth-open');
  const authDialog = document.getElementById('auth-dialog');
  const btnAuthClose = document.getElementById('btn-auth-close');
  const authConfigWarning = document.getElementById('auth-config-warning');
  const authForm = document.getElementById('auth-form');
  const authEmailInput = document.getElementById('auth-email');
  const authPasswordInput = document.getElementById('auth-password');
  const btnAuthSignup = document.getElementById('btn-auth-signup');
  const authMessage = document.getElementById('auth-message');
  const authLoggedInPanel = document.getElementById('auth-logged-in');
  const authUserEmail = document.getElementById('auth-user-email');
  const authSyncMessage = document.getElementById('auth-sync-message');
  const btnSyncLocal = document.getElementById('btn-sync-local');
  const btnAuthLogout = document.getElementById('btn-auth-logout');
  const authLockBanner = document.getElementById('auth-lock-banner');
  const btnProfileLink = document.getElementById('btn-profile-link');
  const plannerCanvas = document.querySelector('.planner-canvas');

  const supaCfg = window.PANG_SUPABASE_CONFIG || {};
  const isSupabaseConfigured = Boolean(
    window.supabase && typeof supaCfg.url === 'string' && supaCfg.url.trim() && typeof supaCfg.anonKey === 'string' && supaCfg.anonKey.trim()
  );
  const supabaseClient = isSupabaseConfigured
    ? window.supabase.createClient(supaCfg.url.trim(), supaCfg.anonKey.trim())
    : null;

  let currentUser = null;
  let currentDateKey = getTodayLocalISO();
  let currentView = 'daily'; // 'daily' | 'weekly' | 'monthly' | 'calendar'
  let state = createEmptyState(currentDateKey);
  let saveTimer = null;

  function getTodayLocalISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseISODateMeta(isoDate) {
    const [y, m, d] = isoDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return {
      year: String(y),
      day: DAYS_ID[dt.getDay()] || '',
      date: String(d).padStart(2, '0'),
      month: MONTHS_ID[m - 1] || ''
    };
  }

  function getISOWeekInfo(isoDate) {
    const [y, m, d] = isoDate.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    const dayNum = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() + 4 - dayNum);
    const isoYear = date.getUTCFullYear();
    const yearStart = new Date(Date.UTC(isoYear, 0, 1));
    const weekNumber = Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
    const weekKey = `${isoYear}-W${String(weekNumber).padStart(2, '0')}`;

    // Hitung rentang Senin - Minggu
    const monday = new Date(Date.UTC(y, m - 1, d));
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() || 7) - 1));
    const sunday = new Date(monday);
    sunday.setUTCDate(sunday.getUTCDate() + 6);

    const fmt = (dt) => `${dt.getUTCDate()} ${MONTHS_SHORT_ID[dt.getUTCMonth()]}`;
    const label = `Minggu ${weekNumber} (${fmt(monday)} – ${fmt(sunday)} ${sunday.getUTCFullYear()})`;
    return { weekKey, weekNumber, label, monday, sunday };
  }

  function getMonthInfo(isoDate) {
    const [y, m] = isoDate.split('-').map(Number);
    const monthKey = `${y}-${String(m).padStart(2, '0')}`;
    const label = `${MONTHS_ID[m - 1] || ''} ${y}`;
    const daysInMonth = new Date(y, m, 0).getDate();
    return { monthKey, label, daysInMonth };
  }

  function parsePeriodMeta(isoDate, view) {
    if (view === 'weekly') {
      const { monday, sunday } = getISOWeekInfo(isoDate);
      const d1 = String(monday.getUTCDate()).padStart(2, '0');
      const d2 = String(sunday.getUTCDate()).padStart(2, '0');
      const m1 = MONTHS_ID[monday.getUTCMonth()] || '';
      const m2 = MONTHS_ID[sunday.getUTCMonth()] || '';
      return {
        year: String(sunday.getUTCFullYear()),
        day: 'Senin – Minggu',
        date: `${d1} – ${d2}`,
        month: m1 === m2 ? m1 : `${MONTHS_SHORT_ID[monday.getUTCMonth()]} – ${MONTHS_SHORT_ID[sunday.getUTCMonth()]}`
      };
    }
    if (view === 'monthly') {
      const [y, m] = isoDate.split('-').map(Number);
      const { daysInMonth } = getMonthInfo(isoDate);
      return {
        year: String(y),
        day: `${daysInMonth} Hari`,
        date: `01 – ${String(daysInMonth).padStart(2, '0')}`,
        month: MONTHS_ID[m - 1] || ''
      };
    }
    return parseISODateMeta(isoDate);
  }

  function getActiveStorageKey() {
    if (currentView === 'weekly') {
      return `week::${getISOWeekInfo(currentDateKey).weekKey}`;
    }
    if (currentView === 'monthly') {
      return `month::${getMonthInfo(currentDateKey).monthKey}`;
    }
    if (currentView === 'calendar') {
      return `cal::${getMonthInfo(currentDateKey).monthKey}`;
    }
    return currentDateKey;
  }

  function getActiveExportSlug() {
    if (currentView === 'weekly') {
      return getISOWeekInfo(currentDateKey).weekKey;
    }
    if (currentView === 'monthly') {
      return getMonthInfo(currentDateKey).monthKey;
    }
    if (currentView === 'calendar') {
      return `kalender-${getMonthInfo(currentDateKey).monthKey}`;
    }
    return currentDateKey;
  }

  function createEmptyRow() {
    return {
      job: '',
      dueDate: '',
      progres1: '',
      progres2: '',
      progres3: '',
      evaluasi: '',
      terminatedDone: false,
      terminatedNote: '',
      days: {}
    };
  }

  function createEmptyState(isoDate) {
    const meta = parsePeriodMeta(isoDate, currentView);
    return {
      meta,
      wishlistNote: '',
      wishlist: Array(10).fill(''),
      reminders: Array(7).fill(''),
      calDays: {},
      rows: Array.from({ length: DEFAULT_ROW_COUNT }, createEmptyRow)
    };
  }

  function normalizeLoadedState(parsed, isoDate) {
    const base = createEmptyState(isoDate);
    if (!parsed || typeof parsed !== 'object') return base;
    return {
      meta: currentView === 'daily' ? { ...base.meta, ...(parsed.meta || {}) } : base.meta,
      wishlistNote: parsed.wishlistNote || '',
      wishlist: Array.from({ length: 10 }, (_, i) => (parsed.wishlist && parsed.wishlist[i]) || ''),
      reminders: Array.from({ length: 7 }, (_, i) => (parsed.reminders && parsed.reminders[i]) || ''),
      calDays: parsed.calDays && typeof parsed.calDays === 'object' ? parsed.calDays : {},
      rows: Array.isArray(parsed.rows) && parsed.rows.length > 0
        ? parsed.rows.map((r) => ({ ...createEmptyRow(), ...r, days: r.days && typeof r.days === 'object' ? r.days : {} }))
        : base.rows
    };
  }

  async function loadState(isoDate) {
    currentDateKey = isoDate;
    const storageKey = getActiveStorageKey();
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + storageKey);
      state = raw ? normalizeLoadedState(JSON.parse(raw), isoDate) : createEmptyState(isoDate);
    } catch {
      state = createEmptyState(isoDate);
    }
    renderAll();

    // Jika sudah login Supabase, ambil data terbaru dari PostgreSQL
    if (supabaseClient && currentUser) {
      try {
        setSaveBadge('Memuat dari Cloud...', false);
        const { data: row, error } = await supabaseClient
          .from('planner_sheets')
          .select('data')
          .eq('user_id', currentUser.id)
          .eq('sheet_key', storageKey)
          .maybeSingle();

        if (!error && row && row.data) {
          state = normalizeLoadedState(row.data, isoDate);
          localStorage.setItem(STORAGE_PREFIX + storageKey, JSON.stringify(state));
          renderAll();
          setSaveBadge('Tersimpan di Cloud', false);
        } else if (!error) {
          setSaveBadge('Cloud siap (belum ada data)', false);
        } else {
          setSaveBadge('Gagal memuat Cloud (pakai lokal)', true);
        }
      } catch {
        setSaveBadge('Offline (pakai LocalStorage)', false);
      }
    }
  }

  function hasSheetContent(sheetData) {
    if (!sheetData || typeof sheetData !== 'object') return false;
    if (String(sheetData.wishlistNote || '').trim() !== '') return true;
    if (Array.isArray(sheetData.wishlist) && sheetData.wishlist.some((w) => String(w || '').trim() !== '')) return true;
    if (Array.isArray(sheetData.reminders) && sheetData.reminders.some((r) => String(r || '').trim() !== '')) return true;
    if (Array.isArray(sheetData.rows)) {
      const anyRow = sheetData.rows.some((r) => {
        if (!r || typeof r !== 'object') return false;
        if (
          String(r.job || '').trim() !== '' ||
          String(r.dueDate || '').trim() !== '' ||
          String(r.progres1 || '').trim() !== '' ||
          String(r.progres2 || '').trim() !== '' ||
          String(r.progres3 || '').trim() !== '' ||
          String(r.evaluasi || '').trim() !== '' ||
          String(r.terminatedNote || '').trim() !== '' ||
          Boolean(r.terminatedDone)
        ) {
          return true;
        }
        return r.days && typeof r.days === 'object' && Object.values(r.days).some(Boolean);
      });
      if (anyRow) return true;
    }
    if (sheetData.calDays && typeof sheetData.calDays === 'object') {
      const anyCal = Object.values(sheetData.calDays).some((d) => {
        if (!d || typeof d !== 'object') return false;
        if (d.checked) return true;
        return Array.isArray(d.lines) && d.lines.some((l) => String(l || '').trim() !== '');
      });
      if (anyCal) return true;
    }
    return false;
  }

  async function persistState() {
    const storageKey = getActiveStorageKey();
    const isFilled = hasSheetContent(state);

    if (!isFilled) {
      localStorage.removeItem(STORAGE_PREFIX + storageKey);
      if (supabaseClient && currentUser) {
        try {
          await supabaseClient
            .from('planner_sheets')
            .delete()
            .eq('user_id', currentUser.id)
            .eq('sheet_key', storageKey);
        } catch {
          // Abaikan jika offline
        }
      }
      setSaveBadge('Kosong (tidak disimpan)', false);
      return;
    }

    try {
      localStorage.setItem(STORAGE_PREFIX + storageKey, JSON.stringify(state));
      if (!supabaseClient || !currentUser) {
        setSaveBadge('Tersimpan di LocalStorage', false);
        return;
      }
    } catch {
      setSaveBadge('Gagal menyimpan (penyimpanan penuh)', true);
      return;
    }

    // Simpan juga ke PostgreSQL Supabase
    try {
      const { error } = await supabaseClient
        .from('planner_sheets')
        .upsert(
          {
            user_id: currentUser.id,
            view_type: currentView,
            sheet_key: storageKey,
            data: state,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'user_id,sheet_key' }
        );
      if (error) {
        setSaveBadge('Lokal tersimpan, Cloud gagal', true);
      } else {
        setSaveBadge('Tersimpan di Cloud', false);
      }
    } catch {
      setSaveBadge('Offline (tersimpan di LocalStorage)', false);
    }
  }

  function scheduleSave() {
    setSaveBadge('Menyimpan...', false);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persistState, 180);
  }

  function setSaveBadge(text, isError) {
    saveStatus.textContent = text;
    saveStatus.style.background = isError ? '#fee2e2' : '#dcfce7';
    saveStatus.style.color = isError ? '#991b1b' : '#166534';
    saveStatus.style.borderColor = isError ? '#991b1b' : '#166534';
  }

  function updateProgressSummary() {
    if (currentView === 'monthly') {
      const { daysInMonth } = getMonthInfo(currentDateKey);
      const activeRows = state.rows.filter(
        (r) => r.job.trim() !== '' || Object.values(r.days || {}).some(Boolean)
      );
      const totalChecksPossible = activeRows.length * daysInMonth;
      let doneChecks = 0;
      activeRows.forEach((r) => {
        for (let d = 1; d <= daysInMonth; d++) {
          if (r.days && r.days[d]) doneChecks++;
        }
      });
      const pct = totalChecksPossible > 0 ? Math.round((doneChecks / totalChecksPossible) * 100) : 0;
      if (progressSummary) {
        progressSummary.textContent = `${doneChecks} / ${totalChecksPossible} Ceklis (${pct}%)`;
      }
      if (progressFill) {
        progressFill.style.width = `${pct}%`;
      }
      return;
    }

    const filledRows = state.rows.filter((r) => r.job.trim() !== '' || r.terminatedDone);
    const total = filledRows.length;
    const done = filledRows.filter((r) => r.terminatedDone).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    if (progressSummary) {
      progressSummary.textContent = `${done} / ${total} Tugas Selesai`;
    }
    if (progressFill) {
      progressFill.style.width = `${pct}%`;
    }
  }

  function updateMonthlyChartAndTotals() {
    if (currentView !== 'monthly' || !monthlyTrackerContainer) return;
    const { daysInMonth } = getMonthInfo(currentDateKey);
    const activeRows = state.rows.filter(
      (r) => r.job.trim() !== '' || Object.values(r.days || {}).some(Boolean)
    );
    const denom = Math.max(activeRows.length, state.rows.length > 0 ? 1 : 0);

    const perfCountEl = monthlyTrackerContainer.querySelector('.mt-perf-count');
    if (perfCountEl) {
      perfCountEl.textContent = `${activeRows.length} Total Target`;
    }

    for (let d = 1; d <= daysInMonth; d++) {
      let dayDone = 0;
      state.rows.forEach((r) => {
        if (r.days && r.days[d]) dayDone++;
      });
      const barPct = activeRows.length > 0
        ? Math.min(100, Math.round((dayDone / activeRows.length) * 100))
        : (denom > 0 && dayDone > 0 ? 100 : 0);
      const fillEl = monthlyTrackerContainer.querySelector(`.perf-bar-fill[data-day="${d}"]`);
      if (fillEl) {
        fillEl.style.height = `${barPct}%`;
        fillEl.classList.toggle('is-complete', activeRows.length > 0 && dayDone >= activeRows.length);
      }
    }

    state.rows.forEach((row, idx) => {
      let rowDone = 0;
      for (let d = 1; d <= daysInMonth; d++) {
        if (row.days && row.days[d]) rowDone++;
      }
      const totalCell = monthlyTrackerContainer.querySelector(`.mt-total-cell[data-row="${idx}"]`);
      if (totalCell) {
        totalCell.textContent = `${rowDone}/${daysInMonth}`;
        totalCell.classList.toggle('is-nonzero', rowDone > 0);
      }
    });

    updateProgressSummary();
  }

  function renderMonthlyTracker() {
    if (!monthlyTrackerContainer) return;
    monthlyTrackerContainer.innerHTML = '';

    const [y, m] = currentDateKey.split('-').map(Number);
    const { daysInMonth } = getMonthInfo(currentDateKey);
    const monthNameUpper = (MONTHS_ID[m - 1] || '').toUpperCase();
    const todayISO = getTodayLocalISO();
    const [todayY, todayM, todayD] = todayISO.split('-').map(Number);
    const isCurrentMonth = y === todayY && m === todayM;

    const table = document.createElement('table');
    table.className = 'monthly-tracker-table';

    // Colgroup
    const colgroup = document.createElement('colgroup');
    const cNo = document.createElement('col'); cNo.className = 'mt-col-no';
    const cJob = document.createElement('col'); cJob.className = 'mt-col-job';
    colgroup.append(cNo, cJob);
    for (let d = 1; d <= daysInMonth; d++) {
      const cDay = document.createElement('col');
      cDay.className = 'mt-col-day';
      colgroup.appendChild(cDay);
    }
    const cTot = document.createElement('col'); cTot.className = 'mt-col-total';
    const cAct = document.createElement('col'); cAct.className = 'mt-col-act no-print';
    colgroup.append(cTot, cAct);
    table.appendChild(colgroup);

    const thead = document.createElement('thead');

    // Row 1: Performance Chart
    const trPerf = document.createElement('tr');
    trPerf.className = 'mt-perf-row';
    const thPerfTitle = document.createElement('th');
    thPerfTitle.colSpan = 2;
    thPerfTitle.className = 'mt-perf-title-cell';
    const eyebrow = document.createElement('span');
    eyebrow.className = 'mt-perf-eyebrow';
    eyebrow.textContent = 'PERFORMANCE CHART';
    const countSpan = document.createElement('span');
    countSpan.className = 'mt-perf-count';
    countSpan.textContent = '0 Total Target';
    thPerfTitle.append(eyebrow, countSpan);
    trPerf.appendChild(thPerfTitle);

    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(y, m - 1, d);
      const dow = dt.getDay();
      const isWeekend = dow === 0 || dow === 6;
      const isToday = isCurrentMonth && d === todayD;

      const tdPerf = document.createElement('td');
      tdPerf.className = 'mt-perf-cell'
        + (isWeekend ? ' mt-is-weekend' : '')
        + (isToday ? ' mt-is-today' : '');

      const track = document.createElement('div');
      track.className = 'perf-bar-track';
      const fill = document.createElement('div');
      fill.className = 'perf-bar-fill';
      fill.dataset.day = String(d);
      track.appendChild(fill);
      tdPerf.appendChild(track);
      trPerf.appendChild(tdPerf);
    }
    const thPerfEnd = document.createElement('th');
    thPerfEnd.colSpan = 2;
    thPerfEnd.className = 'no-print';
    thPerfEnd.style.background = '#f8fafc';
    trPerf.appendChild(thPerfEnd);
    thead.appendChild(trPerf);

    // Row 2: Month Banner + Date Numbers (1..daysInMonth)
    const trDates = document.createElement('tr');
    trDates.className = 'mt-date-row';
    const thMonth = document.createElement('th');
    thMonth.colSpan = 2;
    thMonth.className = 'mt-month-banner-cell';
    thMonth.textContent = `${monthNameUpper} ${y}`;
    trDates.appendChild(thMonth);

    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(y, m - 1, d);
      const dow = dt.getDay();
      const isWeekend = dow === 0 || dow === 6;
      const isToday = isCurrentMonth && d === todayD;

      const thD = document.createElement('th');
      thD.scope = 'col';
      thD.textContent = String(d);
      if (isWeekend) thD.classList.add('mt-is-weekend');
      if (isToday) thD.classList.add('mt-is-today');
      trDates.appendChild(thD);
    }

    const thTotal = document.createElement('th');
    thTotal.rowSpan = 2;
    thTotal.scope = 'col';
    thTotal.textContent = 'TOTAL';
    const thAct = document.createElement('th');
    thAct.rowSpan = 2;
    thAct.scope = 'col';
    thAct.className = 'no-print';
    thAct.textContent = 'AKSI';
    trDates.append(thTotal, thAct);
    thead.appendChild(trDates);

    // Row 3: Day Names (SEN, SEL, ...)
    const trDays = document.createElement('tr');
    trDays.className = 'mt-day-row';
    const thNoHead = document.createElement('th');
    thNoHead.scope = 'col';
    thNoHead.className = 'mt-sticky-no';
    thNoHead.textContent = 'NO';
    const thJobHead = document.createElement('th');
    thJobHead.scope = 'col';
    thJobHead.className = 'mt-sticky-job';
    thJobHead.textContent = "PANG'S JOB / HABIT";
    trDays.append(thNoHead, thJobHead);

    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(y, m - 1, d);
      const dow = dt.getDay();
      const isWeekend = dow === 0 || dow === 6;
      const isToday = isCurrentMonth && d === todayD;

      const thDow = document.createElement('th');
      thDow.scope = 'col';
      thDow.textContent = DAYS_SHORT_ID[dow] || '';
      if (isWeekend) thDow.classList.add('mt-is-weekend');
      if (isToday) thDow.classList.add('mt-is-today');
      trDays.appendChild(thDow);
    }
    thead.appendChild(trDays);
    table.appendChild(thead);

    // Helper untuk memindahkan urutan baris habit
    function moveMonthlyRow(fromIdx, toIdx) {
      if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= state.rows.length || toIdx >= state.rows.length) {
        return;
      }
      const [moved] = state.rows.splice(fromIdx, 1);
      state.rows.splice(toIdx, 0, moved);
      renderMonthlyTracker();
      scheduleSave();
    }

    let dragSourceIdx = null;

    // Body rows
    const tbody = document.createElement('tbody');
    state.rows.forEach((row, idx) => {
      if (!row.days || typeof row.days !== 'object') {
        row.days = {};
      }
      const tr = document.createElement('tr');
      tr.className = 'mt-job-row';
      tr.dataset.rowIdx = String(idx);
      tr.draggable = true;

      tr.addEventListener('dragstart', (e) => {
        if (document.activeElement && document.activeElement.tagName === 'INPUT') {
          e.preventDefault();
          return;
        }
        dragSourceIdx = idx;
        tr.classList.add('is-dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', String(idx));
        }
      });

      tr.addEventListener('dragend', () => {
        dragSourceIdx = null;
        tr.classList.remove('is-dragging');
        tbody.querySelectorAll('.mt-job-row.is-drag-over').forEach((el) => el.classList.remove('is-drag-over'));
      });

      tr.addEventListener('dragover', (e) => {
        if (dragSourceIdx === null || dragSourceIdx === idx) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        tr.classList.add('is-drag-over');
      });

      tr.addEventListener('dragleave', () => {
        tr.classList.remove('is-drag-over');
      });

      tr.addEventListener('drop', (e) => {
        e.preventDefault();
        tr.classList.remove('is-drag-over');
        if (dragSourceIdx !== null && dragSourceIdx !== idx) {
          moveMonthlyRow(dragSourceIdx, idx);
        }
      });

      const tdNo = document.createElement('th');
      tdNo.scope = 'row';
      tdNo.className = 'mt-sticky-no mt-no-cell';
      tdNo.textContent = String(idx + 1);
      tdNo.title = 'Seret untuk menggeser urutan habit';
      tr.appendChild(tdNo);

      const tdJob = document.createElement('td');
      tdJob.className = 'mt-sticky-job';

      const jobInput = document.createElement('input');
      jobInput.type = 'text';
      jobInput.className = 'mt-job-input';
      jobInput.value = row.job || '';
      jobInput.placeholder = `Target / habit ${idx + 1}...`;
      jobInput.setAttribute('aria-label', `Target bulanan baris ${idx + 1}`);
      jobInput.addEventListener('input', (e) => {
        state.rows[idx].job = e.target.value;
        updateMonthlyChartAndTotals();
        scheduleSave();
      });

      tdJob.appendChild(jobInput);
      tr.appendChild(tdJob);

      for (let d = 1; d <= daysInMonth; d++) {
        const dt = new Date(y, m - 1, d);
        const dow = dt.getDay();
        const isWeekend = dow === 0 || dow === 6;
        const isToday = isCurrentMonth && d === todayD;

        const tdCheck = document.createElement('td');
        tdCheck.className = 'mt-check-cell'
          + (isWeekend ? ' mt-is-weekend' : '')
          + (isToday ? ' mt-is-today' : '');

        const btn = document.createElement('button');
        btn.type = 'button';
        const isChecked = Boolean(row.days[d]);
        btn.className = 'habit-check-btn' + (isChecked ? ' is-checked' : '');
        btn.setAttribute('aria-pressed', String(isChecked));
        btn.setAttribute('aria-label', `${row.job || `Baris ${idx + 1}`} tanggal ${d}`);
        btn.textContent = isChecked ? '✓' : '';
        btn.addEventListener('click', () => {
          const nextVal = !Boolean(state.rows[idx].days[d]);
          if (nextVal) {
            state.rows[idx].days[d] = true;
          } else {
            delete state.rows[idx].days[d];
          }
          btn.classList.toggle('is-checked', nextVal);
          btn.setAttribute('aria-pressed', String(nextVal));
          btn.textContent = nextVal ? '✓' : '';
          updateMonthlyChartAndTotals();
          scheduleSave();
        });

        tdCheck.appendChild(btn);
        tr.appendChild(tdCheck);
      }

      const tdTotal = document.createElement('td');
      tdTotal.className = 'mt-total-cell';
      tdTotal.dataset.row = String(idx);
      tdTotal.textContent = `0/${daysInMonth}`;
      tr.appendChild(tdTotal);

      const tdAct = document.createElement('td');
      tdAct.className = 'mt-act-cell no-print';
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-del-row';
      delBtn.textContent = '×';
      delBtn.title = `Hapus baris ${idx + 1}`;
      delBtn.setAttribute('aria-label', `Hapus baris ${idx + 1}`);
      delBtn.addEventListener('click', () => {
        if (state.rows.length <= 1) {
          state.rows[0] = createEmptyRow();
        } else {
          state.rows.splice(idx, 1);
        }
        renderMonthlyTracker();
        scheduleSave();
      });
      tdAct.appendChild(delBtn);
      tr.appendChild(tdAct);

      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    monthlyTrackerContainer.appendChild(table);
    updateMonthlyChartAndTotals();
  }

  function updateViewHeader() {
    const weekInfo = getISOWeekInfo(currentDateKey);
    const monthInfo = getMonthInfo(currentDateKey);
    const meta = parseISODateMeta(currentDateKey);
    const dailyLabel = `${meta.day}, ${Number(meta.date)} ${MONTHS_SHORT_ID[Number(currentDateKey.split('-')[1]) - 1]} ${meta.year}`;

    const titles = {
      daily: "PANG'S JOB TODAY IS",
      weekly: `PANG'S JOB THIS WEEK — ${weekInfo.label.toUpperCase()}`,
      monthly: `PANG'S JOB THIS MONTH — ${monthInfo.label.toUpperCase()}`,
      calendar: `PERGERAKAN HARIAN DALAM BULANAN — ${monthInfo.label.toUpperCase()}`
    };
    if (boardCaption) {
      boardCaption.textContent = titles[currentView] || titles.daily;
    }
    if (thDueDate) {
      thDueDate.hidden = currentView === 'daily';
    }
    if (standardTableWrapper) {
      standardTableWrapper.hidden = currentView === 'monthly';
    }
    if (monthlyTrackerWrapper) {
      monthlyTrackerWrapper.hidden = currentView !== 'monthly';
    }
    if (topGrid) {
      topGrid.hidden = currentView === 'calendar';
    }
    if (mainBoard) {
      mainBoard.hidden = currentView === 'calendar';
    }
    if (calendarViewSection) {
      calendarViewSection.hidden = currentView !== 'calendar';
    }
    if (btnAddRow) {
      btnAddRow.hidden = currentView === 'calendar';
    }
    if (btnBackPlanner) {
      btnBackPlanner.hidden = currentView !== 'calendar';
    }
    if (calMonthPill) {
      calMonthPill.textContent = monthInfo.label;
    }
    document.body.classList.toggle('is-monthly-view', currentView === 'monthly');

    const badges = {
      daily: dailyLabel,
      weekly: weekInfo.label,
      monthly: monthInfo.label,
      calendar: monthInfo.label
    };
    if (activePeriodBadge) {
      activePeriodBadge.textContent = badges[currentView] || dailyLabel;
    }

    const pageTitles = {
      daily: "PANG'S JOB TODAY IS — Daily Planner",
      weekly: "PANG'S JOB THIS WEEK — Weekly Planner",
      monthly: "PANG'S JOB THIS MONTH — Monthly Planner",
      calendar: "PERGERAKAN HARIAN DALAM BULANAN — Kalender"
    };
    document.title = pageTitles[currentView] || pageTitles.daily;

    pageSwitchButtons.forEach((btn) => {
      const active = btn.dataset.view === currentView;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    calNavTabs.forEach((btn) => {
      const active = btn.dataset.view === currentView;
      btn.classList.toggle('is-active', active);
      if (active) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });
  }

  function renderCalendarView() {
    if (!calGridBody) return;
    const [y, m] = currentDateKey.split('-').map(Number);
    const { daysInMonth } = getMonthInfo(currentDateKey);
    const firstWeekdayOffset = (new Date(y, m - 1, 1).getDay() + 6) % 7; // Senin = 0 .. Ahad = 6
    const totalCells = Math.ceil((firstWeekdayOffset + daysInMonth) / 7) * 7;

    const todayISO = getTodayLocalISO();
    const [ty, tm, td] = todayISO.split('-').map(Number);

    calGridBody.innerHTML = '';

    for (let cellIdx = 0; cellIdx < totalCells; cellIdx++) {
      const dayNum = cellIdx - firstWeekdayOffset + 1;
      const cell = document.createElement('div');
      cell.className = 'cal-day-cell';

      if (dayNum < 1 || dayNum > daysInMonth) {
        cell.classList.add('is-empty');
        calGridBody.appendChild(cell);
        continue;
      }

      if (y === ty && m === tm && dayNum === td) {
        cell.classList.add('is-today');
      }

      const dayKey = String(dayNum);
      if (!state.calDays[dayKey]) {
        state.calDays[dayKey] = { checked: false, lines: ['', '', ''] };
      }
      const dayData = state.calDays[dayKey];
      if (!Array.isArray(dayData.lines)) {
        dayData.lines = ['', '', ''];
      }

      const topBar = document.createElement('div');
      topBar.className = 'cal-day-top';

      const numSpan = document.createElement('span');
      numSpan.className = 'cal-day-num';
      numSpan.textContent = dayKey;

      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.className = 'cal-day-check';
      chk.checked = Boolean(dayData.checked);
      chk.setAttribute('aria-label', `Tandai tanggal ${dayNum}`);
      chk.addEventListener('change', (e) => {
        state.calDays[dayKey].checked = e.target.checked;
        scheduleSave();
      });

      topBar.append(numSpan, chk);
      cell.appendChild(topBar);

      const linesWrap = document.createElement('div');
      linesWrap.className = 'cal-day-lines';
      for (let lineIdx = 0; lineIdx < 3; lineIdx++) {
        const lineInput = document.createElement('input');
        lineInput.type = 'text';
        lineInput.className = 'cal-day-line';
        lineInput.value = dayData.lines[lineIdx] || '';
        lineInput.setAttribute('aria-label', `Catatan tanggal ${dayNum} baris ${lineIdx + 1}`);
        lineInput.addEventListener('input', (e) => {
          state.calDays[dayKey].lines[lineIdx] = e.target.value;
          scheduleSave();
        });
        linesWrap.appendChild(lineInput);
      }

      cell.appendChild(linesWrap);
      calGridBody.appendChild(cell);
    }

    calWishInputs.forEach((input, idx) => {
      input.value = state.wishlist[idx] || '';
    });

    calReminderInputs.forEach((input, idx) => {
      input.value = (state.reminders && state.reminders[idx]) || '';
    });
  }

  function renderAll() {
    datePicker.value = currentDateKey;
    metaYear.value = state.meta.year;
    metaDay.value = state.meta.day;
    metaDate.value = state.meta.date;
    metaMonth.value = state.meta.month;
    if (wishlistNote) {
      wishlistNote.value = state.wishlistNote;
    }

    wishInputs.forEach((input, idx) => {
      input.value = state.wishlist[idx] || '';
    });

    updateViewHeader();
    if (currentView === 'monthly') {
      renderMonthlyTracker();
    } else if (currentView === 'calendar') {
      renderCalendarView();
    } else {
      renderRows();
      updateProgressSummary();
    }
    setEditingLocked(isSupabaseConfigured && !currentUser);
  }

  function renderRows() {
    jobsTbody.innerHTML = '';
    state.rows.forEach((row, index) => {
      const tr = document.createElement('tr');
      if (row.terminatedDone) {
        tr.classList.add('row-is-terminated');
      }

      // NO
      const thNo = document.createElement('th');
      thNo.scope = 'row';
      thNo.textContent = String(index + 1);
      tr.appendChild(thNo);

      // Kolom PANG'S JOB
      const tdJob = document.createElement('td');
      const jobInput = document.createElement('input');
      jobInput.type = 'text';
      jobInput.className = 'cell-input';
      jobInput.value = row.job || '';
      jobInput.setAttribute('aria-label', `PANG'S JOB baris ${index + 1}`);
      jobInput.addEventListener('input', (e) => {
        state.rows[index].job = e.target.value;
        updateProgressSummary();
        scheduleSave();
      });
      tdJob.appendChild(jobInput);
      tr.appendChild(tdJob);

      // Kolom HARI / TANGGAL (khusus mode Mingguan & Bulanan)
      if (currentView !== 'daily') {
        const tdDue = document.createElement('td');
        const dueWrap = document.createElement('div');
        dueWrap.className = 'cell-due';

        const dayBadge = document.createElement('span');
        dayBadge.className = 'due-day-badge';
        dayBadge.textContent = row.dueDate ? (parseISODateMeta(row.dueDate).day || '—') : '—';

        const dueInput = document.createElement('input');
        dueInput.type = 'date';
        dueInput.className = 'cell-date-input';
        dueInput.value = row.dueDate || '';
        dueInput.setAttribute('aria-label', `Hari dan tanggal target baris ${index + 1}`);
        dueInput.addEventListener('change', (e) => {
          state.rows[index].dueDate = e.target.value;
          dayBadge.textContent = e.target.value ? (parseISODateMeta(e.target.value).day || '—') : '—';
          scheduleSave();
        });

        dueWrap.append(dayBadge, dueInput);
        tdDue.appendChild(dueWrap);
        tr.appendChild(tdDue);
      }

      // Kolom teks progres & evaluasi
      const textFields = [
        { key: 'progres1', label: 'PROGRES 1' },
        { key: 'progres2', label: 'PROGRES 2' },
        { key: 'progres3', label: 'PROGRES 3' },
        { key: 'evaluasi', label: 'EVALUASI' }
      ];

      textFields.forEach(({ key, label }) => {
        const td = document.createElement('td');
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'cell-input';
        input.value = row[key] || '';
        input.setAttribute('aria-label', `${label} baris ${index + 1}`);
        input.addEventListener('input', (e) => {
          state.rows[index][key] = e.target.value;
          scheduleSave();
        });
        td.appendChild(input);
        tr.appendChild(td);
      });

      // Kolom TERMINATED (Checkbox + Catatan)
      const tdTerm = document.createElement('td');
      const termWrap = document.createElement('div');
      termWrap.className = 'cell-terminated';

      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.className = 'term-check';
      chk.checked = Boolean(row.terminatedDone);
      chk.title = 'Tandai selesai / terminated';
      chk.setAttribute('aria-label', `Tandai terminated baris ${index + 1}`);
      chk.addEventListener('change', (e) => {
        state.rows[index].terminatedDone = e.target.checked;
        tr.classList.toggle('row-is-terminated', e.target.checked);
        updateProgressSummary();
        scheduleSave();
      });

      const termInput = document.createElement('input');
      termInput.type = 'text';
      termInput.className = 'cell-input';
      termInput.value = row.terminatedNote || '';
      termInput.placeholder = '...';
      termInput.setAttribute('aria-label', `Catatan terminated baris ${index + 1}`);
      termInput.addEventListener('input', (e) => {
        state.rows[index].terminatedNote = e.target.value;
        scheduleSave();
      });

      termWrap.append(chk, termInput);
      tdTerm.appendChild(termWrap);
      tr.appendChild(tdTerm);

      // Kolom AKSI (Hapus Baris)
      const tdAct = document.createElement('td');
      tdAct.className = 'col-act-cell no-print';
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-del-row';
      delBtn.textContent = '×';
      delBtn.title = `Hapus baris ${index + 1}`;
      delBtn.setAttribute('aria-label', `Hapus baris ${index + 1}`);
      delBtn.addEventListener('click', () => {
        if (state.rows.length <= 1) {
          state.rows[0] = createEmptyRow();
        } else {
          state.rows.splice(index, 1);
        }
        renderRows();
        updateProgressSummary();
        scheduleSave();
      });
      tdAct.appendChild(delBtn);
      tr.appendChild(tdAct);

      jobsTbody.appendChild(tr);
    });
  }

  // Event Listeners Metadata & Wishlist
  datePicker.addEventListener('change', (e) => {
    if (e.target.value) {
      loadState(e.target.value);
    }
  });

  [
    [metaYear, 'year'],
    [metaDay, 'day'],
    [metaDate, 'date'],
    [metaMonth, 'month']
  ].forEach(([el, key]) => {
    el.addEventListener('input', (e) => {
      state.meta[key] = e.target.value;
      scheduleSave();
    });
  });

  if (wishlistNote) {
    wishlistNote.addEventListener('input', (e) => {
      state.wishlistNote = e.target.value;
      scheduleSave();
    });
  }

  wishInputs.forEach((input, idx) => {
    input.addEventListener('input', (e) => {
      state.wishlist[idx] = e.target.value;
      scheduleSave();
    });
  });

  btnAddRow.addEventListener('click', () => {
    state.rows.push(createEmptyRow());
    if (currentView === 'monthly') {
      renderMonthlyTracker();
    } else {
      renderRows();
    }
    scheduleSave();
  });

  btnPrint.addEventListener('click', () => {
    window.print();
  });

  calWishInputs.forEach((input, idx) => {
    input.addEventListener('input', (e) => {
      state.wishlist[idx] = e.target.value;
      scheduleSave();
    });
  });

  calReminderInputs.forEach((input, idx) => {
    input.addEventListener('input', (e) => {
      if (!Array.isArray(state.reminders)) {
        state.reminders = Array(7).fill('');
      }
      state.reminders[idx] = e.target.value;
      scheduleSave();
    });
  });

  if (btnBackPlanner) {
    btnBackPlanner.addEventListener('click', () => {
      persistState();
      currentView = 'daily';
      loadState(currentDateKey);
    });
  }

  // Navigasi Halaman (Harian / Mingguan / Bulanan / Kalender) & Periode (‹ / ›)
  [...pageSwitchButtons, ...calNavTabs].forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextView = btn.dataset.view;
      if (!nextView || nextView === currentView) return;
      persistState();
      currentView = nextView;
      loadState(currentDateKey);
    });
  });

  function shiftPeriod(delta) {
    const [y, m, d] = currentDateKey.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (currentView === 'weekly') {
      dt.setDate(dt.getDate() + delta * 7);
    } else if (currentView === 'monthly' || currentView === 'calendar') {
      dt.setMonth(dt.getMonth() + delta);
    } else {
      dt.setDate(dt.getDate() + delta);
    }
    const nextY = dt.getFullYear();
    const nextM = String(dt.getMonth() + 1).padStart(2, '0');
    const nextD = String(dt.getDate()).padStart(2, '0');
    persistState();
    loadState(`${nextY}-${nextM}-${nextD}`);
  }

  if (btnPrevPeriod) {
    btnPrevPeriod.addEventListener('click', () => shiftPeriod(-1));
  }
  if (btnNextPeriod) {
    btnNextPeriod.addEventListener('click', () => shiftPeriod(1));
  }
  if (calPrevMonth) {
    calPrevMonth.addEventListener('click', () => shiftPeriod(-1));
  }
  if (calNextMonth) {
    calNextMonth.addEventListener('click', () => shiftPeriod(1));
  }

  // Reset Dialog (Native <dialog>)
  btnClear.addEventListener('click', () => {
    resetDateLabel.textContent = getActiveExportSlug();
    resetDialog.showModal();
  });

  resetDialog.addEventListener('close', () => {
    const choice = resetDialog.returnValue;
    resetDialog.returnValue = '';
    if (choice === 'confirm') {
      state = createEmptyState(currentDateKey);
      renderAll();
      persistState();
    }
  });

  // === EXPORT KE SPREADSHEET (.xlsx & .csv) ===
  function buildSheetMatrix() {
    if (currentView === 'calendar') {
      const { label, daysInMonth } = getMonthInfo(currentDateKey);
      const aoa = [
        [`PERGERAKAN HARIAN DALAM BULANAN — ${label.toUpperCase()}`],
        [],
        ['TANGGAL', 'CHECKED', 'CATATAN 1', 'CATATAN 2', 'CATATAN 3']
      ];
      for (let d = 1; d <= daysInMonth; d++) {
        const dayData = (state.calDays && state.calDays[String(d)]) || { checked: false, lines: ['', '', ''] };
        const lines = Array.isArray(dayData.lines) ? dayData.lines : ['', '', ''];
        aoa.push([d, dayData.checked ? '✓' : '', lines[0] || '', lines[1] || '', lines[2] || '']);
      }
      aoa.push([]);
      aoa.push(['WHISLIST NO', 'ITEM', '', 'WHISLIST NO', 'ITEM']);
      for (let i = 0; i < 5; i++) {
        aoa.push([i + 1, state.wishlist[i] || '', '', i + 6, state.wishlist[i + 5] || '']);
      }
      aoa.push([]);
      aoa.push(['PENGINGAT']);
      (state.reminders || []).forEach((rem) => {
        if (rem) aoa.push([rem]);
      });
      return aoa;
    }

    if (currentView === 'monthly') {
      const { label, daysInMonth } = getMonthInfo(currentDateKey);
      const dayHeaders = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));
      const aoa = [
        [`PANG'S MONTHLY TRACKER — ${label.toUpperCase()}`],
        ['YEAR', state.meta.year, 'DAY', state.meta.day, 'DATE', state.meta.date, 'MONTH', state.meta.month],
        [],
        ['NO', "PANG'S JOB / HABIT", ...dayHeaders, 'TOTAL']
      ];
      state.rows.forEach((row, idx) => {
        let count = 0;
        const marks = dayHeaders.map((d) => {
          const done = Boolean(row.days && row.days[Number(d)]);
          if (done) count++;
          return done ? '✓' : '';
        });
        aoa.push([idx + 1, row.job, ...marks, `${count}/${daysInMonth}`]);
      });
      return aoa;
    }

    const aoa = [
      ["PANG'S JOB TODAY IS", '', '', '', '', '', ''],
      ['YEAR', state.meta.year, 'DAY', state.meta.day, 'DATE', state.meta.date, 'MONTH', state.meta.month],
      ['WISHLIST NOTE', state.wishlistNote],
      ['WISHLIST NO', 'ITEM', '', 'WISHLIST NO', 'ITEM']
    ];

    for (let i = 0; i < 5; i++) {
      aoa.push([i + 1, state.wishlist[i] || '', '', i + 6, state.wishlist[i + 5] || '']);
    }

    aoa.push([]);
    const includeDue = currentView !== 'daily';
    aoa.push(
      includeDue
        ? ['NO', "PANG'S JOB", 'HARI / TANGGAL', 'PROGRES 1', 'PROGRES 2', 'PROGRES 3', 'EVALUASI', 'TERMINATED']
        : ['NO', "PANG'S JOB", 'PROGRES 1', 'PROGRES 2', 'PROGRES 3', 'EVALUASI', 'TERMINATED']
    );

    state.rows.forEach((row, idx) => {
      const termText = row.terminatedDone
        ? (row.terminatedNote ? `[SELESAI] ${row.terminatedNote}` : '[SELESAI]')
        : row.terminatedNote;
      const dueText = row.dueDate
        ? `${parseISODateMeta(row.dueDate).day}, ${row.dueDate}`
        : '';
      aoa.push(
        includeDue
          ? [idx + 1, row.job, dueText, row.progres1, row.progres2, row.progres3, row.evaluasi, termText]
          : [idx + 1, row.job, row.progres1, row.progres2, row.progres3, row.evaluasi, termText]
      );
    });

    return aoa;
  }

  btnExportXlsx.addEventListener('click', () => {
    if (typeof XLSX === 'undefined') {
      alert('Library Excel (SheetJS) belum termuat (mungkin sedang offline). Gunakan Export CSV sebagai alternatif.');
      return;
    }
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(buildSheetMatrix());
    ws['!cols'] = [
      { wch: 6 },
      { wch: 30 },
      { wch: 18 },
      { wch: 18 },
      { wch: 18 },
      { wch: 22 },
      { wch: 20 }
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Pangs Job');
    XLSX.writeFile(wb, `pangs-job-${getActiveExportSlug()}.xlsx`);
  });

  function escapeCsvCell(val) {
    const str = String(val ?? '');
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  btnExportCsv.addEventListener('click', () => {
    const matrix = buildSheetMatrix();
    const csvContent = '\uFEFF' + matrix.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pangs-job-${getActiveExportSlug()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  // === IMPORT DARI SPREADSHEET (.xlsx, .xls, .csv) ===
  function parseCsvText(text) {
    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;
    const clean = text.replace(/^\uFEFF/, '');

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const next = clean[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell);
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
    if (cell.length > 0 || row.length > 0) {
      row.push(cell);
      rows.push(row);
    }
    return rows;
  }

  function applyImportedMatrix(aoa) {
    if (!Array.isArray(aoa) || aoa.length === 0) {
      alert('File kosong atau tidak terbaca.');
      return;
    }

    const nextState = createEmptyState(currentDateKey);

    // Cek metadata & wishlist jika berasal dari format export aplikasi ini
    aoa.forEach((row) => {
      if (!Array.isArray(row)) return;
      const first = String(row[0] ?? '').trim().toUpperCase();
      if (first === 'YEAR') {
        nextState.meta.year = String(row[1] ?? nextState.meta.year);
        nextState.meta.day = String(row[3] ?? nextState.meta.day);
        nextState.meta.date = String(row[5] ?? nextState.meta.date);
        nextState.meta.month = String(row[7] ?? nextState.meta.month);
      } else if (first === 'WISHLIST NOTE') {
        nextState.wishlistNote = String(row[1] ?? '');
      }
    });

    // Cek baris wishlist 1-5 & 6-10
    const wishHeaderIdx = aoa.findIndex(
      (r) => Array.isArray(r) && String(r[0] ?? '').trim().toUpperCase() === 'WISHLIST NO'
    );
    if (wishHeaderIdx !== -1) {
      for (let i = 1; i <= 5; i++) {
        const wRow = aoa[wishHeaderIdx + i];
        if (wRow) {
          nextState.wishlist[i - 1] = String(wRow[1] ?? '');
          nextState.wishlist[i + 4] = String(wRow[4] ?? '');
        }
      }
    }

    // Cari header tabel utama
    const tableHeaderIdx = aoa.findIndex((r) => {
      if (!Array.isArray(r)) return false;
      const joined = r.map((c) => String(c ?? '').trim().toUpperCase()).join('|');
      return joined.includes("PANG'S JOB") || joined.includes('PROGRES 1');
    });

    const parsedRows = [];
    if (tableHeaderIdx !== -1) {
      const headers = aoa[tableHeaderIdx].map((h) => String(h ?? '').trim().toUpperCase());
      const idxJob = headers.findIndex((h) => h.includes("PANG'S JOB") || h === 'JOB');
      const idxP1 = headers.findIndex((h) => h.includes('PROGRES 1') || h.includes('PROGRESS 1'));
      const idxP2 = headers.findIndex((h) => h.includes('PROGRES 2') || h.includes('PROGRESS 2'));
      const idxP3 = headers.findIndex((h) => h.includes('PROGRES 3') || h.includes('PROGRESS 3'));
      const idxEval = headers.findIndex((h) => h.includes('EVALUASI'));
      const idxTerm = headers.findIndex((h) => h.includes('TERMINATED'));

      for (let r = tableHeaderIdx + 1; r < aoa.length; r++) {
        const row = aoa[r];
        if (!Array.isArray(row) || row.every((c) => String(c ?? '').trim() === '')) continue;
        const rawTerm = idxTerm !== -1 ? String(row[idxTerm] ?? '').trim() : '';
        const isDone = rawTerm.startsWith('[SELESAI]') || rawTerm.toLowerCase() === 'done' || rawTerm.toLowerCase() === 'true';
        const cleanTermNote = rawTerm.replace(/^\[SELESAI\]\s*/i, '');

        parsedRows.push({
          job: idxJob !== -1 ? String(row[idxJob] ?? '') : '',
          progres1: idxP1 !== -1 ? String(row[idxP1] ?? '') : '',
          progres2: idxP2 !== -1 ? String(row[idxP2] ?? '') : '',
          progres3: idxP3 !== -1 ? String(row[idxP3] ?? '') : '',
          evaluasi: idxEval !== -1 ? String(row[idxEval] ?? '') : '',
          terminatedDone: isDone,
          terminatedNote: cleanTermNote
        });
      }
    } else {
      // Fallback: jika file spreadsheet tidak punya header standar, anggap kolom B..G atau A..F adalah data tabel
      aoa.forEach((row) => {
        if (!Array.isArray(row) || row.every((c) => String(c ?? '').trim() === '')) return;
        const hasNoCol = /^\d+$/.test(String(row[0] ?? '').trim());
        const offset = hasNoCol ? 1 : 0;
        parsedRows.push({
          job: String(row[offset] ?? ''),
          progres1: String(row[offset + 1] ?? ''),
          progres2: String(row[offset + 2] ?? ''),
          progres3: String(row[offset + 3] ?? ''),
          evaluasi: String(row[offset + 4] ?? ''),
          terminatedDone: false,
          terminatedNote: String(row[offset + 5] ?? '')
        });
      });
    }

    while (parsedRows.length < DEFAULT_ROW_COUNT) {
      parsedRows.push(createEmptyRow());
    }
    nextState.rows = parsedRows;

    state = nextState;
    renderAll();
    persistState();
  }

  importInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext === 'csv') {
        const text = await file.text();
        applyImportedMatrix(parseCsvText(text));
      } else {
        if (typeof XLSX === 'undefined') {
          alert('Library Excel (SheetJS) belum termuat. Silakan import dalam format .csv jika sedang offline.');
          return;
        }
        const buffer = await file.arrayBuffer();
        const wb = XLSX.read(buffer, { type: 'array' });
        const firstSheet = wb.Sheets[wb.SheetNames[0]];
        const aoa = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '' });
        applyImportedMatrix(aoa);
      }
    } catch (err) {
      alert('Gagal membaca file spreadsheet: ' + (err?.message || err));
    } finally {
      importInput.value = '';
    }
  });

  // === AUTH & CLOUD SYNC (SUPABASE POSTGRESQL) ===
  function showAuthMessage(el, text, isError) {
    if (!el) return;
    el.textContent = text;
    el.hidden = !text;
    el.classList.toggle('is-error', Boolean(isError));
    el.classList.toggle('is-ok', !isError && Boolean(text));
  }

  function setEditingLocked(isGuestMode) {
    document.body.classList.remove('is-auth-locked');
    if (authLockBanner) {
      authLockBanner.hidden = !isGuestMode;
    }
  }

  function updateProfileLinkLabel() {
    if (!btnProfileLink) return;
    let displayName = '';
    if (currentUser?.user_metadata?.full_name) {
      displayName = currentUser.user_metadata.full_name;
      try {
        const cached = JSON.parse(localStorage.getItem('pangs_profile_v1') || '{}');
        localStorage.setItem('pangs_profile_v1', JSON.stringify({ ...cached, ...currentUser.user_metadata }));
      } catch {
        // abaikan
      }
    } else {
      try {
        const cached = JSON.parse(localStorage.getItem('pangs_profile_v1') || '{}');
        displayName = cached.full_name || '';
      } catch {
        displayName = '';
      }
    }
    btnProfileLink.textContent = displayName ? `Profil: ${displayName}` : 'Profil';
  }

  function updateAuthUI() {
    updateProfileLinkLabel();
    if (!btnAuthOpen) return;
    if (currentUser) {
      btnAuthOpen.textContent = currentUser.email ? `Cloud: ${currentUser.email.split('@')[0]}` : 'Akun Cloud';
    } else {
      btnAuthOpen.textContent = 'Login / Daftar';
    }

    if (authConfigWarning) authConfigWarning.hidden = isSupabaseConfigured;
    if (authForm) authForm.hidden = !isSupabaseConfigured || Boolean(currentUser);
    if (authLoggedInPanel) authLoggedInPanel.hidden = !isSupabaseConfigured || !currentUser;
    if (authUserEmail && currentUser) {
      authUserEmail.textContent = currentUser.email || currentUser.id;
    }
    setEditingLocked(isSupabaseConfigured && !currentUser);
  }

  if (btnAuthOpen && authDialog) {
    btnAuthOpen.addEventListener('click', () => {
      if (isSupabaseConfigured && !currentUser) {
        window.location.href = 'pages/Auth.html';
        return;
      }
      showAuthMessage(authMessage, '', false);
      showAuthMessage(authSyncMessage, '', false);
      updateAuthUI();
      authDialog.showModal();
    });
  }

  if (btnAuthClose && authDialog) {
    btnAuthClose.addEventListener('click', () => authDialog.close());
  }

  if (authForm && supabaseClient) {
    authForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      showAuthMessage(authMessage, 'Sedang masuk...', false);
      const { error } = await supabaseClient.auth.signInWithPassword({
        email: authEmailInput.value.trim(),
        password: authPasswordInput.value
      });
      if (error) {
        showAuthMessage(authMessage, error.message, true);
      } else {
        showAuthMessage(authMessage, 'Berhasil masuk!', false);
        authForm.reset();
        authDialog.close();
      }
    });
  }

  if (btnAuthSignup && supabaseClient) {
    btnAuthSignup.addEventListener('click', async () => {
      const email = authEmailInput.value.trim();
      const password = authPasswordInput.value;
      if (!email || password.length < 6) {
        showAuthMessage(authMessage, 'Masukkan email valid dan password minimal 6 karakter.', true);
        return;
      }
      showAuthMessage(authMessage, 'Mendaftarkan akun...', false);
      const { data, error } = await supabaseClient.auth.signUp({ email, password });
      if (error) {
        showAuthMessage(authMessage, error.message, true);
      } else if (data.user && !data.session) {
        showAuthMessage(authMessage, 'Akun dibuat! Cek email untuk konfirmasi, lalu login.', false);
      } else {
        showAuthMessage(authMessage, 'Akun dibuat dan langsung masuk!', false);
        authForm.reset();
        authDialog.close();
      }
    });
  }

  if (btnAuthLogout && supabaseClient) {
    btnAuthLogout.addEventListener('click', async () => {
      await supabaseClient.auth.signOut();
      showAuthMessage(authSyncMessage, '', false);
      authDialog.close();
    });
  }

  if (btnSyncLocal && supabaseClient) {
    btnSyncLocal.addEventListener('click', async () => {
      if (!currentUser) return;
      const payloads = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith(STORAGE_PREFIX)) continue;
        const sheetKey = k.slice(STORAGE_PREFIX.length);
        let viewType = 'daily';
        if (sheetKey.startsWith('week::')) viewType = 'weekly';
        else if (sheetKey.startsWith('month::')) viewType = 'monthly';
        else if (sheetKey.startsWith('cal::')) viewType = 'calendar';
        try {
          const parsed = JSON.parse(localStorage.getItem(k));
          if (parsed && typeof parsed === 'object' && hasSheetContent(parsed)) {
            payloads.push({
              user_id: currentUser.id,
              view_type: viewType,
              sheet_key: sheetKey,
              data: parsed,
              updated_at: new Date().toISOString()
            });
          } else {
            localStorage.removeItem(k);
          }
        } catch {
          // Abaikan key lokal yang rusak
        }
      }

      if (payloads.length === 0) {
        showAuthMessage(authSyncMessage, 'Tidak ada data lokal yang perlu diupload.', false);
        return;
      }

      showAuthMessage(authSyncMessage, `Mengupload ${payloads.length} lembar kerja...`, false);
      const { error } = await supabaseClient
        .from('planner_sheets')
        .upsert(payloads, { onConflict: 'user_id,sheet_key' });
      if (error) {
        showAuthMessage(authSyncMessage, `Gagal upload: ${error.message}`, true);
      } else {
        showAuthMessage(authSyncMessage, `${payloads.length} lembar kerja berhasil disinkronkan ke PostgreSQL!`, false);
      }
    });
  }

  async function initApp() {
    const params = new URLSearchParams(window.location.search);
    const qView = params.get('view');
    const qDate = params.get('date');
    if (qView && ['daily', 'weekly', 'monthly', 'calendar'].includes(qView)) {
      currentView = qView;
    }
    if (qDate && /^\d{4}-\d{2}-\d{2}$/.test(qDate)) {
      currentDateKey = qDate;
    }

    updateAuthUI();
    if (supabaseClient) {
      const { data } = await supabaseClient.auth.getSession();
      currentUser = data?.session?.user || null;
      updateAuthUI();

      supabaseClient.auth.onAuthStateChange((_event, session) => {
        currentUser = session?.user || null;
        updateAuthUI();
        loadState(currentDateKey);
      });
    }
    await loadState(currentDateKey);
  }

  // Inisialisasi saat halaman dibuka
  initApp();
})();
