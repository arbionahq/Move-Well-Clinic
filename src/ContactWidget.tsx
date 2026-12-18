import { useRef } from 'react';
import { CalendarDays, MessageCircle, X } from 'lucide-react';
import { type Language } from '@/content';
import '@/contact-widget.css';

const translations = {
  sq: {
    label: 'Kontakt i shpejtë',
    preview: 'Parapamje mesazhi',
    open: 'Shfaq parapamjen e mesazhit për WhatsApp — vetëm demonstrim',
    title: 'Parapamje mesazhi për WhatsApp',
    message: 'Përshëndetje! Jam e interesuar për një takim.',
    explanation: 'Kjo është vetëm një parapamje. Asnjë mesazh nuk është dërguar dhe WhatsApp nuk hapet. Dërgimi do të bëhet i disponueshëm pasi klinika të japë numrin e saj real të WhatsApp.',
    appointment: 'Kërko një takim',
    appointmentLabel: 'Hap formularin e kërkesës për takim në website',
    close: 'Mbyll parapamjen e mesazhit',
  },
  en: {
    label: 'Quick contact',
    preview: 'Message preview',
    open: 'Show WhatsApp message preview — demonstration only',
    title: 'WhatsApp message preview',
    message: 'Hello! I am interested in an appointment.',
    explanation: 'This is a preview only. No message has been sent and WhatsApp will not open. Sending will become available once the clinic supplies its real WhatsApp number.',
    appointment: 'Request an appointment',
    appointmentLabel: 'Open the website’s appointment request form',
    close: 'Close message preview',
  },
};

export default function ContactWidget({ language }: { language: Language }) {
  const t = translations[language];
  const preview = useRef<HTMLDialogElement>(null);

  function openAppointment() {
    preview.current?.close();
    const form = document.getElementById('appointment-form');
    form?.focus({ preventScroll: true });
    form?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  return <>
    <aside className="contact-widget-dock" aria-label={t.label}>
      <div className="contact-widget-actions">
        <button className="contact-preview-button" onClick={() => preview.current?.showModal()} aria-label={t.open} title={t.open} aria-haspopup="dialog" aria-controls="contact-message-preview">
          <MessageCircle size={22} aria-hidden="true" /><span>WhatsApp · {t.preview}</span>
        </button>
        <button className="button primary contact-appointment-button" onClick={openAppointment} aria-label={t.appointmentLabel} title={t.appointment}>
          <CalendarDays size={19} aria-hidden="true" /><span>{t.appointment}</span>
        </button>
      </div>
    </aside>
    <dialog ref={preview} id="contact-message-preview" className="contact-preview-dialog" aria-labelledby="contact-preview-title" aria-describedby="contact-preview-explanation" onClick={event => { if (event.target === event.currentTarget) preview.current?.close(); }}>
      <div className="dialog-content">
        <button className="dialog-close" onClick={() => preview.current?.close()} aria-label={t.close}><X size={22} aria-hidden="true" /></button>
        <p className="eyebrow">{t.preview}</p>
        <h2 id="contact-preview-title">{t.title}</h2>
        <blockquote className="contact-prepared-message">{t.message}</blockquote>
        <p id="contact-preview-explanation">{t.explanation}</p>
        <button className="button primary" onClick={openAppointment} aria-label={t.appointmentLabel}>{t.appointment}<CalendarDays size={18} aria-hidden="true" /></button>
      </div>
    </dialog>
  </>;
}
