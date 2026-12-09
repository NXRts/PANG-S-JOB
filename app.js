(() => {
  'use strict';

  const STORAGE_PREFIX = 'pangs_job_planner_v1::';
  const DEFAULT_ROW_COUNT = 10;

  const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const MONTHS_ID = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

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

  const btnAddRow = document.getElementById('btn-add-row');
  const importInput = document.getElementById('import-file-input');
  const btnExportXlsx = document.getElementById('btn-export-xlsx');
  const btnExportCsv = document.getElementById('btn-export-csv');
  const btnPrint = document.getElementById('btn-print');
  const btnClear = document.getElementById('btn-clear');

  const resetDialog = document.getElementById('confirm-reset-dialog');
  const resetDateLabel = document.getElementById('reset-date-label');

  let currentDateKey = getTodayLocalISO();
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

  function createEmptyRow() {
    return {
      job: '',
      progres1: '',
      progres2: '',
      progres3: '',
      evaluasi: '',
      terminatedDone: false,
      terminatedNote: ''
    };
  }

  function createEmptyState(isoDate) {
    const meta = parseISODateMeta(isoDate);
    return {
      meta,
      wishlistNote: '',
      wishlist: Array(10).fill(''),
      rows: Array.from({ length: DEFAULT_ROW_COUNT }, createEmptyRow)
    };
  }

  function loadState(isoDate) {
    currentDateKey = isoDate;
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + isoDate);
      if (raw) {
        const parsed = JSON.parse(raw);
        const base = createEmptyState(isoDate);
        state = {
          meta: { ...base.meta, ...(parsed.meta || {}) },
          wishlistNote: parsed.wishlistNote || '',
          wishlist: Array.from({ length: 10 }, (_, i) => (parsed.wishlist && parsed.wishlist[i]) || ''),
          rows: Array.isArray(parsed.rows) && parsed.rows.length > 0
            ? parsed.rows.map((r) => ({ ...createEmptyRow(), ...r }))
            : base.rows
        };
      } else {
        state = createEmptyState(isoDate);
      }
    } catch {
      state = createEmptyState(isoDate);
    }
    renderAll();
  }

  function persistState() {
    try {
      localStorage.setItem(STORAGE_PREFIX + currentDateKey, JSON.stringify(state));
      setSaveBadge('Tersimpan di LocalStorage', false);
    } catch {
      setSaveBadge('Gagal menyimpan (penyimpanan penuh)', true);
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

    renderRows();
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

      // Kolom teks
      const textFields = [
        { key: 'job', label: "PANG'S JOB" },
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
    renderRows();
    scheduleSave();
  });

  btnPrint.addEventListener('click', () => {
    window.print();
  });

  // Reset Dialog (Native <dialog>)
  btnClear.addEventListener('click', () => {
    resetDateLabel.textContent = currentDateKey;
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
    aoa.push(['NO', "PANG'S JOB", 'PROGRES 1', 'PROGRES 2', 'PROGRES 3', 'EVALUASI', 'TERMINATED']);

    state.rows.forEach((row, idx) => {
      const termText = row.terminatedDone
        ? (row.terminatedNote ? `[SELESAI] ${row.terminatedNote}` : '[SELESAI]')
        : row.terminatedNote;
      aoa.push([
        idx + 1,
        row.job,
        row.progres1,
        row.progres2,
        row.progres3,
        row.evaluasi,
        termText
      ]);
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
    XLSX.writeFile(wb, `pangs-job-${currentDateKey}.xlsx`);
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
    a.download = `pangs-job-${currentDateKey}.csv`;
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

  // Inisialisasi saat halaman dibuka
  loadState(currentDateKey);
})();
