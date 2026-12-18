export const times = ['09:00', '10:30', '12:00', '14:00', '15:30', '17:00'];
export const services = ['Konsultë', 'Fizioterapi', 'Terapi manuale', 'Rehabilitim sportiv', 'Vlerësim postural'];
export function serviceLabel(value: string, language: 'sq' | 'en') { return language === 'sq' ? value : ['Consultation', 'Physiotherapy', 'Manual therapy', 'Sports rehabilitation', 'Postural assessment'][services.indexOf(value)] || value; }
export function servicePrice(language: 'sq' | 'en', service: string) { if (!services.includes(service)) return language === 'sq' ? 'Çmimi për t’u konfirmuar' : 'Price to be confirmed'; return language === 'sq' ? `${service === services[0] ? '2,000' : '3,000'} lekë` : `€${service === services[0] ? 20 : 30}`; }
export const specialists = ['Elira Hoxha', 'Ardit Kola', 'Sara Dervishi'];
export function tiranaDate(offset = 0) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Tirane', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const part = (type: string) => parts.find(p => p.type === type)!.value;
  const day = new Date(`${part('year')}-${part('month')}-${part('day')}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() + offset);
  return day.toISOString().slice(0, 10);
}
function backendUrl() {
  const url = new URL(import.meta.env.VITE_APPS_SCRIPT_URL || '');
  if (url.protocol !== 'https:' || url.hostname !== 'script.google.com' || !url.pathname.endsWith('/exec')) throw new Error('configuration');
  return url;
}
export async function scriptRequest(body: Record<string, unknown>) {
  const response = await fetch(backendUrl(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: AbortSignal.timeout(30000) });
  const data = await response.json();
  if (!response.ok || !data || data.ok !== true) throw new Error(['unauthorized', 'unavailable', 'invalid', 'stale', 'availability'].includes(data?.error) ? data.error : 'connection');
  return data;
}
export async function availableTimes(specialist: string, date: string) {
  const url = backendUrl(); url.searchParams.set('specialist', specialist); url.searchParams.set('date', date);
  const response = await fetch(url, { redirect: 'follow', cache: 'no-store', signal: AbortSignal.timeout(30000) });
  const data = await response.json();
  if (!response.ok || data?.ok !== true || !Array.isArray(data.times) || !data.times.every((value: unknown) => typeof value === 'string' && times.includes(value))) throw new Error('availability');
  return data.times as string[];
}
export interface AppointmentValues { service: string; specialist: string; date: string; time: string; name: string; phone: string; message: string; permission: boolean }
export async function submitRequest(values: AppointmentValues, key: string) {
  try { await scriptRequest({ action: 'book', values, id: key }); return 'received' as const; }
  catch (error) { if (error instanceof Error && (error.message === 'unavailable' || error.message === 'invalid')) return error.message; throw error; }
}
export interface Booking { id: string; date: string; time: string; specialist: string; status: 'Pending' | 'Confirmed' | 'Cancelled'; name: string; phone: string; notes: string; service: string; revision: string; row: number }
export interface Block { id: string; date: string; time: string; specialist: string; active: boolean; reason: string; revision: string; row: number }
export interface RowIssue { tab: string; row: number; code: string; field: string }
export interface ReceptionData { bookings: Booking[]; blocks: Block[]; issues: RowIssue[] }
export async function receptionRequest(password: string, action = 'list', values: Record<string, unknown> = {}): Promise<ReceptionData> {
  const data = await scriptRequest({ action, password, ...values });
  if (!Array.isArray(data.bookings) || !Array.isArray(data.blocks) || !Array.isArray(data.issues) || !data.bookings.every((r: Booking) => typeof r.id === 'string' && typeof r.phone === 'string' && typeof r.name === 'string' && specialists.includes(r.specialist) && times.includes(r.time) && ['Pending','Confirmed','Cancelled'].includes(r.status)) || !data.blocks.every((r: Block) => typeof r.id === 'string' && typeof r.active === 'boolean' && specialists.includes(r.specialist) && [...times,'ALL'].includes(r.time))) throw new Error('connection');
  return data as ReceptionData;
}
