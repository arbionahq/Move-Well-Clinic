import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { type Language } from '@/content';
import { appointmentContent } from '@/appointment-content';
import { availableTimes, serviceLabel, servicePrice, services, specialists, submitRequest, times, tiranaDate, type AppointmentValues } from '@/appointments';
import '@/appointment.css';

const emptyValues: AppointmentValues = { service: '', specialist: '', date: '', time: '', name: '', phone: '', message: '', permission: false };
export default function AppointmentForm({ language }: { language: Language }) {
  const t = appointmentContent[language];
  const [values, setValues] = useState<AppointmentValues>(emptyValues);
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<string[]>([]);
  const [slots, setSlots] = useState<string[]>([]);
  const [availability, setAvailability] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<'failure' | 'conflict' | 'invalid' | 'notVerified' | null>(null);
  const [done, setDone] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const submission = useRef({ signature: '', key: '', uncertain: false });
  useEffect(() => {
    let active = true;
    if (!values.specialist || !values.date || values.date < tiranaDate() || values.date > tiranaDate(90)) { setAvailability('idle'); setSlots([]); return; }
    async function load() {
      setAvailability('loading');
      try { const result = await availableTimes(values.specialist, values.date); if (active) { setSlots(result); setAvailability('ready'); setValues(previous => previous.time && !result.includes(previous.time) && !submission.current.uncertain ? { ...previous, time: '' } : previous); } }
      catch { if (active) { setSlots([]); setAvailability('error'); } }
    }
    void load();
    const timer = window.setInterval(() => { if (!document.hidden) void load(); }, 30000);
    const focus = () => { if (!document.hidden) void load(); };
    window.addEventListener('focus', focus); document.addEventListener('visibilitychange', focus);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', focus); document.removeEventListener('visibilitychange', focus); };
  }, [values.specialist, values.date, refresh]);

  function update<K extends keyof AppointmentValues>(key: K, value: AppointmentValues[K]) {
    setValues(previous => ({ ...previous, [key]: value, ...(['specialist', 'date'].includes(key) ? { time: '' } : {}) }));
    setErrors(previous => previous.filter(error => error !== key));
    submission.current.uncertain = false;
    setStatus(null);
  }
  function detailErrors() {
    const invalid = [];
    if (!services.includes(values.service)) invalid.push('service');
    if (!specialists.includes(values.specialist)) invalid.push('specialist');
    if (!values.date || values.date < tiranaDate() || values.date > tiranaDate(90)) invalid.push('date');
    if (!times.includes(values.time) || availability !== 'ready' || !slots.includes(values.time)) invalid.push('time');
    return invalid;
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (step === 1) {
      const invalid = detailErrors(); setErrors(invalid);
      if (!invalid.length) { setStep(2); setStatus(null); window.requestAnimationFrame(() => heading.current?.focus()); }
      return;
    }
    const invalid = [];
    if (values.name.trim().length < 2 || values.name.trim().length > 100) invalid.push('name');
    if (!/^\+[1-9][0-9]{6,14}$/.test(values.phone.replace(/[\s()-]/g, ''))) invalid.push('phone');
    if (values.message.length > 300) invalid.push('message');
    if (!values.permission) invalid.push('permission');
    setErrors(invalid);
    if (invalid.length) return;
    const signature = JSON.stringify(values);
    if (submission.current.signature !== signature) submission.current = { signature, key: crypto.randomUUID(), uncertain: false };
    setBusy(true); setStatus(null);
    try {
      if (!submission.current.uncertain) {
        let current: string[];
        try { current = await availableTimes(values.specialist, values.date); }
        catch { setAvailability('error'); setSlots([]); setStatus('notVerified'); setStep(1); return; }
        setSlots(current); setAvailability('ready');
        if (!current.includes(values.time)) { setValues(previous => ({ ...previous, time: '' })); setStatus('conflict'); setStep(1); return; }
      }
      submission.current.uncertain = true;
      const result = await submitRequest(values, submission.current.key);
      submission.current.uncertain = false;
      if (result === 'received') { setDone(true); setValues(emptyValues); }
      else { setStatus(result === 'unavailable' ? 'conflict' : 'invalid'); setStep(1); setRefresh(value => value + 1); }
    } catch { setStatus('failure'); }
    finally { setBusy(false); window.requestAnimationFrame(() => heading.current?.focus()); }
  }
  const errorText = (key: string) => key === 'message' ? t.invalidMessage : key === 'date' ? t.invalidDate : key === 'time' ? t.invalidTime : key === 'name' ? t.invalidName : key === 'phone' ? t.invalidPhone : key === 'permission' ? t.consentError : t.required;
  const error = (key: string) => errors.includes(key) ? <p className="error" id={`${key}-error`} role="alert">{errorText(key)}</p> : null;
  const invalidProps = (key: string) => ({ 'aria-invalid': errors.includes(key), 'aria-describedby': errors.includes(key) ? `${key}-error` : undefined });
  return <div id="appointment-form" className="appointment-card" tabIndex={-1}>
    {done ? <div className="success" role="status"><CheckCircle2 size={44} /><h3 ref={heading} tabIndex={-1}>{t.success}</h3><p>{t.successText}</p><p className="form-note lesson-note">{t.lessonNote}</p><button className="button primary" onClick={() => { setDone(false); setStep(1); setErrors([]); submission.current = { signature: '', key: '', uncertain: false }; }}>{t.another}<ArrowRight size={18} /></button></div> : <form onSubmit={submit} noValidate aria-busy={busy}>
      <h3>{t.title}</h3><p className="form-note"><Info size={17} />{t.note}</p>
      <ol className="appointment-progress" aria-label={t.title}><li aria-current={step === 1 ? 'step' : undefined}><span>1</span>{t.details}</li><li aria-current={step === 2 ? 'step' : undefined}><span>2</span>{t.contact}</li></ol>
      <h4 ref={heading} tabIndex={-1}>{t.step} {step} {t.of} 2 — {step === 1 ? t.details : t.contact}</h4>
      {status && <p className="request-error" role="alert">{t[status]}</p>}
      <fieldset disabled={busy} className="appointment-fields">
      {step === 1 ? <>
        <label htmlFor="service">{t.service}</label><select id="service" value={values.service} onChange={event => update('service', event.target.value)} {...invalidProps('service')}><option value="">{t.choose}</option>{services.map(service => <option key={service} value={service}>{serviceLabel(service, language)} — {servicePrice(language, service)}</option>)}</select>{values.service && <p className="treatment-price">{serviceLabel(values.service, language)} — {servicePrice(language, values.service)}</p>}{error('service')}
        <label htmlFor="specialist">{t.specialist}</label><select id="specialist" value={values.specialist} onChange={event => update('specialist', event.target.value)} {...invalidProps('specialist')}><option value="">{t.choose}</option>{specialists.map(person => <option key={person} value={person}>{person}</option>)}</select>{error('specialist')}
        <label htmlFor="appointment-date">{t.date}</label><input id="appointment-date" type="date" min={tiranaDate()} max={tiranaDate(90)} value={values.date} onChange={event => update('date', event.target.value)} {...invalidProps('date')} />{error('date')}
        <fieldset className="slot-fieldset" {...invalidProps('time')}><legend>{t.time}</legend><p className="time-zone">{t.zone}</p>
          {availability === 'idle' ? <p className="availability-message">{t.selectFirst}</p> : <>{availability === 'ready' && <div className="time-slots">{times.map(time => { const free = availability === 'ready' && slots.includes(time); return <button key={time} type="button" disabled={!free} aria-pressed={values.time === time} onClick={() => update('time', time)} className={values.time === time && free ? 'selected' : ''} aria-label={`${time} — ${free ? t.available : t.unavailable}`}><strong>{time}</strong><small>{free ? t.available : t.unavailable}</small></button>; })}</div>}{availability === 'loading' && <p className="availability-message" role="status">{t.loading}</p>}{availability === 'error' && <div role="alert"><p className="error">{t.availabilityError}</p><button type="button" className="text-link retry-availability" onClick={() => setRefresh(value => value + 1)}>{t.retry}</button></div>}{availability === 'ready' && !slots.length && <p className="availability-message" role="status">{t.noTimes}</p>}</>}
        </fieldset>{error('time')}<button className="button primary" type="submit">{t.next}<ArrowRight size={18} /></button>
      </> : <>
        <div className="appointment-summary" aria-label={t.summary}><strong>{serviceLabel(values.service, language)} — <em className="treatment-price">{servicePrice(language, values.service)}</em></strong><span>{values.specialist}</span><span>{values.date} · {values.time} · Europe/Tirane</span></div>
        <label htmlFor="name">{t.name}</label><input id="name" autoComplete="off" maxLength={100} placeholder={t.namePlaceholder} value={values.name} onChange={event => update('name', event.target.value)} {...invalidProps('name')} />{error('name')}
        <label htmlFor="telephone">{t.phone}</label><input id="telephone" type="tel" autoComplete="off" maxLength={25} placeholder={t.phonePlaceholder} value={values.phone} onChange={event => update('phone', event.target.value)} {...invalidProps('phone')} />{error('phone')}
        <label htmlFor="patient-message">{t.message}</label><textarea id="patient-message" maxLength={300} rows={3} value={values.message} onChange={event => update('message', event.target.value)} {...invalidProps('message')} aria-describedby={errors.includes('message') ? 'message-hint message-error' : 'message-hint'} /><p id="message-hint" className="time-zone">{t.messageHint} ({values.message.length}/300)</p>{error('message')}
        <label className="permission-label" htmlFor="contact-permission"><input id="contact-permission" type="checkbox" required checked={values.permission} onChange={event => update('permission', event.target.checked)} {...invalidProps('permission')} /><span>{t.permission}</span></label>{error('permission')}
        <p className="time-zone">{t.privacy}</p><div className="request-form-actions"><button className="request-back" type="button" onClick={() => { setStep(1); setErrors([]); heading.current?.focus(); }}>{t.back}</button><button className="button primary" type="submit">{busy ? t.sending : status === 'failure' ? t.retry : t.submit}<ArrowRight size={18} /></button></div>
      </>}
      </fieldset>
    </form>}
  </div>;
}
