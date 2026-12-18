import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type Language } from '@/content';
import { choiceLifetime, clearAnalyticsCookies, privacyKey, readChoice, startAnalytics, type PrivacyChoice } from '@/privacy';
import '@/privacy.css';

export default function PrivacyControls({ language, staff }: { language: Language; staff: boolean }) {
  const say = (sq: string, en: string) => language === 'sq' ? sq : en;
  const [choice, setChoice] = useState<PrivacyChoice | null>(() => { try { return readChoice(localStorage.getItem(privacyKey)); } catch { return null; } });
  const [optional, setOptional] = useState(false);
  const [error, setError] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const stop = useRef<() => void>(() => {});
  const id = import.meta.env.VITE_GA4_MEASUREMENT_ID || 'G-ZK7WF87JLM';
  useLayoutEffect(() => { stop.current(); stop.current = startAnalytics(id, choice?.analytics === true && !staff, choice?.expires || 0, window.location.pathname); if (!choice?.analytics || staff) clearAnalyticsCookies(); return () => stop.current(); }, [id, choice, staff]);
  useEffect(() => {
    const check = () => { if (choice && choice.expires <= Date.now()) { stop.current(); setChoice(null); try { localStorage.removeItem(privacyKey); } catch { setError(true); } } };
    const timer = window.setInterval(check, 1000);
    window.addEventListener('focus', check);
    const sync = (event: StorageEvent) => { if (event.key === privacyKey) { stop.current(); setChoice(readChoice(event.newValue)); } };
    window.addEventListener('storage', sync);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', check); window.removeEventListener('storage', sync); };
  }, [choice]);
  function save(analytics: boolean) {
    stop.current(); if (!analytics) clearAnalyticsCookies();
    const value = { analytics, expires: Date.now() + choiceLifetime };
    setError(false); try { localStorage.setItem(privacyKey, JSON.stringify(value)); } catch { setError(true); }
    setChoice(value); dialog.current?.close();
  }
  function open() { setOptional(choice?.analytics || false); dialog.current?.showModal(); }
  const notice = <><h3>{say('Njoftimi i privatësisë', 'Privacy notice')}</h3><p>{say('Ruajmë gjuhën dhe zgjedhjen e privatësisë në shfletues. Zgjedhja e privatësisë skadon pas 180 ditësh. Leja për kontakt për takimin është e veçantë dhe nuk aktivizon analitikën.', 'We store language and privacy choices in your browser. Privacy choices expire after 180 days. Appointment-contact permission is separate and does not enable analytics.')}</p><p>{say('Kërkesat për takim ruhen në Google Sheet privat të klinikës dhe përpunohen përmes Google Apps Script. Website-i publikohet në Netlify. Stafi komunikon manualisht në WhatsApp; hapja e lidhjes nuk dërgon mesazh.', 'Appointment requests are stored in the clinic’s private Google Sheet and processed through Google Apps Script. Netlify hosts the website. Staff communicate manually through WhatsApp; opening a link does not send a message.')}</p><p>{say('Google Analytics është opsional dhe aktivizohet vetëm me pranim dhe një ID të konfiguruar. Mat vetëm shikime të faqes publike, jo rezervime, klikime WhatsApp ose aktivitet recepsioni. Nuk dërgojmë emra, telefona, shërbime, mesazhe, formularë ose fjalëkalime. Mund ta tërheqësh pranimin këtu; ndalon ndjekjen e mëtejshme dhe pastron cookies të analitikës që website-i mund të fshijë.', 'Google Analytics is optional and activates only with acceptance and a configured ID. It measures public page views, not bookings, WhatsApp clicks or reception activity. We do not send names, phones, services, messages, form contents or passwords. Withdraw acceptance here to stop further tracking and remove analytics cookies accessible to this website.')}</p><p>{say('Mos përfshi diagnoza, histori mjekësore ose të dhëna të tjera të ndjeshme në mesazhin opsional.', 'Do not include diagnoses, medical history or other sensitive information in the optional message.')}</p><p>{say('PLACEHOLDER — Identiteti ligjor i klinikës, adresa ligjore, kontakti i privatësisë, periudhat e ruajtjes së rezervimeve/analitikës, baza ligjore, marrësit dhe transferimet ndërkombëtare, të drejtat dhe procedura e ankesave: për t’u plotësuar nga klinika para përdorimit real. Ky njoftim nuk është certifikim ligjor ose deklaratë pajtueshmërie GDPR.', 'PLACEHOLDER — Clinic legal identity, legal address, privacy contact, booking/analytics retention periods, legal basis, recipients and international transfers, rights and complaints procedure: to be completed by the clinic before real use. This notice is not legal certification or a claim of GDPR compliance.')}</p></>;
  return <>
    <button className="privacy-open" type="button" onClick={open}>{say('Cilësimet e privatësisë', 'Privacy settings')}</button>
    {!choice && <section className="privacy-banner" aria-label={say('Zgjedhjet e privatësisë', 'Privacy choices')}><h2>{say('Privatësia jote', 'Your privacy')}</h2><p>{say('Analitika opsionale ndihmon të kuptojmë vizitat. Rezervimi funksionon edhe nëse e refuzon.', 'Optional analytics helps us understand visits. Booking works even when you reject it.')}</p><div className="privacy-actions"><button onClick={() => save(true)}>{say('Prano opsionalet', 'Accept optional')}</button><button onClick={() => save(false)}>{say('Refuzo opsionalet', 'Reject optional')}</button><button onClick={open}>{say('Zgjidh preferencat', 'Choose preferences')}</button></div></section>}
    {error && <p className="privacy-error" role="alert">{say('Zgjedhja vlen për këtë vizitë, por nuk u ruajt në shfletues.', 'Your choice applies to this visit but could not be saved in the browser.')}</p>}
    <dialog ref={dialog} className="privacy-dialog" aria-labelledby="privacy-title"><div className="privacy-content"><h2 id="privacy-title">{say('Cilësimet e privatësisë', 'Privacy settings')}</h2><p>{say('Ruajtja e gjuhës dhe privatësisë përdoret për funksionimin e website-it. Analitika është opsionale.', 'Language and privacy storage support website operation. Analytics is optional.')}</p><label><input type="checkbox" checked={optional} onChange={event => setOptional(event.target.checked)} />{say('Lejo Google Analytics opsional', 'Allow optional Google Analytics')}</label>{!/^G-[A-Z0-9]+$/.test(id) && <p>{say('Analitika nuk është konfiguruar dhe mbetet joaktive.', 'Analytics is not configured and remains inactive.')}</p>}<div className="privacy-actions"><button onClick={() => save(true)}>{say('Prano opsionalet', 'Accept optional')}</button><button onClick={() => save(false)}>{say('Refuzo / Tërhiq pranimin', 'Reject / Withdraw acceptance')}</button><button onClick={() => save(optional)}>{say('Ruaj preferencat', 'Save preferences')}</button><button onClick={() => dialog.current?.close()}>{say('Mbyll', 'Close')}</button></div>{notice}</div></dialog>
  </>;
}
