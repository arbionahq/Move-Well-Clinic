const MW = {
  zone: 'Europe/Tirane',
  specialists: ['Elira Hoxha', 'Ardit Kola', 'Sara Dervishi'],
  times: ['09:00', '10:30', '12:00', '14:00', '15:30', '17:00'],
  services: ['Konsultë', 'Fizioterapi', 'Terapi manuale', 'Rehabilitim sportiv', 'Vlerësim postural'],
  bookings: ['ID', 'Date', 'Time', 'Specialist', 'Status', 'Patient Name', 'Phone', 'Notes', 'Service', 'WhatsApp Message', 'WhatsApp Reminder', 'PRICE'],
  blocks: ['Block ID', 'Date', 'Time', 'Specialist', 'Active', 'Reason']
};
function output(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }
function fail(code) { throw new Error(code); }
function text(value) { return String(value == null ? '' : value).trim(); }
function plain(value) { const s = text(value); return /^[=+\-@\t\r\n]/.test(s) ? "'" + s : s; }
function book() { const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'); if (!id) fail('configuration'); return SpreadsheetApp.openById(id); }
function locked(work) { const lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) fail('connection'); try { return work(); } finally { lock.releaseLock(); } }
function validDate(date) { if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false; const d = new Date(date + 'T12:00:00Z'); return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date; }
function normalizeDate(raw) {
  if (raw instanceof Date && !isNaN(raw.getTime())) return Utilities.formatDate(raw, MW.zone, 'yyyy-MM-dd');
  const s = text(raw); const match = s.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
  return match ? match[3] + '-' + match[2].padStart(2, '0') + '-' + match[1].padStart(2, '0') : s;
}
function normalizeTime(raw) {
  if (raw instanceof Date && !isNaN(raw.getTime())) return Utilities.formatDate(raw, MW.zone, 'HH:mm');
  if (typeof raw === 'number' && raw >= 0 && raw < 1) { const n = Math.round(raw * 1440); return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); }
  const s = text(raw); const m = s.match(/^(\d{1,2}):(\d{2})(?::00)?$/); return m ? m[1].padStart(2, '0') + ':' + m[2] : s;
}
function future(date, time) { const now = Utilities.formatDate(new Date(), MW.zone, 'yyyy-MM-dd HH:mm'); return date >= now.slice(0, 10) && date <= Utilities.formatDate(new Date(Date.now() + 90 * 86400000), MW.zone, 'yyyy-MM-dd') && date + ' ' + time > now; }
function headers(sheet) { if (!sheet) fail('configuration'); const names = sheet.getRange(1, 1, 1, Math.max(1, sheet.getLastColumn())).getDisplayValues()[0].map(text); if (names.filter(Boolean).some((n, i, a) => a.indexOf(n) !== i)) fail('configuration'); return names; }
function recoverService(notes) {
  const aliases = { consultation: 'Konsultë', physiotherapy: 'Fizioterapi', manual: 'Terapi manuale', sports: 'Rehabilitim sportiv', postural: 'Vlerësim postural' };
  const match = text(notes).match(/(?:Service|Shërbimi):\s*([^;\n]+)/i); if (!match) return '';
  const value = match[1].trim(); return MW.services.indexOf(value) >= 0 ? value : aliases[value.toLowerCase()] || '';
}
function setFields(sheet, row, values) { const names = headers(sheet); Object.keys(values).forEach(key => { const col = names.indexOf(key); if (col < 0) fail('configuration'); const range = sheet.getRange(row, col + 1); if (key === 'Date' && validDate(text(values[key]))) range.setNumberFormat('yyyy-mm-dd').setValue(new Date(text(values[key]) + 'T12:00:00Z')); else range.setNumberFormat('@').setValue(plain(values[key])); }); SpreadsheetApp.flush(); }
function rawRows(sheet, required) {
  const names = headers(sheet); if (required.some(n => names.indexOf(n) < 0)) fail('configuration');
  if (sheet.getLastRow() < 2) return [];
  const range = sheet.getRange(2, 1, sheet.getLastRow() - 1, names.length); const raw = range.getValues(); const display = range.getDisplayValues();
  return raw.map((cells, i) => {
    const values = {}; names.forEach((name, j) => { if (name) values[name] = name === 'Date' ? normalizeDate(cells[j]) : name === 'Time' ? normalizeTime(cells[j]) : text(display[i][j]); });
    return { values, row: i + 2 };
  }).filter(r => Object.values(r.values).some(Boolean));
}
function whatsapp(values, reminder) {
  const phone = text(values.Phone).replace(/[\s()-]/g, ''); if (!/^\+[1-9][0-9]{6,14}$/.test(phone)) return '';
  const status = text(values.Status).toLowerCase();
  if (!validDate(text(values.Date)) || MW.times.indexOf(text(values.Time)) < 0 || MW.specialists.indexOf(text(values.Specialist)) < 0 || text(values['Patient Name']).length < 2 || ['pending', 'confirmed', 'cancelled'].indexOf(status) < 0 || (reminder && status !== 'confirmed')) return '';
  const prefix = reminder ? 'Rikujtim për takimin' : status === 'cancelled' ? 'Takimi është anuluar' : status === 'confirmed' ? 'Takimi është konfirmuar' : 'Kërkesa për takim është në pritje; nuk është konfirmuar';
  const message = prefix + ': MoveWell — ' + text(values['Patient Name']) + ', ' + text(values.Service) + ', ' + text(values.Specialist) + ', ' + text(values.Date) + ' ' + text(values.Time) + ' (Europe/Tirane).';
  return 'https://wa.me/' + phone.slice(1) + '?text=' + encodeURIComponent(message);
}
function fillMissingIds(sheet) {
  const idField = sheet.getName() === 'Blocks' ? 'Block ID' : 'ID';
  rawRows(sheet, [idField]).forEach(r => {
    if (!r.values[idField]) setFields(sheet, r.row, { [idField]: Utilities.getUuid() });
  });
}
function maintain(sheet, required) {
  fillMissingIds(sheet);
  const rows = rawRows(sheet, required); const idField = sheet.getName() === 'Blocks' ? 'Block ID' : 'ID';
  rows.forEach(r => {
    const v = r.values;
    if (idField === 'ID') {
      if (Object.prototype.hasOwnProperty.call(v, 'Service') && !v.Service) { const recovered = recoverService(v.Notes); if (recovered) { v.Service = recovered; setFields(sheet, r.row, { Service: recovered }); } }
      ['WhatsApp Message', 'WhatsApp Reminder'].forEach((key, i) => {
        if (!Object.prototype.hasOwnProperty.call(v, key)) return;
        try {
          const cell = sheet.getRange(r.row, headers(sheet).indexOf(key) + 1);
          const rich = cell.getRichTextValue(); const oldLink = rich && rich.getLinkUrl();
          const managed = /^https:\/\/wa\.me\//.test(v[key]) || (/^WhatsApp · (Mesazh|Konfirmim|Anulim|Rikujtim)$/.test(v[key]) && /^https:\/\/wa\.me\//.test(oldLink || ''));
          if (v[key] && !managed) return;
          const link = whatsapp(v, i === 1);
          if (!link) { if (managed) cell.setValue(''); return; }
          const status = text(v.Status).toLowerCase(); const label = 'WhatsApp · ' + (i === 1 ? 'Rikujtim' : status === 'confirmed' ? 'Konfirmim' : status === 'cancelled' ? 'Anulim' : 'Mesazh');
          if (v[key] === label && oldLink === link) return;
          if (/^https:\/\/wa\.me\//.test(v[key])) {
            const ss = sheet.getParent(); const marker = 'MW_LINK_BACKUP_' + sheet.getSheetId(); const props = PropertiesService.getScriptProperties();
            if (!props.getProperty(marker)) { sheet.copyTo(ss).setName('MoveWell_links_backup_' + Utilities.getUuid().slice(0, 8)); props.setProperty(marker, 'done'); }
          }
          cell.setRichTextValue(SpreadsheetApp.newRichTextValue().setText(label).setLinkUrl(link).build());
        } catch (_) { /* Optional links must not block booking or ID processing. */ }
      });
    }
  });
  return rows;
}
function revision(value) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify(value)).map(b => ('0' + ((b + 256) % 256).toString(16)).slice(-2)).join(''); }
function readData() {
  const ss = book(); const bookings = []; const blocks = []; const issues = []; const unsafe = [];
  [['MoveWell', MW.bookings], ['Blocks', MW.blocks]].forEach(pair => {
    const seen = {};
    maintain(ss.getSheetByName(pair[0]), pair[1]).forEach(r => {
      const v = r.values; const isBooking = pair[0] === 'MoveWell';
      const b = isBooking ? { id: v.ID, date: v.Date, time: v.Time, specialist: v.Specialist, status: ({ pending: 'Pending', confirmed: 'Confirmed', cancelled: 'Cancelled' })[text(v.Status).toLowerCase()] || v.Status, name: v['Patient Name'], phone: text(v.Phone).replace(/[\s()-]/g, ''), notes: v.Notes, service: v.Service, price: v.PRICE || '', row: r.row } : { id: v['Block ID'], date: v.Date, time: v.Time, specialist: v.Specialist, active: text(v.Active).toLowerCase() === 'true', reason: v.Reason, row: r.row };
      const fields = [];
      if (!validDate(b.date)) fields.push('Date');
      if (MW.times.indexOf(b.time) < 0 && !( !isBooking && b.time === 'ALL')) fields.push('Time');
      if (MW.specialists.indexOf(b.specialist) < 0) fields.push('Specialist');
      if (isBooking) { if (['Pending', 'Confirmed', 'Cancelled'].indexOf(b.status) < 0) fields.push('Status'); if (b.name.length < 2 || b.name.length > 100) fields.push('Patient Name'); if (!/^\+?[0-9]{7,15}$/.test(b.phone)) fields.push('Phone'); if (b.service && MW.services.indexOf(b.service) < 0) fields.push('Service'); }
      else if (['true', 'false'].indexOf(text(v.Active).toLowerCase()) < 0) fields.push('Active');
      fields.forEach(field => issues.push({ tab: pair[0], row: r.row, field, code: 'invalid' }));
      if (seen[b.id]) issues.push({ tab: pair[0], row: r.row, field: isBooking ? 'ID' : 'Block ID', code: 'duplicate' });
      if ((fields.length || seen[b.id]) && (isBooking ? b.status !== 'Cancelled' : text(v.Active).toLowerCase() !== 'false')) unsafe.push(b);
      seen[b.id] = true; b.revision = revision(b);
      if (!fields.length) (isBooking ? bookings : blocks).push(b);
    });
  });
  bookings.forEach(b => { if (b.status !== 'Cancelled' && (bookings.some(o => o.row !== b.row && o.status !== 'Cancelled' && o.date === b.date && o.time === b.time && o.specialist === b.specialist) || blocks.some(o => o.active && o.date === b.date && o.specialist === b.specialist && (o.time === 'ALL' || o.time === b.time)))) issues.push({ tab: 'MoveWell', row: b.row, field: 'Date / Time / Specialist', code: 'conflict' }); });
  blocks.forEach(b => { if (b.active && (blocks.some(o => o.row !== b.row && o.active && o.date === b.date && o.specialist === b.specialist && (o.time === 'ALL' || b.time === 'ALL' || o.time === b.time)) || bookings.some(o => o.status !== 'Cancelled' && o.date === b.date && o.specialist === b.specialist && (b.time === 'ALL' || o.time === b.time)))) issues.push({ tab: 'Blocks', row: b.row, field: 'Date / Time / Specialist', code: 'conflict' }); });
  return { bookings, blocks, issues, unsafe };
}
function free(data, date, specialist, excluding) {
  if (!validDate(date) || MW.specialists.indexOf(specialist) < 0) fail('invalid');
  if (data.unsafe.some(r => (!validDate(r.date) || r.date === date) && (MW.specialists.indexOf(r.specialist) < 0 || r.specialist === specialist))) fail('availability');
  return MW.times.filter(time => future(date, time) && !data.bookings.some(b => b.id !== excluding && b.status !== 'Cancelled' && b.date === date && b.specialist === specialist && b.time === time) && !data.blocks.some(b => b.active && b.date === date && b.specialist === specialist && (b.time === 'ALL' || b.time === time)));
}
function authorized(password) {
  const expected = PropertiesService.getScriptProperties().getProperty('STAFF_PASSWORD');
  if (!expected || expected.length < 16 || expected.length > 200 || typeof password !== 'string' || password.length > 200) fail('unauthorized');
  const a = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, password); const b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, expected); let diff = 0; for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]; if (diff) fail('unauthorized');
}
function receptionData(data) { return { ok: true, bookings: data.bookings, blocks: data.blocks, issues: data.issues }; }
function treatmentPrice(service) { return MW.services.indexOf(service) < 0 ? '' : service === MW.services[0] ? '2000 lekë / 20 EUR' : '3000 lekë / 30 EUR'; }
function saveBooking(b) { setFields(book().getSheetByName('MoveWell'), b.row, { ID: b.id, Date: b.date, Time: b.time, Specialist: b.specialist, Status: b.status, 'Patient Name': b.name, Phone: b.phone, Notes: b.notes, Service: b.service, PRICE: b.price || '' }); }
function addBooking(v, data, publicBooking) {
  const b = { id: text(v.id), date: text(v.date), time: text(v.time), specialist: text(v.specialist), name: text(v.name), phone: text(v.phone).replace(/[\s()-]/g, ''), service: text(v.service), notes: publicBooking ? text(v.message) : text(v.notes), status: publicBooking ? 'Pending' : text(v.status) };
  if (!/^[0-9a-f-]{36}$/i.test(b.id) || !validDate(b.date) || MW.times.indexOf(b.time) < 0 || MW.specialists.indexOf(b.specialist) < 0 || MW.services.indexOf(b.service) < 0 || b.name.length < 2 || b.name.length > 100 || !/^\+[1-9][0-9]{6,14}$/.test(b.phone) || (publicBooking && typeof v.message !== 'undefined' && typeof v.message !== 'string') || b.notes.length > (publicBooking ? 300 : 200) || ['Pending', 'Confirmed'].indexOf(b.status) < 0 || v.permission !== true) fail('invalid');
  const existing = data.bookings.filter(r => r.id === b.id);
  if (existing.length) { if (existing.length !== 1 || ['date', 'time', 'specialist', 'name', 'phone', 'service', 'notes'].some(key => existing[0][key] !== b[key])) fail('invalid'); return; }
  if (rawRows(book().getSheetByName('MoveWell'), MW.bookings).some(r => r.values.ID === b.id)) fail('invalid');
  if (free(data, b.date, b.specialist).indexOf(b.time) < 0) fail('unavailable');
  b.price = treatmentPrice(b.service); b.row = Math.max(2, book().getSheetByName('MoveWell').getLastRow() + 1); saveBooking(b);
}
function reception(p, data) {
  if (p.action === 'list') return receptionData(data);
  if (p.action === 'addAppointment') { addBooking(p, data, false); return receptionData(readData()); }
  if (p.action === 'availability') { const matches = data.bookings.filter(b => b.id === p.id); if (matches.length !== 1) fail('invalid'); return { ok: true, times: free(data, text(p.date), text(p.specialist), p.id) }; }
  if (['confirm', 'cancel', 'reschedule', 'editService'].indexOf(p.action) >= 0) {
    const matches = data.bookings.filter(b => b.id === p.id); if (matches.length !== 1) fail('invalid'); const b = matches[0];
    if (p.revision !== b.revision) fail('stale');
    if (p.action === 'cancel') b.status = 'Cancelled';
    else if (p.action === 'editService') { if (MW.services.indexOf(p.service) < 0) fail('invalid'); b.service = p.service; b.price = treatmentPrice(b.service); }
    else { if (b.status === 'Cancelled') fail('invalid'); if (p.action === 'reschedule') { b.date = text(p.date); b.time = text(p.time); b.specialist = text(p.specialist); } if (free(data, b.date, b.specialist, b.id).indexOf(b.time) < 0) fail('unavailable'); if (p.action === 'confirm') b.status = 'Confirmed'; }
    saveBooking(b);
  } else if (p.action === 'addBlock') {
    if (!text(p.id) || !validDate(p.date) || MW.specialists.indexOf(p.specialist) < 0 || (MW.times.indexOf(p.time) < 0 && p.time !== 'ALL') || !future(p.date, p.time === 'ALL' ? '17:00' : p.time) || text(p.reason).length > 200) fail('invalid');
    const matches = data.blocks.filter(b => b.id === p.id); if (matches.length) { if (matches.length !== 1 || ['date', 'time', 'specialist', 'reason'].some(k => matches[0][k] !== text(p[k]))) fail('invalid'); return receptionData(data); }
    if (rawRows(book().getSheetByName('Blocks'), MW.blocks).some(r => r.values['Block ID'] === p.id)) fail('invalid');
    if ((p.time === 'ALL' ? MW.times.filter(t => future(p.date, t)) : [p.time]).some(t => free(data, p.date, p.specialist).indexOf(t) < 0)) fail('unavailable');
    setFields(book().getSheetByName('Blocks'), Math.max(2, book().getSheetByName('Blocks').getLastRow() + 1), { 'Block ID': p.id, Date: p.date, Time: p.time, Specialist: p.specialist, Active: 'true', Reason: text(p.reason) });
  } else if (p.action === 'toggleBlock') {
    const matches = data.blocks.filter(b => b.id === p.id); if (matches.length !== 1 || typeof p.active !== 'boolean') fail('invalid'); const b = matches[0]; if (b.revision !== p.revision) fail('stale');
    if (p.active && !b.active) { const other = Object.assign({}, data, { blocks: data.blocks.filter(r => r.id !== b.id) }); if (!future(b.date, b.time === 'ALL' ? '17:00' : b.time) || (b.time === 'ALL' ? MW.times.filter(t => future(b.date, t)) : [b.time]).some(t => free(other, b.date, b.specialist).indexOf(t) < 0)) fail('unavailable'); }
    setFields(book().getSheetByName('Blocks'), b.row, { Active: String(p.active) });
  } else fail('invalid');
  return receptionData(readData());
}
function doGet(e) { try { return locked(() => { const p = e.parameter || {}; return output({ ok: true, times: free(readData(), text(p.date), text(p.specialist)) }); }); } catch (_) { return output({ ok: false, error: 'availability' }); } }
function doPost(e) {
  try { const raw = e.postData && e.postData.contents; if (!raw || raw.length > 8192) fail('invalid'); const p = JSON.parse(raw); if (!p || Array.isArray(p) || typeof p !== 'object') fail('invalid'); if (p.action !== 'book') authorized(p.password);
    return locked(() => { const data = readData(); if (p.action === 'book') { addBooking(Object.assign({}, p.values, { id: p.id }), data, true); readData(); return output({ ok: true, id: p.id }); } return output(reception(p, data)); });
  } catch (e) { return output({ ok: false, error: ['invalid', 'unauthorized', 'unavailable', 'stale', 'availability'].indexOf(e.message) >= 0 ? e.message : 'connection' }); }
}
function onEdit(e) { if (!e || !e.range) return; const sheet = e.range.getSheet(); if (['MoveWell', 'Blocks'].indexOf(sheet.getName()) < 0) return; locked(() => { maintain(sheet, [sheet.getName() === 'MoveWell' ? 'ID' : 'Block ID']); if (sheet.getName() === 'MoveWell' && typeof e.range.getRow === 'function' && headers(sheet).indexOf('PRICE') >= 0) { const start = Math.max(2, e.range.getRow()); const end = e.range.getRow() + e.range.getNumRows() - 1; rawRows(sheet, ['Service', 'PRICE']).filter(r => r.row >= start && r.row <= end).forEach(r => { const price = treatmentPrice(r.values.Service); if (price && !r.values.PRICE) setFields(sheet, r.row, { PRICE: price }); }); } }); }
function consolidateServiceColumns(sheet, ss) {
  const width = sheet.getLastColumn();
  const names = sheet.getRange(1, 1, 1, width).getDisplayValues()[0].map(text);
  const count = Math.max(0, sheet.getLastRow() - 1);
  const values = count ? sheet.getRange(2, 1, count, width).getDisplayValues() : [];
  const candidates = names.map((name, column) => ({ name, column })).filter(item => {
    if (/^(Service|Shërbimi)$/i.test(item.name)) return true;
    if (item.name) return false;
    const entries = values.map(row => text(row[item.column])).filter(Boolean);
    return entries.length > 0 && entries.every(value => MW.services.indexOf(value) >= 0);
  }).map(item => item.column);
  if (!candidates.length || (candidates.length === 1 && names[candidates[0]] === 'Service')) return;
  sheet.copyTo(ss).setName('MoveWell_services_backup_' + Utilities.formatDate(new Date(), MW.zone, 'yyyyMMdd_HHmmss') + '_' + Utilities.getUuid().slice(0, 6));
  const keep = candidates[0];
  values.forEach((row, index) => {
    const selected = candidates.map(column => text(row[column])).find(Boolean) || '';
    sheet.getRange(index + 2, keep + 1).setNumberFormat('@').setValue(plain(selected));
  });
  sheet.getRange(1, keep + 1).setValue('Service');
  candidates.slice(1).sort((a, b) => b - a).forEach(column => sheet.deleteColumn(column + 1));
}
function setupMoveWell() {
  locked(() => {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) throw new Error('Hap Apps Script nga spreadsheet-i / Open Apps Script from the spreadsheet.');
    const properties = PropertiesService.getScriptProperties(); const configured = properties.getProperty('SPREADSHEET_ID');
    if (configured && configured !== ss.getId()) throw new Error('SPREADSHEET_ID nuk përputhet me spreadsheet-in e lidhur / SPREADSHEET_ID conflicts with the bound spreadsheet.');
    if (!configured) properties.setProperty('SPREADSHEET_ID', ss.getId());
    ss.setSpreadsheetTimeZone(MW.zone);
    [['MoveWell', MW.bookings], ['Blocks', MW.blocks]].forEach(pair => {
      let sheet = ss.getSheetByName(pair[0]); if (!sheet) sheet = ss.insertSheet(pair[0]);
      if (pair[0] === 'MoveWell' && sheet.getLastRow()) consolidateServiceColumns(sheet, ss);
      const names = sheet.getLastRow() ? headers(sheet) : []; const missing = pair[1].filter(n => names.indexOf(n) < 0);
      if (missing.length && sheet.getLastRow() > 0) sheet.copyTo(ss).setName(pair[0] + '_backup_' + Utilities.formatDate(new Date(), MW.zone, 'yyyyMMdd_HHmmss') + '_' + Utilities.getUuid().slice(0, 6));
      missing.forEach(name => { names.push(name); sheet.getRange(1, names.length).setValue(name); });
      sheet.setFrozenRows(1); sheet.getRange(1, 1, 1, names.length).setFontWeight('bold').setBackground('#edf1e6');
      const range = name => sheet.getRange(2, names.indexOf(name) + 1, sheet.getMaxRows() - 1);
      const dropdown = (name, values) => range(name).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(values, true).setAllowInvalid(false).build());
      dropdown('Specialist', MW.specialists); dropdown('Time', pair[0] === 'Blocks' ? MW.times.concat(['ALL']) : MW.times);
      if (sheet.getLastRow() > 1) {
        const dates = sheet.getRange(2, names.indexOf('Date') + 1, sheet.getLastRow() - 1).getValues();
        const conversions = dates.map((row, index) => ({ value: row[0], row: index + 2 })).filter(item => typeof item.value === 'string' && validDate(item.value));
        if (conversions.length) sheet.copyTo(ss).setName(pair[0] + '_dates_backup_' + Utilities.getUuid().slice(0, 8));
        conversions.forEach(item => setFields(sheet, item.row, { Date: item.value }));
      }
      range('Date').setNumberFormat('yyyy-mm-dd').setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build());
      if (pair[0] === 'MoveWell') { dropdown('Status', ['Pending', 'Confirmed', 'Cancelled']); dropdown('Service', MW.services); range('Phone').setNumberFormat('@'); range('ID').setNumberFormat('@'); }
      else { dropdown('Active', ['true', 'false']); range('Block ID').setNumberFormat('@'); }
      maintain(sheet, pair[1]); sheet.autoResizeColumns(1, names.length);
    }); SpreadsheetApp.flush();
  });
}
function workspaceColumn(index) { let value = index + 1; let label = ''; while (value) { value--; label = String.fromCharCode(65 + value % 26) + label; value = Math.floor(value / 26); } return label; }
function workspaceReference(sheet, name) { const index = headers(sheet).indexOf(name); if (index < 0) throw new Error('Mungon kolona / Missing column: ' + sheet.getName() + ' · ' + name + '. Run setupMoveWell.'); const column = workspaceColumn(index); return "'" + sheet.getName() + "'!" + column + '2:' + column; }
function workspaceDates(reference) {
  return 'MAP(' + reference + ',LAMBDA(value,IF(value="","",IF(ISNUMBER(value),INT(value),IFERROR(DATEVALUE(IF(REGEXMATCH(TO_TEXT(value),"^\\d{1,2}[/.]\\d{1,2}[/.]\\d{4}$"),REGEXREPLACE(TO_TEXT(value),"^(\\d{1,2})[/.](\\d{1,2})[/.](\\d{4})$","$3-$2-$1"),TO_TEXT(value))),"")))))';
}
function workspaceBookings(sheet, details) {
  const ref = name => workspaceReference(sheet, name);
  const date = workspaceDates(ref('Date'));
  const time = 'MAP(' + ref('Time') + ',LAMBDA(value,IF(value="","",IF(ISNUMBER(value),TEXT(value,"hh:mm"),IF(REGEXMATCH(TO_TEXT(value),"^\\d{1,2}:\\d{2}(:00)?$"),IFERROR(TEXT(TIMEVALUE(TO_TEXT(value)),"hh:mm"),""),"")))))';
  const specialistPattern = '^(' + MW.specialists.join('|') + ")$"; const servicePattern = '^(' + MW.services.join('|') + ")$"; const timePattern = '^(' + MW.times.join('|') + ")$";
  return '=LET(dateValues,' + date + ',timeValues,' + time + ',people,' + ref('Specialist') + ',statuses,ARRAYFORMULA(LOWER(TRIM(' + ref('Status') + '))),patients,' + ref('Patient Name') + ',phones,' + ref('Phone') + ',services,' + ref('Service') + ',notes,' + ref('Notes') + ',ids,' + ref('ID') + ',invalid,MAP(dateValues,timeValues,people,statuses,patients,phones,services,notes,ids,' + ref('Date') + ',LAMBDA(day,slot,person,state,patient,phone,service,note,identifier,originalDate,IF(LEN(originalDate&slot&person&state&patient&phone&service&note&identifier)=0,0,N(OR(day="",NOT(REGEXMATCH(slot,"' + timePattern + '")),NOT(REGEXMATCH(TO_TEXT(person),"' + specialistPattern + '")),NOT(REGEXMATCH(state,"^(pending|confirmed|cancelled)$")),LEN(patient)<2,LEN(patient)>100,NOT(REGEXMATCH(REGEXREPLACE(TO_TEXT(phone),"[ ()-]",""),"^\\+?[0-9]{7,15}$")),AND(service<>"",NOT(REGEXMATCH(TO_TEXT(service),"' + servicePattern + '")))))))),HSTACK(dateValues,timeValues,people,statuses,invalid,ids' + (details ? ',patients,phones,services,notes' : '') + '))';
}
function workspaceBlocks(sheet, details) {
  const ref = name => workspaceReference(sheet, name);
  return '=LET(dateValues,' + workspaceDates(ref('Date')) + ',slots,MAP(' + ref('Time') + ',LAMBDA(value,IF(value="","",IF(ISNUMBER(value),TEXT(value,"hh:mm"),IF(TO_TEXT(value)="ALL","ALL",IFERROR(TEXT(TIMEVALUE(TO_TEXT(value)),"hh:mm"),"")))))),people,' + ref('Specialist') + ',states,ARRAYFORMULA(LOWER(TO_TEXT(' + ref('Active') + '))),reasons,' + ref('Reason') + ',invalid,MAP(dateValues,slots,people,states,reasons,' + ref('Date') + ',LAMBDA(day,slot,person,state,reason,originalDate,IF(LEN(originalDate&slot&person&state&reason)=0,0,N(OR(day="",NOT(REGEXMATCH(slot,"^(' + MW.times.concat(['ALL']).join('|') + ')$")),NOT(REGEXMATCH(TO_TEXT(person),"^(' + MW.specialists.join('|') + ')$")),NOT(REGEXMATCH(state,"^(true|false)$"))))))),HSTACK(dateValues,slots,people,states,invalid' + (details ? ',reasons' : '') + '))';
}
function workspaceLink(reminder) {
  const prefix = reminder ? 'Rikujtim për takimin' : 'IF(state="confirmed","Takimi është konfirmuar",IF(state="cancelled","Takimi është anuluar","Kërkesa për takim është në pritje; nuk është konfirmuar"))';
  return 'MAP(V2:V,W2:W,X2:X,R2:R,P2:P,Q2:Q,S2:S,LAMBDA(patient,phone,service,person,day,slot,state,IF(patient="","",IF(' + (reminder ? 'state<>"confirmed"' : 'FALSE') + ',"",IF(REGEXMATCH(REGEXREPLACE(TO_TEXT(phone),"[ ()-]",""),"^\\+[1-9][0-9]{6,14}$"),HYPERLINK("https://wa.me/"&REGEXREPLACE(TO_TEXT(phone),"[^0-9]","")&"?text="&ENCODEURL(' + (reminder ? '"' + prefix + '"' : prefix) + '&": MoveWell — "&patient&", "&service&", "&person&", "&TEXT(day,"yyyy-mm-dd")&" "&slot&" (Europe/Tirane)."),"WhatsApp · ' + (reminder ? 'Rikujtim"' : '"&IF(state="confirmed","Konfirmim",IF(state="cancelled","Anulim","Mesazh"))') + '),"Korrigjo numrin / Correct number")))))';
}
function workspaceWarning() {
  return '=LET(active,ARRAYFORMULA(((S2:S="pending")+(S2:S="confirmed"))*(P2:P<>"")),amount,SUM(active),keys,ARRAYFORMULA(P2:P&"|"&Q2:Q&"|"&R2:R),duplicate,IF(amount>0,COUNTUNIQUE(FILTER(keys,active))<amount,FALSE),idAmount,SUM(ARRAYFORMULA(N(U2:U<>""))),duplicateId,IF(idAmount>0,COUNTUNIQUE(FILTER(U2:U,U2:U<>""))<idAmount,FALSE),overlap,SUM(MAP(P2:P,Q2:Q,R2:R,S2:S,LAMBDA(day,slot,person,state,IF(OR(day="",state="cancelled"),0,N(SUMPRODUCT(N(AA2:AA=day),N(AC2:AC=person),N(AD2:AD="true"),N((AB2:AB=slot)+(AB2:AB="ALL")>0))>0))))),blockOverlap,SUM(MAP(AA2:AA,AB2:AB,AC2:AC,AD2:AD,LAMBDA(day,slot,person,state,IF(OR(day="",state<>"true"),0,N(SUMPRODUCT(N(AA2:AA=day),N(AC2:AC=person),N(AD2:AD="true"),N((AB2:AB=slot)+(AB2:AB="ALL")+(slot="ALL")>0))>1))))),IF(SUM(T2:T)+SUM(AE2:AE)+N(duplicate)+N(duplicateId)+overlap+blockOverlap>0,"KUJDES: përmbledhje e paplotë — korrigjo rreshtat në recepsion / WARNING: incomplete overview — review reception row issues",""))';
}
function setupReceptionWorkspace() {
  locked(() => {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) throw new Error('Hap Apps Script nga spreadsheet-i / Open Apps Script from the spreadsheet.');
    const configured = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
    if (configured && configured !== ss.getId()) throw new Error('SPREADSHEET_ID conflict / Konfigurim i papërputhshëm.');
    const bookings = ss.getSheetByName('MoveWell'); const blocks = ss.getSheetByName('Blocks');
    if (!bookings || !blocks) throw new Error('Mungojnë tab-et / Missing tabs. Run setupMoveWell.');
    MW.bookings.slice(0, 9).forEach(name => workspaceReference(bookings, name)); MW.blocks.forEach(name => workspaceReference(blocks, name));
    ss.setSpreadsheetTimeZone(MW.zone); ss.setRecalculationInterval(SpreadsheetApp.RecalculationInterval.MINUTE);
    const titles = { Daily_Schedule: 'Orari ditor / Daily schedule', Weekly_Schedule: 'Orari javor / Weekly schedule', Monthly_Overview: 'Përmbledhja mujore / Monthly overview', Tomorrow_Reminders: 'Kujtesat për nesër / Tomorrow reminders' };
    Object.keys(titles).forEach(name => { if (!ss.getSheetByName(name)) ss.insertSheet(name); });
    Object.keys(titles).forEach(name => {
      const sheet = ss.getSheetByName(name); const details = name === 'Daily_Schedule' || name === 'Tomorrow_Reminders';
      const bookingFormula = workspaceBookings(bookings, details); const blockFormula = workspaceBlocks(blocks, name === 'Daily_Schedule');
      const marker = 'MW_WORKSPACE_' + sheet.getSheetId(); const props = PropertiesService.getScriptProperties();
      const signature = revision({ version: 1, bookingFormula, blockFormula });
      if (props.getProperty(marker) === signature && props.getProperty(marker + '_FORMULAS') === revision(sheet.getRange(1, 1, 15, 32).getFormulas()) && sheet.getRange('P2').getFormula() === bookingFormula && sheet.getRange('AA2').getFormula() === blockFormula) return;
      const selected = sheet.getRange('B4').getValue();
      if (sheet.getLastRow()) sheet.copyTo(ss).setName(name + '_backup_' + Utilities.getUuid().slice(0, 8));
      sheet.clear();
      const requiredRows = Math.max(1000, bookings.getMaxRows(), blocks.getMaxRows()) + 10;
      if (sheet.getMaxRows() < requiredRows) sheet.insertRowsAfter(sheet.getMaxRows(), requiredRows - sheet.getMaxRows());
      if (sheet.getMaxColumns() < 32) sheet.insertColumnsAfter(sheet.getMaxColumns(), 32 - sheet.getMaxColumns());
      sheet.getRange('A1').setValue('MoveWell · ' + titles[name]);
      const navigation = Object.keys(titles).concat(['MoveWell', 'Blocks']).map(tab => ['=HYPERLINK("' + ss.getUrl() + '#gid=' + ss.getSheetByName(tab).getSheetId() + '","' + (titles[tab] || tab) + '")']);
      sheet.getRange(2, 1, 1, navigation.length).setFormulas([navigation.map(row => row[0])]);
      sheet.getRange('A3').setValue('Vetëm për shikim — ndrysho rezervimet te MoveWell / View only — edit bookings in MoveWell');
      sheet.getRange('A4').setValue(name === 'Monthly_Overview' ? 'Muaji / Month' : 'Data / Date');
      if (name !== 'Tomorrow_Reminders') {
        const value = selected instanceof Date ? selected : validDate(text(selected)) ? new Date(text(selected) + 'T12:00:00Z') : '';
        sheet.getRange('B4').setValue(value).setNumberFormat('yyyy-mm-dd').setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build());
      }
      sheet.getRange('A5').setValue('Data efektive / Effective date'); sheet.getRange('B5').setFormula(name === 'Tomorrow_Reminders' ? '=TODAY()+1' : '=IF(B4="",TODAY(),B4)').setNumberFormat('yyyy-mm-dd');
      sheet.getRange('A6').setValue('Bosh = sot / Blank = today; muaji: aktual / month: current. Europe/Tirane. Hap Daily_Schedule dhe zgjidh datën / Open Daily_Schedule and select date.');
      sheet.getRange('P2').setFormula(bookingFormula); sheet.getRange('AA2').setFormula(blockFormula);
      sheet.getRange('A7').setFormula(workspaceWarning());
      if (details) {
        const condition = 'ARRAYFORMULA((P2:P=$B$5)*(T2:T=0)' + (name === 'Tomorrow_Reminders' ? '*(S2:S="confirmed")' : '') + ')';
        const messageLink = workspaceLink(false); const reminderLink = workspaceLink(true);
        const columns = name === 'Daily_Schedule' ? 'HSTACK(Q2:Q,R2:R,V2:V,X2:X,ARRAYFORMULA(IF(S2:S="pending","Në pritje / Pending",IF(S2:S="confirmed","Konfirmuar / Confirmed","Anuluar / Cancelled"))),W2:W,' + messageLink + ',' + reminderLink + ',Y2:Y)' : 'HSTACK(Q2:Q,V2:V,R2:R,X2:X,W2:W,' + reminderLink + ')';
        const headings = name === 'Daily_Schedule' ? ['Ora / Time','Specialisti / Specialist','Pacienti / Patient','Shërbimi / Service','Statusi / Status','Telefoni / Phone','WhatsApp Message','WhatsApp Reminder','Shënime / Notes (secondary)'] : ['Ora / Time','Pacienti / Patient','Specialisti / Specialist','Shërbimi / Service','Telefoni / Phone','WhatsApp Reminder'];
        sheet.getRange(9, 1, 1, headings.length).setValues([headings]);
        sheet.getRange('A10').setFormula('=LET(selected,' + condition + ',IF(SUM(selected)=0,"Nuk ka takime / No appointments",SORT(FILTER(' + columns + ',selected),1,TRUE,' + (name === 'Daily_Schedule' ? 2 : 3) + ',TRUE)))');
        if (name === 'Daily_Schedule') {
          sheet.getRange('A8').setFormula('="Në pritje / Pending: "&COUNTIFS(P2:P,B5,S2:S,"pending",T2:T,0)&" · Konfirmuar / Confirmed: "&COUNTIFS(P2:P,B5,S2:S,"confirmed",T2:T,0)&" · Anuluar / Cancelled: "&COUNTIFS(P2:P,B5,S2:S,"cancelled",T2:T,0)');
          sheet.getRange('K9:M9').setValues([['Specialisti / Specialist','Blloku / Block','Arsyeja / Reason']]);
          sheet.getRange('K10').setFormula('=LET(selected,ARRAYFORMULA((AA2:AA=$B$5)*(AD2:AD="true")*(AE2:AE=0)),IF(SUM(selected)=0,"Pa blloqe / No blocks",FILTER(HSTACK(AC2:AC,ARRAYFORMULA(IF(AB2:AB="ALL","Gjithë ditën / All day",AB2:AB)),AF2:AF),selected)))');
          const rules = ['Pending','Confirmed','Cancelled'].map((status, index) => SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=REGEXMATCH($E10,"' + status + '")').setBackground(['#fff3cd','#e4f0e5','#eeeeeb'][index]).setFontColor('#263c32').setRanges([sheet.getRange('A10:I')]).build()); sheet.setConditionalFormatRules(rules);
        } else sheet.getRange('A8').setValue('Kontrollo dhe dërgo manualisht — asgjë automatike / Review and send manually — nothing sends automatically.');
      } else if (name === 'Weekly_Schedule') {
        sheet.getRange('A9').setValue('Specialisti / Specialist');
        sheet.getRange('B9').setFormula('=ARRAYFORMULA(TEXT($B$5-WEEKDAY($B$5,2)+SEQUENCE(1,7),"ddd dd/mm"))');
        sheet.getRange('A10:A12').setValues(MW.specialists.map(person => [person]));
        sheet.getRange('B10').setFormula('=LET(start,$B$5-WEEKDAY($B$5,2)+1,MAKEARRAY(3,7,LAMBDA(rowIndex,colIndex,LET(day,start+colIndex-1,person,INDEX($A$10:$A$12,rowIndex),selected,ARRAYFORMULA((P2:P=day)*(R2:R=person)*(T2:T=0)*((S2:S="pending")+(S2:S="confirmed"))),blocked,ARRAYFORMULA((AA2:AA=day)*(AC2:AC=person)*(AD2:AD="true")*(AE2:AE=0)),SUM(selected)&" aktive / active"&IF(SUM(selected)>0,CHAR(10)&TEXTJOIN(", ",TRUE,SORT(FILTER(Q2:Q,selected))),"")&IF(SUM(blocked)>0,CHAR(10)&"Bllok / Block: "&TEXTJOIN(", ",TRUE,FILTER(ARRAYFORMULA(IF(AB2:AB="ALL","Gjithë ditën / All day",AB2:AB)),blocked)),"")))))');
      } else {
        sheet.getRange('A9:G9').setValues([['Hën / Mon','Mar / Tue','Mër / Wed','Enj / Thu','Pre / Fri','Sht / Sat','Die / Sun']]);
        sheet.getRange('A10').setFormula('=LET(first,EOMONTH($B$5,-1)+1,start,first-WEEKDAY(first,2)+1,MAKEARRAY(6,7,LAMBDA(rowIndex,colIndex,LET(day,start+(rowIndex-1)*7+colIndex-1,TEXT(day,"dd/mm")&CHAR(10)&SUMPRODUCT(N(P2:P=day),N(T2:T=0),N((S2:S="pending")+(S2:S="confirmed")>0))&" aktive / active"))))');
        sheet.setConditionalFormatRules([SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=MONTH(EOMONTH($B$5,-1)+1-WEEKDAY(EOMONTH($B$5,-1)+1,2)+1+(ROW()-10)*7+COLUMN()-1)<>MONTH($B$5)').setBackground('#f3f3ef').setFontColor('#68736b').setRanges([sheet.getRange('A10:G15')]).build(),SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=EOMONTH($B$5,-1)+1-WEEKDAY(EOMONTH($B$5,-1)+1,2)+1+(ROW()-10)*7+COLUMN()-1=TODAY()').setBackground('#e4f0e5').setFontColor('#255d45').setRanges([sheet.getRange('A10:G15')]).build()]);
      }
      sheet.getRange(1, 1, sheet.getMaxRows(), 13).setFontColor('#263c32').setWrap(true); sheet.getRange('A1:M3').setBackground('#edf1e6').setFontWeight('bold'); sheet.getRange('A9:M9').setBackground('#edf1e6').setFontWeight('bold'); sheet.getRange('A7:M7').setFontColor('#973b26');
      sheet.setFrozenRows(9); sheet.setHiddenGridlines(true); sheet.setColumnWidths(1, 13, 160); sheet.setColumnWidth(1, 120); sheet.hideColumns(16, 17);
      const existing = sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET).find(item => item.getDescription() === 'MoveWell generated workspace');
      const protection = existing || sheet.protect().setDescription('MoveWell generated workspace'); protection.setWarningOnly(true); protection.setUnprotectedRanges(name === 'Tomorrow_Reminders' ? [] : [sheet.getRange('B4')]);
      props.setProperty(marker, signature); props.setProperty(marker + '_FORMULAS', revision(sheet.getRange(1, 1, 15, 32).getFormulas()));
    });
    ss.setActiveSheet(ss.getSheetByName('Daily_Schedule')); SpreadsheetApp.flush();
  });
}
