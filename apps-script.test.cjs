const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const crypto = require('node:crypto');
function privacyHarness(path = '/') {
  const ts = require('typescript');
  const emitted = ts.transpileModule(fs.readFileSync('src/privacy.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const scripts = []; const cookies = []; const listeners = {}; let timer;
  const window = { location: { pathname: path, hostname: 'clinic.example', origin: 'https://clinic.example' }, setTimeout(fn) { timer = fn; return 1; }, clearTimeout() {}, addEventListener(name, fn) { listeners[name] = fn; }, removeEventListener(name) { delete listeners[name]; } };
  const document = { createElement: () => ({ remove() { this.removed = true; } }), head: { appendChild(script) { scripts.push(script); } } };
  Object.defineProperty(document, 'cookie', { get: () => '_ga=example; language=sq', set: value => cookies.push(value) });
  const ctx = { exports: {}, window, document, Date, console };
  vm.runInNewContext(emitted, ctx);
  return { ...ctx.exports, window, scripts, cookies, listeners, timer: () => timer };
}
test('privacy acceptance rejection expiry and public-only analytics', () => {
  const h = privacyHarness(); const expires = Date.now() + h.choiceLifetime;
  assert.equal(h.readChoice(null), null);
  assert.equal(h.readChoice(JSON.stringify({ analytics: true, expires: Date.now() - 1 })), null);
  assert.equal(h.readChoice(JSON.stringify({ analytics: false, expires })).analytics, false);
  assert.equal(h.readChoice(JSON.stringify({ analytics: true, expires })).analytics, true);
  assert.equal(h.readChoice(JSON.stringify({ analytics: true, expires: Date.now() + h.choiceLifetime + 10000 })), null);
  h.startAnalytics('', true, expires, '/'); h.startAnalytics('G-TEST123', false, expires, '/'); h.startAnalytics('G-TEST123', true, Date.now() - 1, '/');
  assert.equal(h.scripts.length, 0);
  const stop = h.startAnalytics('G-TEST123', true, expires, '/');
  assert.equal(h.scripts.length, 1);
  const event = h.window.dataLayer.find(args => args[0] === 'event');
  assert.equal(event[1], 'page_view'); assert.equal(event[2].page_location, 'https://clinic.example/');
  assert.deepEqual(Object.keys(event[2]).sort(), ['page_location', 'page_referrer', 'page_title', 'send_to']);
  stop(); assert.equal(h.window['ga-disable-G-TEST123'], true); assert.equal(h.window.dataLayer.length, 0); assert.equal(h.scripts[0].removed, true);
  assert.ok(h.cookies.some(value => value.startsWith('_ga=;'))); assert.ok(h.cookies.every(value => !value.startsWith('language=')));
  const staff = privacyHarness('/recepsionisti'); staff.startAnalytics('G-TEST123', true, expires, '/recepsionisti'); assert.equal(staff.scripts.length, 0);
  const route = privacyHarness(); route.startAnalytics('G-TEST123', true, expires, '/'); route.window.location.pathname = '/recepsionisti'; route.listeners.popstate(); assert.equal(route.window['ga-disable-G-TEST123'], true);
  assert.equal(route.publicPage('/recepsionisti/'), false);
  const source = fs.readFileSync('src/AppointmentForm.tsx', 'utf8'); assert.equal(source.includes('analytics'), false);
});
function harness() {
  const sheets = {};
  const validations = [];
  let held = false;
  let lockCount = 0;
  class Sheet {
    constructor(name) { this.name = name; this.cells = []; this.links = {}; this.formulas = {}; }
    getLastRow() { return this.cells.length; }
    getLastColumn() { return Math.max(1, ...this.cells.map(r => r.length)); }
    getName() { return this.name; }
    getParent() { return ss; }
    getSheetId() { return this.name.split('').reduce((sum, c) => sum * 31 + c.charCodeAt(0), 0) >>> 0; }
    getMaxColumns() { return 32; }
    insertColumnsAfter() {} insertRowsAfter() {}
    setHiddenGridlines() {} setColumnWidths() {} setColumnWidth() {} hideColumns() {} setConditionalFormatRules() {}
    getProtections() { return []; }
    protect() { return { setDescription() { return this; }, setWarningOnly() { return this; }, setUnprotectedRanges() { return this; } }; }
    deleteColumn(column) { this.cells.forEach(row => row.splice(column - 1, 1)); }
    getMaxRows() { return 1000; }
    getRange(row, col, count = 1, width = 1) {
      if (typeof row === 'string') {
        const match = row.match(/^([A-Z]+)(\d+)(?::([A-Z]+)(\d*))?$/);
        const column = value => [...value].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0);
        col = column(match[1]); width = match[3] ? column(match[3]) - col + 1 : 1;
        count = match[3] ? (match[4] ? Number(match[4]) : this.getMaxRows()) - Number(match[2]) + 1 : 1; row = Number(match[2]);
      }
      const sheet = this;
      return { getFormulas: () => Array.from({ length: count }, (_, i) => Array.from({ length: width }, (_, j) => sheet.formulas[(row + i) + ':' + (col + j)] || '')), getValue: () => sheet.cells[row - 1]?.[col - 1] ?? '', getFormula: () => sheet.formulas[row + ':' + col] || '', setFormula(value) { sheet.formulas[row + ':' + col] = value; this.setValue(value); return this; }, setFormulas(values) { values.forEach((r, i) => r.forEach((value, j) => { sheet.formulas[(row + i) + ':' + (col + j)] = value; })); this.setValues(values); return this; }, setFontColor() { return this; }, setWrap() { return this; }, getRichTextValue: () => ({ getLinkUrl: () => sheet.links[row + ':' + col] || null }), setRichTextValue(value) { this.setValue(value.text); sheet.links[row + ':' + col] = value.url; return this; }, getValues: () => Array.from({ length: count }, (_, i) => Array.from({ length: width }, (_, j) => sheet.cells[row - 1 + i]?.[col - 1 + j] ?? '')), getDisplayValues: () => Array.from({ length: count }, (_, i) => Array.from({ length: width }, (_, j) => String(sheet.cells[row - 1 + i]?.[col - 1 + j] ?? '').replace(/^'/, ''))), setNumberFormat() { return this; }, setValue(value) { this.setValues([[value]]); return this; }, setValues(values) { values.forEach((values, i) => { sheet.cells[row - 1 + i] ||= []; values.forEach((v, j) => { sheet.cells[row - 1 + i][col - 1 + j] = v; }); }); return this; }, setFontWeight() { return this; }, setBackground() { return this; }, setDataValidation(rule) { validations.push({ sheet: sheet.name, row, col, rule }); return this; } };
    }
    setFrozenRows() {} autoResizeColumns() {} clear() { this.cells = []; this.formulas = {}; }
    copyTo() { const copy = new Sheet('copy'); copy.cells = structuredClone(this.cells); return copy; }
    setName(name) { this.name = name; sheets[name] = this; return this; }
  }
  const props = { SPREADSHEET_ID: 'fictional', STAFF_PASSWORD: 'fictional-password-12345' };
  const ss = { getId: () => 'fictional', getSheetByName: name => sheets[name], insertSheet: name => (sheets[name] = new Sheet(name)), setSpreadsheetTimeZone() {}, setRecalculationInterval() {}, setActiveSheet(sheet) { this.active = sheet; }, getUrl: () => 'https://docs.google.com/spreadsheets/d/fictional/edit' };
  const ctx = vm.createContext({ console, Date, JSON, PropertiesService: { getScriptProperties: () => ({ getProperty: name => props[name], setProperty: (name, value) => { props[name] = value; } }) }, SpreadsheetApp: { RecalculationInterval: { MINUTE: 'MINUTE' }, ProtectionType: { SHEET: 'SHEET' }, newConditionalFormatRule: () => ({ whenFormulaSatisfied() { return this; }, setBackground() { return this; }, setFontColor() { return this; }, setRanges() { return this; }, build() { return {}; } }), newRichTextValue: () => ({ setText(text) { this.text = text; return this; }, setLinkUrl(url) { this.url = url; return this; }, build() { return { text: this.text, url: this.url }; } }), getActiveSpreadsheet: () => ss, openById: () => ss, flush() {}, newDataValidation: () => ({ requireDate() { this.date = true; return this; }, requireValueInList(values) { this.values = values; return this; }, setAllowInvalid(value) { this.allowInvalid = value; return this; }, build() { return { date: this.date, values: this.values, allowInvalid: this.allowInvalid }; } }) }, ContentService: { MimeType: { JSON: 'json' }, createTextOutput: value => ({ value, setMimeType() { return this; } }) }, LockService: { getScriptLock: () => ({ tryLock() { if (held) return false; held = true; lockCount++; return true; }, waitLock() { held = true; }, hasLock: () => held, releaseLock() { held = false; } }) }, Utilities: { getUuid: () => crypto.randomUUID(), DigestAlgorithm: { SHA_256: 'sha256' }, computeDigest: (_, s) => [...crypto.createHash('sha256').update(s).digest()], formatDate: (date, zone, pattern) => { const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date).map(p => [p.type, p.value])); const d = `${parts.year}-${parts.month}-${parts.day}`; return pattern === 'HH:mm' ? `${parts.hour}:${parts.minute}` : pattern.includes('HH:mm') ? `${d} ${parts.hour}:${parts.minute}` : d; } } });
  vm.runInContext(fs.readFileSync('Code.gs', 'utf8'), ctx);
  ctx.setupMoveWell();
  const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).value);
  const get = (date, specialist) => JSON.parse(ctx.doGet({ parameter: { date, specialist } }).value);
  const date = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const values = { date, time: '09:00', specialist: 'Elira Hoxha', name: '=1+1', phone: '+355000000001', permission: true, service: 'Terapi manuale', status: 'Pending' };
  const staff = (action, fields = {}) => {
    if (['confirm', 'cancel', 'reschedule', 'editService', 'toggleBlock'].includes(action) && !Object.hasOwn(fields, 'revision')) {
      const current = post({ action: 'list', password: props.STAFF_PASSWORD });
      const row = [...current.bookings, ...current.blocks].find(r => r.id === fields.id);
      fields = { ...fields, revision: row?.revision };
    }
    return post({ action, password: props.STAFF_PASSWORD, ...fields });
  };
  return { ctx, props, sheets, validations, post, get, date, values, staff, locked: () => held, locks: () => lockCount };
}
test('private booking, independent rooms, stable retries, final conflict recheck, cancellation and rescheduling', () => {
  const h = harness(); const id = crypto.randomUUID();
  assert.equal(h.post({ action: 'book', id, values: h.values }).ok, true);
  assert.equal(h.post({ action: 'book', id, values: h.values }).ok, true);
  assert.equal(h.sheets.MoveWell.cells.length, 2);
  assert.equal(h.sheets.MoveWell.cells[1][5], "'=1+1");
  assert.equal(h.sheets.MoveWell.cells[1][6], "'+355000000001");
  assert.equal(h.post({ action: 'book', id: crypto.randomUUID(), values: h.values }).error, 'unavailable');
  assert.equal(h.get(h.date, 'Elira Hoxha').times.includes('09:00'), false);
  assert.equal(h.get(h.date, 'Ardit Kola').times.includes('09:00'), true);
  assert.deepEqual(Object.keys(h.get(h.date, 'Elira Hoxha')).sort(), ['ok', 'times']);
  assert.equal(h.post({ action: 'list', password: 'wrong' }).error, 'unauthorized');
  assert.equal(h.staff('confirm', { id }).bookings[0].status, 'Confirmed');
  assert.equal(h.staff('reschedule', { id, date: h.date, time: '10:30', specialist: 'Ardit Kola' }).ok, true);
  assert.equal(h.get(h.date, 'Elira Hoxha').times.includes('09:00'), true);
  assert.equal(h.get(h.date, 'Ardit Kola').times.includes('10:30'), false);
  assert.equal(h.staff('cancel', { id }).bookings[0].status, 'Cancelled');
  assert.equal(h.get(h.date, 'Ardit Kola').times.includes('10:30'), true);
  assert.equal(h.locked(), false); assert.ok(h.locks() > 6);
});
test('blocks, safe retries, invalid rows, empty rows, server validation and Google failure', () => {
  const h = harness(); const id = crypto.randomUUID();
  const block = { id, date: h.date, time: 'ALL', specialist: 'Sara Dervishi', reason: '=formula' };
  assert.equal(h.staff('addBlock', block).ok, true);
  assert.equal(h.staff('addBlock', block).ok, true);
  assert.equal(h.sheets.Blocks.cells.length, 2);
  assert.equal(h.get(h.date, 'Sara Dervishi').times.length, 0);
  assert.equal(h.staff('toggleBlock', { id, active: false }).ok, true);
  assert.equal(h.staff('toggleBlock', { id, active: false }).ok, true);
  assert.equal(h.get(h.date, 'Sara Dervishi').times.length, 6);
  h.sheets.MoveWell.cells.push(['', '', '', '', '', '', '', '']);
  assert.equal(h.staff('list').issues.length, 0);
  h.sheets.MoveWell.cells.push(['bad', h.date, '09:00', 'Elira Hoxha', 'Pending', 'Fake', 'bad', '']);
  assert.equal(h.staff('list').issues.length, 1);
  assert.equal(h.get(h.date, 'Elira Hoxha').ok, false);
  assert.equal(h.post({ action: 'book', id: crypto.randomUUID(), values: { ...h.values, permission: false } }).error, 'invalid');
  delete h.sheets.Blocks;
  assert.equal(h.get(h.date, 'Ardit Kola').ok, false);
});
test('manual sheet edits normalize dates and times and cancelled or inactive invalid rows do not reserve slots', () => {
  const h = harness();
  h.sheets.MoveWell.cells.push([crypto.randomUUID(), new Date(h.date + 'T12:00:00Z'), 9 / 24, 'Elira Hoxha', 'pending', 'Fictional Patient', '+355 000 000 001', '']);
  assert.equal(h.staff('list').issues.length, 0);
  assert.equal(h.get(h.date, 'Elira Hoxha').times.length, 5);
  assert.equal(h.get(h.date, 'Elira Hoxha').times.includes('09:00'), false);
  h.sheets.MoveWell.cells.push(['', h.date, '10:30', 'Elira Hoxha', 'Cancelled', '', '', '']);
  h.sheets.Blocks.cells.push(['', h.date, 'ALL', 'Elira Hoxha', 'false', '']);
  assert.equal(h.get(h.date, 'Elira Hoxha').times.length, 5);
  h.sheets.MoveWell.cells.push(['', h.date, '12:00', 'Elira Hoxha', 'Pending', '', '', '']);
  assert.equal(h.get(h.date, 'Elira Hoxha').ok, false);
  assert.equal(h.staff('list').issues.some(i => i.row === 4), true);
});
test('European text dates reserve only their date; unreadable dates fail closed instead of claiming every day is booked', () => {
  const h = harness(); const [year, month, day] = h.date.split('-');
  h.sheets.MoveWell.cells.push([crypto.randomUUID(), `${day}/${month}/${year}`, '9:00', 'Elira Hoxha', 'Pending', 'Fictional Patient', '+355000000001', '']);
  assert.equal(h.get(h.date, 'Elira Hoxha').times.length, 5);
  const otherDay = new Date(Date.now() + 8 * 86400000).toISOString().slice(0, 10);
  assert.equal(h.get(otherDay, 'Elira Hoxha').times.length, 6);
  h.sheets.MoveWell.cells.push(['bad', 'unreadable-date', '09:00', 'Elira Hoxha', 'Pending', '', '', '']);
  assert.equal(h.get(otherDay, 'Elira Hoxha').ok, false);
  assert.equal(h.get(otherDay, 'Ardit Kola').times.length, 6);
});
test('manual reception appointments occupy exactly one slot, retry safely, reschedule excluding self, and release on cancellation', () => {
  const h = harness(); const id = crypto.randomUUID();
  const fields = { id, ...h.values, notes: '=fictional' };
  assert.equal(h.staff('addAppointment', fields).ok, true);
  assert.equal(h.staff('addAppointment', fields).ok, true);
  assert.equal(h.sheets.MoveWell.cells.length, 2);
  assert.equal(h.sheets.Blocks.cells.length, 1);
  assert.equal(h.get(h.date, 'Elira Hoxha').times.length, 5);
  assert.equal(h.get(h.date, 'Ardit Kola').times.length, 6);
  assert.equal(h.staff('availability', { id, date: h.date, specialist: 'Elira Hoxha' }).times.length, 6);
  assert.equal(h.staff('reschedule', { id, date: h.date, specialist: 'Elira Hoxha', time: '09:00' }).ok, true);
  assert.equal(h.staff('addAppointment', { ...fields, id: crypto.randomUUID() }).error, 'unavailable');
  assert.equal(h.post({ action: 'addAppointment', ...fields, password: 'wrong' }).error, 'unauthorized');
  assert.equal(h.staff('cancel', { id }).ok, true);
  assert.equal(h.get(h.date, 'Elira Hoxha').times.length, 6);
  assert.equal(h.staff('addBlock', { id: crypto.randomUUID(), date: h.date, specialist: 'Elira Hoxha', time: 'ALL' }).ok, true);
  assert.equal(h.get(h.date, 'Elira Hoxha').times.length, 0);
  assert.equal(h.get(h.date, 'Ardit Kola').times.length, 6);
});
test('duplicate IDs and conflicting appointments are reported privately without blocking other specialists', () => {
  const h = harness(); const id = crypto.randomUUID();
  const row = [id, h.date, '09:00', 'Elira Hoxha', 'Pending', 'Fictional Patient', '+355000000001', ''];
  h.sheets.MoveWell.cells.push(row, [...row]);
  const issues = h.staff('list').issues;
  assert.equal(issues.some(i => i.code === 'duplicate' && i.row === 3), true);
  assert.equal(issues.some(i => i.code === 'conflict' && i.row === 2), true);
  assert.equal(h.get(h.date, 'Elira Hoxha').ok, false);
  assert.equal(h.get(h.date, 'Ardit Kola').times.length, 6);
  assert.deepEqual(Object.keys(h.get(h.date, 'Elira Hoxha')).sort(), ['error', 'ok']);
});
test('manual edits and multi-row pastes assign distinct IDs, preserving existing IDs and empty rows', () => {
  const h = harness(); const existing = crypto.randomUUID();
  h.sheets.MoveWell.cells.push(['', h.date, '09:00', 'Sara Dervishi', 'Pending', 'Fictional One', '+355000000001', '', 'Konsultë']);
  h.sheets.MoveWell.cells.push(['', h.date, '10:30', 'Sara Dervishi', 'Pending', 'Fictional Two', '+355000000002', '', 'Fizioterapi']);
  h.sheets.MoveWell.cells.push([existing, h.date, '12:00', 'Sara Dervishi', 'Pending', 'Fictional Three', '+355000000003', '']);
  h.sheets.MoveWell.cells.push(['', '', '', '', '', '', '', '']);
  h.ctx.onEdit({ range: { getSheet: () => h.sheets.MoveWell } });
  assert.match(h.sheets.MoveWell.cells[1][0], /^[a-f0-9-]{36}$/);
  assert.notEqual(h.sheets.MoveWell.cells[1][0], h.sheets.MoveWell.cells[2][0]);
  assert.equal(h.sheets.MoveWell.cells[3][0], existing);
  assert.equal(h.sheets.MoveWell.cells[4][0], '');
  assert.equal(h.sheets.MoveWell.cells[1][9], 'WhatsApp · Mesazh');
  h.sheets.Blocks.cells.push(['', h.date, '14:00', 'Ardit Kola', 'true', 'Absence']);
  assert.equal(h.get(h.date, 'Ardit Kola').times.length, 5);
  assert.match(h.sheets.Blocks.cells[1][0], /^[a-f0-9-]{36}$/);
});
test('header lookup preserves unrelated columns, services, notes, IDs and links through setup and staff edits', () => {
  const h = harness(); const id = crypto.randomUUID();
  h.sheets.MoveWell.cells = [['Phone', 'WhatsApp Custom', 'Notes', 'ID', 'Status', 'Specialist', 'Time', 'Date', 'Patient Name'], ['+355000000001', 'existing link', 'Service: sports', id, 'Pending', 'Elira Hoxha', '09:00', h.date, 'Fictional Patient']];
  h.ctx.setupMoveWell();
  const names = h.sheets.MoveWell.cells[0];
  assert.equal(h.sheets.MoveWell.cells[1][names.indexOf('WhatsApp Custom')], 'existing link');
  assert.equal(h.sheets.MoveWell.cells[1][names.indexOf('Notes')], 'Service: sports');
  assert.equal(h.sheets.MoveWell.cells[1][names.indexOf('ID')], id);
  assert.equal(h.sheets.MoveWell.cells[1][names.indexOf('Service')], 'Rehabilitim sportiv');
  assert.equal(h.staff('editService', { id, service: 'Konsultë' }).ok, true);
  assert.equal(h.staff('confirm', { id }).ok, true);
  const b = h.staff('list').bookings[0];
  assert.equal(b.service, 'Konsultë'); assert.equal(b.notes, 'Service: sports');
  assert.equal(h.sheets.MoveWell.cells[1][names.indexOf('WhatsApp Reminder')], 'WhatsApp · Rikujtim');
  const oldRevision = b.revision;
  h.sheets.MoveWell.cells[1][names.indexOf('Notes')] = 'Changed by staff';
  assert.equal(h.staff('cancel', { id, revision: oldRevision }).error, 'stale');
  assert.equal(h.staff('cancel', { id }).ok, true);
  assert.equal(h.sheets.MoveWell.cells[1][names.indexOf('WhatsApp Reminder')], '');
});
test('all Albanian services save separately, missing service stays usable historically and invalid new services are rejected', () => {
  const h = harness();
  for (const [index, service] of ['Konsultë', 'Fizioterapi', 'Terapi manuale', 'Rehabilitim sportiv', 'Vlerësim postural'].entries()) {
    const id = crypto.randomUUID(); const times = ['09:00', '10:30', '12:00', '14:00', '15:30'];
    assert.equal(h.staff('addAppointment', { ...h.values, id, service, time: times[index], status: 'Confirmed', notes: 'Fictional note' }).ok, true);
  }
  assert.equal(h.staff('list').bookings.length, 5);
  assert.equal(h.staff('list').bookings.every(b => b.notes === 'Fictional note'), true);
  assert.equal(h.post({ action: 'book', id: crypto.randomUUID(), values: { ...h.values, service: 'unknown' } }).error, 'invalid');
  h.sheets.MoveWell.cells.push(['', h.date, '17:00', 'Ardit Kola', 'Pending', 'Fictional Historic', '+355000000001', 'Unrecognized note']);
  const b = h.staff('list').bookings.find(b => b.name === 'Fictional Historic');
  assert.equal(b.service, ''); assert.equal(h.get(h.date, 'Ardit Kola').times.length, 5);
});
test('setup includes all service dropdown values and native date rules; saved dates are native cells', () => {
  const h = harness(); const serviceColumn = h.sheets.MoveWell.cells[0].indexOf('Service') + 1;
  assert.deepEqual(Array.from(h.validations.find(v => v.sheet === 'MoveWell' && v.col === serviceColumn).rule.values), ['Konsultë', 'Fizioterapi', 'Terapi manuale', 'Rehabilitim sportiv', 'Vlerësim postural']);
  assert.equal(h.validations.filter(v => v.rule.date && v.rule.allowInvalid === false).length, 2);
  assert.equal(h.post({ action: 'book', id: crypto.randomUUID(), values: h.values }).ok, true);
  assert.equal(h.sheets.MoveWell.cells[1][1] instanceof Date, true);
  assert.equal(h.staff('list').bookings[0].date, h.date);
});
test('native time cells normalize in Tirana and past slots are never returned', () => {
  const h = harness();
  const localNoonHour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Tirane', hour: '2-digit', hourCycle: 'h23' }).format(new Date(h.date + 'T12:00:00Z')));
  const nativeTime = new Date(h.date + 'T' + String(9 - (localNoonHour - 12)).padStart(2, '0') + ':00:00Z');
  h.sheets.MoveWell.cells.push(['', new Date(h.date + 'T12:00:00Z'), nativeTime, 'Elira Hoxha', 'Pending', 'Fictional Native', '+355000000001', '']);
  const expected = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Tirane', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(nativeTime);
  assert.equal(h.staff('list').bookings[0].time, expected);
  assert.equal(h.get(h.date, 'Elira Hoxha').times.includes(expected), false);
  assert.equal(h.get('2020-01-01', 'Ardit Kola').times.length, 0);
});
test('bound onEdit fills IDs without optional service or WhatsApp columns or backend configuration', () => {
  const h = harness(); const existing = crypto.randomUUID();
  h.sheets.MoveWell.cells = [['ID', 'Date', 'Time', 'Specialist', 'Status', 'Patient Name', 'Phone', 'Notes'], ['', h.date, '09:00', 'Elira Hoxha', 'Pending', 'Fictional One', '+355000000001', 'Service: sports'], [existing, h.date, '10:30', 'Elira Hoxha', 'Pending', 'Fictional Two', '+355000000002', ''], ['', h.date, '12:00', 'Elira Hoxha', 'Pending', 'Fictional Three', '+355000000003', ''], ['', '', '', '', '', '', '', '']];
  h.ctx.PropertiesService = { getScriptProperties: () => { throw new Error('No backend properties needed for onEdit'); } };
  h.ctx.onEdit({ range: { getSheet: () => h.sheets.MoveWell } });
  const first = h.sheets.MoveWell.cells[1][0]; const third = h.sheets.MoveWell.cells[3][0];
  assert.match(first, /^[a-f0-9-]{36}$/); assert.match(third, /^[a-f0-9-]{36}$/); assert.notEqual(first, third);
  assert.equal(h.sheets.MoveWell.cells[2][0], existing); assert.equal(h.sheets.MoveWell.cells[4][0], '');
  assert.equal(h.sheets.MoveWell.cells[0].length, 8);
  h.ctx.onEdit({ range: { getSheet: () => h.sheets.MoveWell } });
  assert.equal(h.sheets.MoveWell.cells[1][0], first);
  assert.equal(h.sheets.MoveWell.cells[3][0], third);
});
test('prices are server-derived and preserved through status updates', () => {
  const h = harness(); const id = crypto.randomUUID();
  assert.equal(h.post({ action: 'book', id, values: { ...h.values, service: 'Konsultë', price: '1' } }).ok, true);
  const column = h.sheets.MoveWell.cells[0].indexOf('PRICE');
  assert.equal(h.sheets.MoveWell.cells[1][column], '2000 lekë / 20 EUR');
  assert.equal(h.staff('confirm', { id }).ok, true);
  assert.equal(h.sheets.MoveWell.cells[1][column], '2000 lekë / 20 EUR');
  assert.equal(h.staff('editService', { id, service: 'Fizioterapi' }).ok, true);
  assert.equal(h.sheets.MoveWell.cells[1][column], '3000 lekë / 30 EUR');
});
test('setup consolidates unnamed manual service and duplicate Service while preserving choices, links and backups', () => {
  const h = harness(); const id = crypto.randomUUID();
  h.sheets.MoveWell.cells = [['ID', 'Date', 'Time', 'Specialist', 'Status', 'Patient Name', 'Phone', 'Notes', '', 'WhatsApp Message', 'WhatsApp Reminder', 'Service'], [id, h.date, '09:00', 'Elira Hoxha', 'Pending', 'Fictional One', '+355000000001', 'Service: physiotherapy', 'Konsultë', 'custom message', 'custom reminder', 'Fizioterapi'], [crypto.randomUUID(), h.date, '10:30', 'Elira Hoxha', 'Pending', 'Fictional Two', '+355000000002', '', '', '', '', 'Terapi manuale']];
  h.ctx.setupMoveWell();
  const names = h.sheets.MoveWell.cells[0];
  assert.equal(names.filter(n => n === 'Service').length, 1);
  assert.equal(names[8], 'Service'); assert.equal(names.length, 12); assert.equal(names[11], 'PRICE'); assert.equal(h.sheets.MoveWell.cells[1][11] || '', '');
  assert.equal(h.sheets.MoveWell.cells[1][8], 'Konsultë');
  assert.equal(h.sheets.MoveWell.cells[2][8], 'Terapi manuale');
  assert.equal(h.sheets.MoveWell.cells[1][0], id);
  assert.equal(h.sheets.MoveWell.cells[1][7], 'Service: physiotherapy');
  assert.equal(h.sheets.MoveWell.cells[1][9], 'custom message');
  assert.equal(h.sheets.MoveWell.cells[1][10], 'custom reminder');
  const backup = Object.values(h.sheets).find(s => s.name.startsWith('MoveWell_services_backup_'));
  assert.equal(backup.cells[1][11], 'Fizioterapi');
  h.ctx.setupMoveWell(); assert.equal(h.sheets.MoveWell.cells[0].length, 12);
});
test('bound setup initializes missing configuration and rejects conflicts without touching records', () => {
  const h = harness(); delete h.props.SPREADSHEET_ID; h.ctx.setupMoveWell();
  assert.equal(h.props.SPREADSHEET_ID, 'fictional');
  const before = JSON.stringify(h.sheets.MoveWell.cells); h.props.SPREADSHEET_ID = 'another';
  assert.throws(() => h.ctx.setupMoveWell(), /conflicts/);
  assert.equal(JSON.stringify(h.sheets.MoveWell.cells), before);
});
test('ISO text dates convert with backup while native and unknown dates remain unchanged', () => {
  const h = harness(); const native = new Date(h.date + 'T12:00:00Z');
  h.sheets.MoveWell.cells.push(['', h.date, '09:00', 'Elira Hoxha', 'Pending', 'Fictional One', '+355000000001', 'Keep Notes', 'Konsultë'], ['', native], ['', 'unknown']);
  h.ctx.setupMoveWell();
  assert.equal(h.sheets.MoveWell.cells[1][1] instanceof Date, true);
  assert.equal(h.ctx.normalizeDate(h.sheets.MoveWell.cells[1][1]), h.date);
  assert.equal(h.sheets.MoveWell.cells[2][1], native);
  assert.equal(h.sheets.MoveWell.cells[3][1], 'unknown');
  assert.ok(Object.keys(h.sheets).some(n => n.startsWith('MoveWell_dates_backup_')));
  assert.ok(h.staff('list').issues.some(i => i.row === 4 && i.field === 'Date'));
});
test('patient message remains private, retries deduplicate and mutations preserve it', () => {
  const h = harness(); const id = crypto.randomUUID(); const values = { ...h.values, message: 'Please contact me in the afternoon.' };
  assert.equal(h.post({ action: 'book', id, values }).ok, true);
  assert.equal(h.post({ action: 'book', id, values }).ok, true);
  assert.equal(h.sheets.MoveWell.cells.length, 2);
  assert.equal(h.staff('list').bookings[0].notes, values.message);
  assert.equal(JSON.stringify(h.get(h.date, h.values.specialist)).includes(values.message), false);
  assert.equal(h.staff('confirm', { id }).bookings[0].notes, values.message);
  assert.equal(h.staff('cancel', { id }).bookings[0].notes, values.message);
  assert.equal(h.post({ action: 'book', id: crypto.randomUUID(), values: { ...values, message: 'x'.repeat(301) } }).error, 'invalid');
  assert.equal(h.post({ action: 'book', id: crypto.randomUUID(), values: { ...values, message: {} } }).error, 'invalid');
});
test('reception inactivity and sign-out clear private details and invalidate outstanding responses', () => {
  const source = fs.readFileSync('src/StaffPortal.tsx', 'utf8');
  const block = source.slice(source.indexOf('const generation ='), source.indexOf('async function act('));
  const cleared = {}; const listeners = {}; let timer; let now = 1000;
  const ctx = { data: {}, Date: { now: () => now }, useRef: value => ({ current: value }), useEffect: fn => fn(), request: { current: { id: 'private' } }, specialists: ['Elira Hoxha'], services: ['Konsultë'], tiranaDate: () => '2026-12-18', window: { setInterval: fn => { timer = fn; }, clearInterval() {}, addEventListener: (name, fn) => { listeners[name] = fn; }, removeEventListener() {} }, document: { addEventListener: (name, fn) => { listeners[name] = fn; }, removeEventListener() {} } };
  for (const name of ['Password', 'Data', 'Mode', 'Edit', 'Slots', 'Notes', 'Name', 'Phone', 'Time', 'Date', 'Specialist', 'Service', 'Status', 'Permission', 'Filter', 'View', 'Error', 'Busy']) ctx['set' + name] = value => { cleared[name] = value; };
  vm.createContext(ctx); vm.runInContext(block + '\nthis.lock = lock; this.generation = generation;', ctx);
  now += 29 * 60 * 1000; timer(); assert.equal(ctx.generation.current, 0);
  now += 60 * 1000; listeners.visibilitychange();
  assert.equal(ctx.generation.current, 1); assert.equal(cleared.Password, ''); assert.equal(cleared.Data, null); assert.equal(cleared.Edit, null); assert.equal(cleared.Notes, ''); assert.equal(cleared.Phone, '');
  ctx.lock(); assert.equal(ctx.generation.current, 2); assert.equal(cleared.View, 'day'); assert.equal(cleared.Filter, '2026-12-18');
  assert.ok(source.includes('if (current !== generation.current) return;'));
});
test('managed rich links use patient number and status, omit notes, clear reminders and preserve custom cells', () => {
  const h = harness(); const id = crypto.randomUUID();
  h.post({ action: 'book', id, values: { ...h.values, message: 'PRIVATE MESSAGE' } });
  const sheet = h.sheets.MoveWell; const names = sheet.cells[0]; const col = names.indexOf('WhatsApp Message') + 1;
  let url = sheet.links['2:' + col];
  assert.ok(url.startsWith('https://wa.me/355000000001?'));
  assert.ok(decodeURIComponent(url).includes('nuk është konfirmuar'));
  assert.equal(decodeURIComponent(url).includes('PRIVATE MESSAGE'), false);
  h.staff('confirm', { id }); assert.equal(sheet.cells[1][col - 1], 'WhatsApp · Konfirmim');
  h.staff('cancel', { id }); assert.equal(sheet.cells[1][col - 1], 'WhatsApp · Anulim');
  assert.equal(sheet.cells[1][names.indexOf('WhatsApp Reminder')], '');
  sheet.cells[1][col - 1] = 'My custom message'; h.ctx.onEdit({ range: { getSheet: () => sheet } });
  assert.equal(sheet.cells[1][col - 1], 'My custom message');
  assert.equal(h.ctx.whatsapp({ Phone: '+355000000001', Date: h.date }, false), '');
});
test('raw link conversion backs up previous content and link failures do not prevent automatic IDs', () => {
  const h = harness(); const sheet = h.sheets.MoveWell;
  sheet.cells.push(['', h.date, '09:00', 'Elira Hoxha', 'Pending', 'Fictional Patient', '+355000000001', '', 'Konsultë', 'https://wa.me/355000000001?text=old']);
  h.ctx.onEdit({ range: { getSheet: () => sheet } });
  assert.ok(Object.values(h.sheets).some(s => s.name.startsWith('MoveWell_links_backup_') && s.cells[1][9].includes('text=old')));
  assert.equal(sheet.cells[1][9], 'WhatsApp · Mesazh');
  h.ctx.SpreadsheetApp.newRichTextValue = () => { throw new Error('simulated link failure'); };
  sheet.cells.push(['', h.date, '10:30', 'Ardit Kola', 'Pending', 'Fictional Patient', '+355000000002', '', 'Fizioterapi']);
  h.ctx.onEdit({ range: { getSheet: () => sheet } });
  assert.match(sheet.cells[2][0], /^[a-f0-9-]{36}$/);
});
function checkFormula(formula) {
  let depth = 0; let quoted = false;
  for (let index = 0; index < formula.length; index++) {
    const char = formula[index];
    if (char === '"') { if (quoted && formula[index + 1] === '"') { index++; continue; } quoted = !quoted; }
    if (!quoted && char === '(') depth++;
    if (!quoted && char === ')') { depth--; assert.ok(depth >= 0, formula); }
  }
  assert.equal(quoted, false, formula); assert.equal(depth, 0, formula);
}
test('workspace setup preserves source records, uses actual tab IDs, preserves selectors and reruns without backups', () => {
  const h = harness(); h.sheets.MoveWell.cells.push(['', h.date, '09:00', 'Elira Hoxha', 'Pending', 'Fictional Patient', '+355000000001', 'Private Notes', 'Konsultë']);
  const before = JSON.stringify([h.sheets.MoveWell.cells, h.sheets.Blocks.cells]);
  h.ctx.setupReceptionWorkspace();
  assert.equal(JSON.stringify([h.sheets.MoveWell.cells, h.sheets.Blocks.cells]), before);
  for (const name of ['Daily_Schedule','Weekly_Schedule','Monthly_Overview','Tomorrow_Reminders']) {
    assert.ok(h.sheets[name]); Object.values(h.sheets[name].formulas).forEach(checkFormula);
    assert.ok(h.sheets[name].formulas['2:1'].includes('#gid=' + h.sheets.Daily_Schedule.getSheetId()));
    assert.ok(h.sheets[name].formulas['7:1'].includes('WARNING'));
  }
  h.sheets.Daily_Schedule.getRange('B4').setValue(new Date(h.date + 'T12:00:00Z'));
  const count = Object.keys(h.sheets).length; h.ctx.setupReceptionWorkspace();
  assert.equal(Object.keys(h.sheets).length, count);
  assert.equal(h.sheets.Daily_Schedule.getRange('B4').getValue().toISOString().slice(0,10), h.date);
  assert.ok(h.sheets.Tomorrow_Reminders.formulas['5:2'].includes('TODAY()+1'));
  assert.ok(h.sheets.Tomorrow_Reminders.formulas['10:1'].includes('S2:S="confirmed"'));
  assert.equal(h.sheets.Weekly_Schedule.formulas['2:16'].includes('HSTACK(dateValues,timeValues,people,statuses,invalid,ids,patients'), false);
  assert.equal(h.sheets.Monthly_Overview.formulas['2:16'].includes('HSTACK(dateValues,timeValues,people,statuses,invalid,ids,patients'), false);
});
test('workspace validates source headers before creating views and backs up replaced view content', () => {
  const h = harness(); const original = h.sheets.Blocks; delete h.sheets.Blocks;
  assert.throws(() => h.ctx.setupReceptionWorkspace(), /Missing tabs/); assert.equal(h.sheets.Daily_Schedule, undefined);
  h.sheets.Blocks = original; h.ctx.setupReceptionWorkspace();
  h.sheets.Daily_Schedule.getRange('P2').setFormula('=1');
  h.sheets.Daily_Schedule.getRange('B4').setValue(h.date); h.ctx.setupReceptionWorkspace();
  assert.ok(Object.keys(h.sheets).some(name => name.startsWith('Daily_Schedule_backup_')));
  assert.equal(h.sheets.Daily_Schedule.getRange('B4').getValue().toISOString().slice(0,10), h.date);
});
test('reception calendar arithmetic handles Monday weeks, leap years and year transitions', () => {
  const ts = require('typescript'); const code = ts.transpileModule(fs.readFileSync('src/reception-calendar.ts','utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const ctx = { exports: {}, require: () => ({ specialists: ['Elira Hoxha'], tiranaDate: () => '2026-12-18' }) }; vm.createContext(ctx); vm.runInContext(code, ctx);
  const { weekStart, shiftDate, monthDates, shiftMonth } = ctx.exports;
  assert.equal(weekStart('2026-12-20'), '2026-12-14'); assert.equal(weekStart('2026-12-21'), '2026-12-21');
  assert.equal(shiftDate('2026-12-31',1), '2027-01-01'); assert.equal(shiftDate('2024-02-28',1), '2024-02-29');
  assert.equal(shiftMonth('2026-12-31',1), '2027-01-01');
  const dates = monthDates('2024-02-15'); assert.equal(dates.length,42); assert.ok(dates.includes('2024-02-29')); assert.equal(new Date(dates[0]+'T12:00:00Z').getUTCDay(),1);
});
test('setup backs up incompatible tabs without discarding their records', () => {
  const h = harness(); h.sheets.MoveWell.cells = [['Old header'], ['Fictional old record']];
  h.ctx.setupMoveWell();
  const backup = Object.values(h.sheets).find(s => s.name.startsWith('MoveWell_backup_'));
  assert.equal(backup.cells[1][0], 'Fictional old record');
  assert.equal(h.sheets.MoveWell.cells[0][0], 'Old header');
  assert.equal(h.sheets.MoveWell.cells[0][1], 'ID');
});
