import { type Language } from '@/content';
import { specialists, tiranaDate, type ReceptionData } from '@/appointments';

export type ReceptionView = 'day' | 'week' | 'month' | 'reminders';
import { shiftDate, weekStart, monthDates, shiftMonth } from '@/reception-calendar';
export default function ReceptionOverview({ language, data, view, selected, onChange }: { language: Language; data: ReceptionData; view: ReceptionView; selected: string; onChange: (view: ReceptionView, date: string) => void }) {
  const sq = language === 'sq';
  const say = (albanian: string, english: string) => sq ? albanian : english;
  const today = tiranaDate();
  const target = view === 'reminders' ? shiftDate(today, 1) : selected;
  const labels = { day: say('Dita', 'Day'), week: say('Java', 'Week'), month: say('Muaji', 'Month'), reminders: say('Kujtesat për nesër', 'Tomorrow reminders') };
  const active = (date: string) => data.bookings.filter(row => row.date === date && row.status !== 'Cancelled');
  const blocks = (date: string) => data.blocks.filter(row => row.date === date && row.active);
  const format = (date: string, weekday = false) => new Intl.DateTimeFormat(sq ? 'sq-AL' : 'en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', ...(weekday ? { weekday: 'short' as const } : {}), year: 'numeric' }).format(new Date(`${date}T12:00:00Z`));
  const dates = view === 'week' ? Array.from({ length: 7 }, (_, index) => shiftDate(weekStart(target), index)) : monthDates(target);
  const move = (direction: number) => onChange(view, view === 'month' ? shiftMonth(target, direction) : shiftDate(target, direction * (view === 'week' ? 7 : 1)));
  return <section className="reception-overview" aria-label={say('Përmbledhja e recepsionit', 'Reception overview')}>
    <nav className="overview-tabs" aria-label={say('Pamjet e orarit', 'Schedule views')}>{(Object.keys(labels) as ReceptionView[]).map(key => <button key={key} type="button" aria-pressed={view === key} onClick={() => onChange(key, key === 'reminders' ? shiftDate(today, 1) : selected)}>{labels[key]}</button>)}</nav>
    <h2>{labels[view]} · {view === 'month' ? target.slice(0, 7) : view === 'week' ? `${format(dates[0])} – ${format(dates[6])}` : format(target, true)}</h2>
    {view !== 'reminders' && <div className="overview-navigation"><button type="button" onClick={() => move(-1)} aria-label={say('Periudha e mëparshme', 'Previous period')}>←</button><button type="button" onClick={() => onChange(view, today)}>{view === 'day' ? say('Sot', 'Today') : view === 'week' ? say('Java aktuale', 'Current week') : say('Muaji aktual', 'Current month')}</button><button type="button" onClick={() => move(1)} aria-label={say('Periudha tjetër', 'Next period')}>→</button><label>{say('Zgjidh datën', 'Select date')}<input type="date" value={selected} onChange={event => { if (event.target.value) onChange(view, event.target.value); }} /></label></div>}
    {data.issues.length > 0 && <p className="staff-message" role="alert">{say('Përmbledhja mund të jetë e paplotë. Korrigjo problemet e rreshtave të shfaqura më poshtë dhe rifresko.', 'This overview may be incomplete. Correct the row issues shown below and refresh.')}</p>}
    {view === 'day' && <div className="overview-counts">{(['Pending', 'Confirmed', 'Cancelled'] as const).map(status => <span key={status} className={`status-${status.toLowerCase()}`}>{status === 'Pending' ? say('Në pritje', 'Pending') : status === 'Confirmed' ? say('Konfirmuar', 'Confirmed') : say('Anuluar', 'Cancelled')}: {data.bookings.filter(row => row.date === target && row.status === status).length}</span>)}</div>}
    {view === 'month' && <div className="overview-weekdays">{(sq ? ['Hën', 'Mar', 'Mër', 'Enj', 'Pre', 'Sht', 'Die'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']).map(day => <span key={day}>{day}</span>)}</div>}
    {(view === 'week' || view === 'month') && <div className={`overview-calendar overview-${view}`}>
      {dates.map(date => <button type="button" key={date} className={`${date === today ? 'is-today' : ''} ${view === 'month' && date.slice(0, 7) !== target.slice(0, 7) ? 'outside-month' : ''}`} onClick={() => onChange('day', date)}><strong>{view === 'week' ? format(date, true) : new Date(`${date}T12:00:00Z`).getUTCDate()}</strong><span>{active(date).length} {say('takime aktive', 'active appointments')}</span>{view === 'week' && specialists.map(person => { const appointments = active(date).filter(row => row.specialist === person); const absent = blocks(date).filter(row => row.specialist === person); return <span key={person}>{person}: {appointments.length}{appointments.length > 0 && ` · ${appointments.map(row => row.time).sort().join(', ')}`}{absent.length > 0 && ` · ${say('Bllok', 'Block')}: ${absent.map(row => row.time === 'ALL' ? say('Gjithë ditën', 'All day') : row.time).join(', ')}`}</span>; })}</button>)}
    </div>}
    {view === 'reminders' && <p>{say('Vetëm takimet e konfirmuara për nesër. Kontrollo dhe dërgo kujtesat manualisht; asgjë nuk dërgohet automatikisht.', 'Only tomorrow’s confirmed appointments. Review and send reminders manually; nothing sends automatically.')}</p>}
  </section>;
}
