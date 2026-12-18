import { useEffect, useRef, useState } from 'react';
import { type Language } from '@/content';
import { availableTimes, scriptRequest, receptionRequest, services, serviceLabel, servicePrice, specialists, times, tiranaDate, type Booking, type ReceptionData } from '@/appointments';
import { receptionContent } from '@/reception-content';
import appsScript from '@/../Code.gs?raw';
import ReceptionOverview, { type ReceptionView } from '@/ReceptionOverview';
import '@/staff.css';

export default function StaffPortal({ language, setLanguage }: { language: Language; setLanguage: (language: Language) => void }) {
  const t = receptionContent[language];
  const say = (sq: string, en: string) => language === 'sq' ? sq : en;
  const [password, setPassword] = useState('');
  const [data, setData] = useState<ReceptionData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'appointment' | 'block' | 'reschedule' | 'service' | null>(null);
  const [edit, setEdit] = useState<Booking | null>(null);
  const request = useRef({ signature: '', id: '' });
  const [filter, setFilter] = useState(tiranaDate());
  const [view, setView] = useState<ReceptionView>('day');
  const [date, setDate] = useState(tiranaDate());
  const [specialist, setSpecialist] = useState(specialists[0]);
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [service, setService] = useState(services[0]);
  const [status, setStatus] = useState<'Pending' | 'Confirmed'>('Pending');
  const [permission, setPermission] = useState(false);
  const [slots, setSlots] = useState<string[] | null>(null);
  const generation = useRef(0);
  const lastActivity = useRef(Date.now());
  function lock() {
    generation.current++; setPassword(''); setData(null); setMode(null); setEdit(null); setSlots(null); setNotes(''); setName(''); setPhone(''); setTime(''); setDate(tiranaDate()); setSpecialist(specialists[0]); setService(services[0]); setStatus('Pending'); setPermission(false); setFilter(tiranaDate()); setView('day'); setError(''); setBusy(false); request.current = { signature: '', id: '' };
  }
  useEffect(() => {
    if (!data) return;
    const checkExpiry = () => { if (Date.now() - lastActivity.current >= 30 * 60 * 1000) lock(); };
    const activity = () => { if (Date.now() - lastActivity.current >= 30 * 60 * 1000) lock(); else lastActivity.current = Date.now(); };
    const timer = window.setInterval(checkExpiry, 10000);
    window.addEventListener('pointerdown', activity); window.addEventListener('keydown', activity); window.addEventListener('scroll', activity); window.addEventListener('focus', checkExpiry); document.addEventListener('visibilitychange', checkExpiry);
    return () => { window.clearInterval(timer); window.removeEventListener('pointerdown', activity); window.removeEventListener('keydown', activity); window.removeEventListener('scroll', activity); window.removeEventListener('focus', checkExpiry); document.removeEventListener('visibilitychange', checkExpiry); };
  }, [data]);
  async function act(action = 'list', values: Record<string, unknown> = {}) {
    const current = generation.current; lastActivity.current = Date.now();
    setBusy(true); setError('');
    try { const result = await receptionRequest(password, action, values); if (current !== generation.current) return; setData(result); setMode(null); setEdit(null); setSlots(null); }
    catch (e) {
      if (current !== generation.current) return;
      const message = e instanceof Error ? e.message : '';
      setError(message === 'unauthorized' ? t.denied : message === 'stale' ? say('Takimi është ndryshuar. Rifresko dhe hap sërish përpara ruajtjes.', 'This record changed. Refresh and reopen it before saving.') : message === 'invalid' ? t.fixInvalid : message === 'unavailable' ? t.blockConflict : say('Nuk u verifikua. Kontrollo lidhjen dhe rreshtat që kërkojnë korrigjim; të dhënat mbeten në formular.', 'Not verified. Check the connection and rows requiring correction; your details remain in the form.'));
      if (message === 'unauthorized') { lock(); setError(t.denied); }
    } finally { if (current === generation.current) setBusy(false); }
  }
  async function check() {
    const current = generation.current;
    setBusy(true); setSlots(null); setTime(''); setError('');
    try {
      if (edit) { const result = await scriptRequest({ action: 'availability', password, id: edit.id, specialist, date }); if (!Array.isArray(result.times) || !result.times.every((s: unknown) => typeof s === 'string' && times.includes(s))) throw new Error('availability'); if (current === generation.current) setSlots(result.times); }
      else { const result = await availableTimes(specialist, date); if (current === generation.current) setSlots(result); }
    } catch { if (current === generation.current) setError(say('Nuk u verifikua. Kontrollo lidhjen dhe problemet e rreshtave më poshtë.', 'Not verified. Check the connection and spreadsheet issues below.')); } finally { if (current === generation.current) setBusy(false); }
  }
  function open(next: typeof mode, row: Booking | null = null) {
    setMode(next); setEdit(row); request.current = { signature: '', id: '' }; setDate(row?.date || tiranaDate()); setSpecialist(row?.specialist || specialists[0]); setTime(''); setNotes(''); setName(''); setPhone(''); setService(row?.service || services[0]); setStatus('Pending'); setPermission(false); setSlots(null); setError('');
  }
  function save(event: React.FormEvent) {
    event.preventDefault(); if (busy) return;
    if (mode === 'appointment' && !/^\+[1-9][0-9]{6,14}$/.test(phone.replace(/[\s()-]/g, ''))) { setError(say('Vendos numrin me +, kodin e shtetit dhe 7–15 shifra.', 'Enter +, the country code and a valid 7–15 digit number.')); return; }
    const values = { date, time, specialist, notes, reason: notes, name, phone, service, status, permission };
    const signature = JSON.stringify(values);
    if (request.current.signature !== signature) request.current = { signature, id: crypto.randomUUID() };
    void act(mode === 'service' ? 'editService' : mode === 'reschedule' ? 'reschedule' : mode === 'appointment' ? 'addAppointment' : 'addBlock', { ...values, id: edit?.id || request.current.id, revision: edit?.revision });
  }
  const [copyStatus, setCopyStatus] = useState<'success' | 'error' | null>(null);
  async function copyScript() {
    try { await navigator.clipboard.writeText(appsScript); setCopyStatus('success'); }
    catch { setCopyStatus('error'); }
  }
  function whatsapp(row: Booking, reminder = false) {
    const prefix = reminder ? say('Kujtesë për takimin', 'Appointment reminder') : row.status === 'Cancelled' ? say('Takimi është anuluar', 'Appointment cancelled') : row.status === 'Pending' ? say('Kërkesa për takim është në pritje; nuk është konfirmuar', 'Appointment request pending; not confirmed') : say('Takimi është konfirmuar', 'Appointment confirmed');
    const message = `${prefix}: MoveWell — ${row.name}, ${serviceLabel(row.service, language)}, ${row.specialist}, ${row.date} ${row.time} (Europe/Tirane).`;
    return `https://wa.me/${row.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
  }
  const displayDate = view === 'reminders' ? tiranaDate(1) : filter || tiranaDate();
  const displayBookings = data?.bookings.filter(row => row.date === displayDate && (view !== 'reminders' || row.status === 'Confirmed')).sort((a, b) => a.time.localeCompare(b.time) || a.specialist.localeCompare(b.specialist)) || [];
  const detailView = !mode && (view === 'day' || view === 'reminders');
  const international = (row: Booking) => /^\+[1-9][0-9]{6,14}$/.test(row.phone) && row.name.length >= 2 && /^\d{4}-\d{2}-\d{2}$/.test(row.date) && times.includes(row.time) && specialists.includes(row.specialist);
  return <main className="staff-page">
    <div className="staff-top"><a href="/" onClick={event => { if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return; event.preventDefault(); window.history.pushState({}, '', '/'); window.dispatchEvent(new PopStateEvent('popstate')); window.scrollTo(0, 0); }}>← {t.home}</a><button onClick={() => setLanguage(language === 'sq' ? 'en' : 'sq')} aria-label={t.language}>{language === 'sq' ? 'EN' : 'SQ'}</button></div>
    <section className="staff-setup"><h2>{say('Konfigurimi', 'Setup')}</h2><p>{say('Ky është versioni i skriptit i përfshirë me website-in; nuk merr ndryshimet e bëra veçmas në Google Apps Script.', 'This is the script bundled with the website; it does not retrieve separate edits made in Google Apps Script.')}</p><button type="button" className="button primary" onClick={() => void copyScript()}>{say('Kopjo skriptin', 'Copy script')}</button>{copyStatus && <p role={copyStatus === 'error' ? 'alert' : 'status'}>{copyStatus === 'success' ? say('Skripti u kopjua.', 'Script copied.') : say('Kopjimi dështoi. Shkarko skriptin ose zgjidh tekstin më poshtë dhe kopjoje manualisht.', 'Copy failed. Download the script or select the text below and copy manually.')}</p>}<a className="text-link" href={`data:text/plain;charset=utf-8,${encodeURIComponent(appsScript)}`} download="Code.gs">{say('Shkarko Code.gs', 'Download Code.gs')}</a>
    <details><summary>{say('Shfaq kodin për kopjim', 'Show script to copy')}</summary><p>{say('Zëvendëso Code.gs në Apps Script, ekzekuto setupMoveWell dhe publiko New version të deployment ekzistues. Vendos STAFF_PASSWORD (16–200 karaktere) te Script properties. Për konfigurimin e parë: hap spreadsheet-in → Extensions → Apps Script, ngjit kodin, ekzekuto setupMoveWell, mirato lejet dhe publiko Web App si Me me access Anyone. SPREADSHEET_ID plotësohet automatikisht; spreadsheet-i mbetet privat. Lidh URL /exec përmes VITE_APPS_SCRIPT_URL. Publiko ndryshimet e website-it në Netlify.', 'Replace Code.gs in Apps Script, run setupMoveWell and deploy a New version of the existing deployment. Set STAFF_PASSWORD (16–200 characters) in Script properties. First setup: open the spreadsheet → Extensions → Apps Script, paste the code, run setupMoveWell, authorize and deploy Web App as Me with access Anyone. SPREADSHEET_ID initializes automatically; keep the spreadsheet private. Connect the /exec URL through VITE_APPS_SCRIPT_URL. Publish website changes to Netlify.')}</p><textarea readOnly value={appsScript} aria-label="Code.gs" onFocus={e => e.target.select()} className="script-copy" /></details><p>{say('Access Anyone lejon kërkesa dhe orare publike, jo të dhëna pacientësh. Stafi nuk gjeneron ID dhe nuk konfiguron trigger shtesë. Për përditësime, ekzekuto setupMoveWell kur ndryshojnë kolonat, validimi, konvertimi ose lidhjet; publiko New version me të njëjtën URL dhe website-in veçmas. Ndryshimet e përditshme nuk kërkojnë deployment.', 'Anyone access permits public requests and availability, not patient records. Staff do not generate IDs or configure extra triggers. For updates, run setupMoveWell when columns, validation, conversion or link formatting change; deploy a New version with the same URL and publish the website separately. Everyday edits need no deployment.')}</p><p>{say('Për pamjet në Sheets: zëvendëso dhe ruaj skriptin, zgjidh setupReceptionWorkspace, Run, mirato lejet dhe kthehu te Sheets. Website-i nuk ndryshon vetë spreadsheet-in. Pamjet rifreskohen me formula; për ndryshime të backend-it publiko New version me të njëjtën URL.', 'For Sheet views: replace and save the script, select setupReceptionWorkspace, Run, authorize and return to Sheets. Website updates do not change the spreadsheet. Views refresh through formulas; backend changes require a New version with the same URL.')}</p></section>
    <details className="staff-setup"><summary>{say('Udhëzuesi i numëruar për studentët', 'Numbered student setup guide')}</summary><ol>{[
      say('Hap spreadsheet-in privat të synuar me llogarinë Google të klinikës.', 'Open the intended private spreadsheet with the clinic Google account.'),
      'Extensions → Apps Script.',
      say('Ngjit Code.gs të plotë nga shkarkimi/kopjimi sipër dhe ruaje.', 'Paste the complete Code.gs from the download/copy above and save.'),
      say('Te Script properties vendos STAFF_PASSWORD unik me të paktën 16 karaktere (maksimumi 200). Nuk është fjalëkalimi Google.', 'In Script properties set a unique STAFF_PASSWORD of at least 16 characters (maximum 200). It is not the Google account password.'),
      say('Vendos Europe/Tirane, ekzekuto setupMoveWell për konfigurimin fillestar dhe mirato Google.', 'Set Europe/Tirane, run setupMoveWell for initial setup and authorize Google.'),
      say('Ekzekuto setupReceptionWorkspace për pamjet. Ky version nuk i krijon në setupMoveWell; duhet ekzekutim i veçantë.', 'Run setupReceptionWorkspace for derived views. This version does not create them in setupMoveWell; a separate run is required.'),
      say('Deploy → Web app, execute as Me, access Anyone.', 'Deploy → Web app, execute as Me, access Anyone.'),
      say('Spreadsheet-i vetë mbetet Restricted.', 'Keep the spreadsheet itself Restricted.'),
      say('Kopjo URL e deployment që mbaron me /exec.', 'Copy the deployment URL ending in /exec.'),
      say('Lidhe përmes VITE_APPS_SCRIPT_URL dhe publiko website-in në Netlify.', 'Connect through VITE_APPS_SCRIPT_URL and publish the website on Netlify.')
    ].map((step, index) => <li key={index}>{step}</li>)}</ol><p>{say('Përditësime: zëvendëso dhe ruaj skriptin; setupReceptionWorkspace rifreskon pamjet. setupMoveWell përsëritet vetëm kur përditësimi e kërkon. Ndryshimet backend kërkojnë New version të web app ekzistues për të ruajtur URL. Rezervimet rutinë nuk kërkojnë deployment ose trigger shtesë për onEdit.', 'Updates: replace and save the script; setupReceptionWorkspace refreshes views. Repeat setupMoveWell only when the update requires it. Backend changes require a New version of the existing web app to preserve its URL. Routine bookings need no deployment or extra onEdit trigger.')}</p><p>{say('Puna ditore: Daily_Schedule → sot në B4 → shqyrto Pending. Rezervimet ndryshohen vetëm te MoveWell; mungesat vetëm te Blocks. Planifiko me Weekly/Monthly; Tomorrow_Reminders vetëm Confirmed të nesërme. WhatsApp përgatit mesazhe; stafi i dërgon manualisht.', 'Daily workflow: Daily_Schedule → today in B4 → review Pending. Edit bookings only in MoveWell; absences only in Blocks. Plan with Weekly/Monthly; Tomorrow_Reminders contains tomorrow’s Confirmed appointments. WhatsApp prepares messages; staff send manually.')}</p></details>
    <h1>MoveWell · {t.title}</h1><p>{t.privacy}</p><p>{say('Recepsioni i website-it kyçet pas 30 minutash pa aktivitet. Google Sheets nuk kyçet.', 'Website reception locks after 30 minutes without activity. Google Sheets is not locked.')}</p>{error && <p className="staff-message" role="alert">{error}</p>}
    {!data ? <form className="staff-login" onSubmit={e => { e.preventDefault(); void act(); }}><label htmlFor="staff-password">{t.password}</label><input id="staff-password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /><button className="button primary" disabled={busy}>{busy ? t.loading : t.login}</button></form> : <>
      {!mode && <ReceptionOverview language={language} data={data} view={view} selected={filter || tiranaDate()} onChange={(next, selected) => { setView(next); setFilter(selected); setMode(null); setEdit(null); }} />}<div className="staff-toolbar"><button onClick={lock}>{t.logout}</button><button disabled={busy} onClick={() => void act()}>{busy ? t.loading : t.refresh}</button><button disabled={busy} onClick={() => open('appointment')}>{t.addAppointment}</button><button disabled={busy} onClick={() => open('block')}>{t.add}</button></div>
      {mode && <form className="staff-editor" onSubmit={save}>
        <h2>{mode === 'appointment' ? t.addAppointment : mode === 'block' ? t.add : mode === 'service' ? say('Ndrysho shërbimin', 'Edit service') : t.reschedule}</h2>
        {mode === 'appointment' && <><label>{t.patient}<input required minLength={2} maxLength={100} value={name} onChange={e => setName(e.target.value)} /></label><label>{t.phone}<input required type="tel" placeholder="+355…" value={phone} onChange={e => setPhone(e.target.value)} /></label></>}
        {(mode === 'appointment' || mode === 'service') && <label>{say('Shërbimi', 'Service')}<select required value={service} onChange={e => setService(e.target.value)}>{services.map(s => <option key={s} value={s}>{serviceLabel(s, language)} — {servicePrice(language, s)}</option>)}</select></label>}
        {mode !== 'service' && <>
          <label>{t.date}<input required type="date" min={tiranaDate()} max={tiranaDate(90)} value={date} onChange={e => { setDate(e.target.value); setSlots(null); setTime(''); }} /></label>
          <label>{t.specialist}<select value={specialist} onChange={e => { setSpecialist(e.target.value); setSlots(null); setTime(''); }}>{specialists.map(s => <option key={s}>{s}</option>)}</select></label>
          {mode !== 'block' && <button type="button" disabled={busy} onClick={() => void check()}>{t.check}</button>}
          <label>{t.time}<select required disabled={busy || (mode !== 'block' && slots === null)} value={time} onChange={e => setTime(e.target.value)}><option value="">{t.select}</option>{(mode === 'block' ? [...times, 'ALL'] : slots || []).map(s => <option key={s} value={s}>{s === 'ALL' ? t.all : s}</option>)}</select></label>
          {mode !== 'block' && slots === null && <p>{say('Nuk u verifikua — kontrollo oraret përpara ruajtjes.', 'Not verified — check availability before saving.')}</p>}{slots?.length === 0 && <p>{t.noTimes}</p>}
        </>}
        {mode === 'appointment' && <><label>{t.status}<select value={status} onChange={e => setStatus(e.target.value as 'Pending' | 'Confirmed')}><option value="Pending">{t.Pending}</option><option value="Confirmed">{t.Confirmed}</option></select></label><label>{t.optionalNotes}<input maxLength={200} value={notes} onChange={e => setNotes(e.target.value)} /></label><label className="staff-permission"><input type="checkbox" required checked={permission} onChange={e => setPermission(e.target.checked)} />{t.permission}</label></>}
        {mode === 'block' && <label>{t.reason}<input maxLength={200} value={notes} onChange={e => setNotes(e.target.value)} /></label>}
        <div className="staff-toolbar"><button type="submit" disabled={busy || (mode !== 'service' && !time)}>{t.save}</button><button type="button" disabled={busy} onClick={() => setMode(null)}>{t.close}</button></div>
      </form>}
      <p>{say('Kontrollo dhe dërgo mesazhin manualisht në WhatsApp. Hapja e lidhjes nuk dërgon mesazh.', 'Review and send the message manually in WhatsApp. Opening a link does not send a message.')}</p>{detailView && <><h2>{view === 'reminders' ? say('Kujtesat për nesër', 'Tomorrow reminders') : t.bookings}</h2>
      <div className="staff-table-wrap"><table><thead><tr><th>{t.patient}</th><th>{t.date} / {t.time}</th><th>{t.specialist}</th><th>{say('Shërbimi', 'Service')}</th><th>{t.status}</th><th>{t.notes}</th><th>{say('Veprime', 'Actions')}</th></tr></thead><tbody>{displayBookings.map(row => <tr key={`${row.id}-${row.row}`}><td>{row.name}<br />{row.phone}<small>{say('Rreshti', 'Row')} {row.row}</small></td><td>{row.date}<br />{row.time}</td><td>{row.specialist}</td><td>{row.service ? serviceLabel(row.service, language) : say('Shërbimi historik i papërcaktuar', 'Historical service unspecified')}<details><summary>{say('Ndrysho', 'Edit')}</summary><button disabled={busy} onClick={() => open('service', row)}>{say('Ndrysho shërbimin', 'Edit service')}</button></details></td><td><span className={`status-${row.status.toLowerCase()}`}>{t[row.status]}</span></td><td>{row.notes}</td><td><div className="staff-row-actions">{row.status === 'Pending' && <button disabled={busy} onClick={() => void act('confirm', { id: row.id, revision: row.revision })}>{t.confirm}</button>}{row.status !== 'Cancelled' && <><button disabled={busy} onClick={() => { if (window.confirm(t.confirmCancel)) void act('cancel', { id: row.id, revision: row.revision }); }}>{t.cancel}</button><button disabled={busy} onClick={() => open('reschedule', row)}>{t.reschedule}</button></>}{international(row) && <a href={whatsapp(row)} target="_blank" rel="noopener noreferrer">{row.status === 'Pending' ? say('WhatsApp kërkesa', 'WhatsApp request') : row.status === 'Cancelled' ? say('WhatsApp anulimi', 'WhatsApp cancellation') : t.whatsapp}</a>}{international(row) && row.status === 'Confirmed' && <a href={whatsapp(row, true)} target="_blank" rel="noopener noreferrer">{say('WhatsApp kujtesë', 'WhatsApp reminder')}</a>}{!international(row) && <span>{say('Për WhatsApp vendos numrin me + dhe kodin e shtetit në Sheets.', 'For WhatsApp, correct the number to include + and country code in Sheets.')}</span>}{/^\+?[0-9]{7,15}$/.test(row.phone) && <a href={`tel:${row.phone}`}>{t.call}</a>}</div></td></tr>)}</tbody></table></div>
      {!displayBookings.length && <p>{t.empty}</p>}</>}{!mode && view === 'day' && <><p>{t.manual}</p><h2>{t.blocks}</h2>
      <div className="staff-table-wrap"><table><thead><tr><th>{t.date}</th><th>{t.time}</th><th>{t.specialist}</th><th>{t.status}</th><th>{t.reason}</th><th /></tr></thead><tbody>{data.blocks.filter(row => row.date === displayDate).sort((a, b) => a.specialist.localeCompare(b.specialist) || a.time.localeCompare(b.time)).map(row => <tr key={`${row.id}-${row.row}`}><td>{row.date}</td><td>{row.time === 'ALL' ? t.all : row.time}</td><td>{row.specialist}</td><td>{row.active ? t.active : t.inactive}</td><td>{row.reason}</td><td><button disabled={busy} onClick={() => void act('toggleBlock', { id: row.id, active: !row.active, revision: row.revision })}>{t.toggle}</button></td></tr>)}</tbody></table></div></>}
      {data.issues.length > 0 && <section className="staff-message"><h2>{t.issues}</h2><ul>{data.issues.map((issue, i) => <li key={i}>{issue.tab} · {say('Rreshti', 'Row')} {issue.row} · {issue.field}: {issue.code === 'conflict' ? t.conflict : issue.code === 'duplicate' ? t.duplicate : t.invalid}. {issue.code === 'conflict' ? t.fixConflict : issue.code === 'duplicate' ? t.fixDuplicate : t.fixInvalid}</li>)}</ul></section>}
      <details><summary>{say('Udhëzuesi i hyrjes manuale', 'Manual entry guide')}</summary><p>{say('Në Sheets plotëso Date, Time, Specialist, Status, Patient Name, Phone dhe Service. Mos shkruaj ID: plotësohet automatikisht edhe gjatë ngjitjes së shumë rreshtave. Për kalendarin kliko dy herë një qelizë Date me validim; nuk qëndron gjithmonë i hapur. Phone duhet të ketë + dhe kodin e shtetit për WhatsApp. Rifresko pas ndryshimeve. Mos ndrysho të njëjtin takim gjatë ruajtjes nga website-i. Ndryshimet e përditshme nuk kërkojnë deployment.', 'In Sheets enter Date, Time, Specialist, Status, Patient Name, Phone and Service. Do not type ID: it fills automatically, including multi-row pastes. Double-click a validated Date cell to open its calendar; it is not permanently visible. Phone needs + and country code for WhatsApp. Refresh after changes. Avoid editing the same appointment during a website save. Everyday edits do not require deployment.')}</p></details>
    </>}
  </main>;
}
