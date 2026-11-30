import type { Employee } from '../../employee-data';

export type MonitoringPoint = { at: string; value: number | null; unstable?: boolean };
export type MonitoringSeries = { id: string; label: string; points: MonitoringPoint[] };
export type MediaDirection = { packets: MonitoringSeries[]; bytes: MonitoringSeries[]; loss: MonitoringSeries[]; jitter: MonitoringSeries[] };
export type MonitoringSession = {
  id: string; sequence: number; status: 'active' | 'completed'; start: string; end: string | null; duration: number;
  connection: { device: string; os: string; client: string; ip: string; internalIp: string | null; location: string; network: string; speed: number | null };
  devices: { speakers: string | null; microphone: string | null; camera: string | null };
  rtt: MonitoringSeries | null; packetsSent: number; packetsLost: number;
  traffic: { incoming: { tcp: number; udp: number }; outgoing: { tcp: number; udp: number } } | null;
  media: { audio: { incoming: MediaDirection; outgoing: MediaDirection } | null; video: { incoming: MediaDirection; outgoing: MediaDirection } | null };
};
export type MonitoringParticipant = { id: string; employeeId: string; name: string; email: string; displayName: string; role: 'Организатор' | 'Участник'; sessions: MonitoringSession[] };
export type MonitoringEvent = { id: string; title: string; ownerId: string; owner: string; scheduled: string; start: string | null; duration: number; status: 'active' | 'completed' | 'scheduled'; participants: MonitoringParticipant[] };
export type MonitoringFilters = { period: 'today' | 'week' | 'all' | 'custom'; from: string; to: string; owner: string; participant: string; query: string };
export const statusLabels = { active: 'Идёт', completed: 'Завершено', scheduled: 'Не начато' } as const;
export function moscowDay(date = new Date()) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date); }
export const initialFilters = (): MonitoringFilters => ({ period: 'today', from: '', to: '', owner: '', participant: '', query: '' });
const iso = (time: number) => new Date(time).toISOString();
function makeSeries(id: string, label: string, start: number, duration: number, seed: number, base: number, unstable = false): MonitoringSeries {
  return { id, label, points: Array.from({ length: 41 }, (_, index) => {
    const spike = unstable && (index === 13 || index === 29);
    return { at: iso(start + duration * 1000 * index / 40), value: Math.round(base * (0.65 + ((index * 17 + seed * 7) % 19) / 25) + (spike ? base * 14 : 0)), ...(spike ? { unstable: true } : {}) };
  }) };
}
function mediaDirection(start: number, duration: number, seed: number, video: boolean, incoming: boolean): MediaDirection {
  const series = (metric: string, base: number) => Array.from({ length: incoming ? 3 : 1 }, (_, stream) => makeSeries(`stream-${seed}-${stream}`, incoming ? `Поток ${stream + 1}` : 'Исходящий поток', start, duration, seed + stream, base * (1 + stream / 4), metric === 'jitter' && seed % 2 === 0));
  return { packets: series('packets', video ? 1200 : 48), bytes: series('bytes', video ? 180 : 8), loss: series('loss', seed % 3 === 0 ? 2 : 0), jitter: series('jitter', video ? 3 : 2) };
}
function makeSession(id: string, sequence: number, start: number, duration: number, active: boolean, seed: number, missing: boolean): MonitoringSession {
  const mac = seed % 2 === 0;
  return {
    id, sequence, status: active ? 'active' : 'completed', start: iso(start), end: active ? null : iso(start + duration * 1000), duration,
    connection: { device: mac ? 'MacBook Pro' : 'Ноутбук', os: mac ? 'macOS 15.1' : 'Windows 11', client: mac ? 'МТС Линк для macOS 1.2.5 (1.2.3.29040)' : 'Chrome 130.0.6723.92', ip: `192.0.2.${seed % 200 + 1}`, internalIp: missing ? null : `10.20.${seed % 10}.${sequence + 10}`, location: seed % 2 ? 'Москва, Россия' : 'Казань, Россия', network: sequence % 2 ? 'Wi-Fi' : 'Ethernet', speed: missing ? null : sequence % 2 ? 120 : 1000 },
    devices: { speakers: mac ? 'Встроенные динамики' : 'Наушники USB', microphone: missing ? null : mac ? 'Микрофон MacBook Pro' : 'Микрофон USB', camera: missing ? null : mac ? 'Камера FaceTime HD' : 'Камера HD USB' },
    rtt: missing ? null : makeSeries('rtt', 'RTT', start, duration, seed, 22 + seed * 2, seed % 3 === 0), packetsSent: 10000 + seed * 800, packetsLost: seed % 3 === 0 ? seed * 4 : 0,
    traffic: missing ? null : { incoming: { tcp: 1080 + seed * 27, udp: 2056 + seed * 160 }, outgoing: { tcp: 64 + seed * 8, udp: 256 + seed * 47 } },
    media: { audio: missing ? null : { incoming: mediaDirection(start, duration, seed, false, true), outgoing: mediaDirection(start, duration, seed + 1, false, false) }, video: missing || seed % 4 === 1 ? null : { incoming: mediaDirection(start, duration, seed, true, true), outgoing: mediaDirection(start, duration, seed + 2, true, false) } },
  };
}
// Event identities reference the current Cloud employee working copy. No employee records are created or mutated.
export function createMonitoringEvents(employees: readonly Employee[], day = moscowDay()): MonitoringEvent[] {
  const byId = new Map(employees.map(employee => [employee.id, employee]));
  const definitions: [string, string, string, number, number, MonitoringEvent['status'], string[]][] = [
    ['245690378', 'Annual Pitch Planning 2024: Sales, Customers, Support & Warranty', 'employee-004', 15, 4804, 'active', ['employee-004', 'employee-019', 'employee-006', 'employee-001', 'employee-009', 'employee-014', 'employee-020', 'employee-021', 'employee-022', 'employee-023', 'employee-024', 'employee-025']],
    ['476812935', 'R&D Room', 'employee-001', 16, 2893, 'active', ['employee-001', 'employee-004', 'employee-006', 'employee-019']],
    ['319584762', 'Подготовка к презентации', 'employee-004', 13, 1248, 'completed', ['employee-004', 'employee-001', 'employee-006']],
    ['892367541', 'Планирование команды', 'employee-006', 18, 0, 'scheduled', []],
    ['658741203', 'Обзор безопасности', 'employee-001', 11, 3723, 'completed', ['employee-001', 'employee-009', 'employee-019']],
    ['309872146', 'Финансы · итоги квартала', 'employee-006', 10, 1692, 'completed', ['employee-006', 'employee-004']],
  ];
  return definitions.map(([id, title, ownerId, hour, duration, status, ids], eventIndex) => {
    const start = Date.parse(`${day}T${String(hour).padStart(2, '0')}:00:00+03:00`) - (eventIndex === 5 ? 86400000 * 3 : 0);
    const participants = ids.flatMap((employeeId, index): MonitoringParticipant[] => {
      const employee = byId.get(employeeId);
      if (!employee) return [];
      const count = index === 0 ? 3 : index === 1 ? 2 : 1;
      // Gaps explicitly represent leaving/reconnecting. All sessions fit the event snapshot.
      const available = duration - index * 4;
      const sessionDuration = Math.floor((available - (count - 1) * 30) / count);
      return [{ id: `${id}-${employeeId}`, employeeId, name: employee.name, email: employee.email, displayName: employee.name, role: employeeId === ownerId ? 'Организатор' : 'Участник', sessions: Array.from({ length: count }, (_, sessionIndex) => makeSession(`${id}-${employeeId}-s${sessionIndex + 1}`, sessionIndex + 1, start + (index * 4 + sessionIndex * (sessionDuration + 30)) * 1000, sessionDuration, status === 'active' && index % 3 !== 2 && sessionIndex === count - 1, eventIndex * 20 + index * 3 + sessionIndex + 1, index === 3 && sessionIndex === count - 1)) }];
    });
    return { id, title, ownerId, owner: byId.get(ownerId)?.name ?? 'Сотрудник недоступен', scheduled: iso(start), start: status === 'scheduled' ? null : iso(start), duration, status, participants };
  });
}
export function filterMonitoringEvents(events: MonitoringEvent[], filters: MonitoringFilters, today = moscowDay()) {
  const query = filters.query.trim().toLocaleLowerCase('ru');
  const weekStart = moscowDay(new Date(Date.parse(`${today}T12:00:00+03:00`) - 6 * 86400000));
  return events.filter(event => {
    const day = moscowDay(new Date(event.scheduled));
    const dateMatch = filters.period === 'all' || (filters.period === 'today' ? day === today : filters.period === 'week' ? day >= weekStart && day <= today : (!filters.from || day >= filters.from) && (!filters.to || day <= filters.to));
    return dateMatch && (!filters.owner || event.ownerId === filters.owner) && (!filters.participant || event.participants.some(p => p.employeeId === filters.participant)) && `${event.id} ${event.title}`.toLocaleLowerCase('ru').includes(query);
  });
}
export function durationLabel(seconds: number) { return `${Math.floor(seconds / 3600)}:${String(Math.floor(seconds / 60) % 60).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`; }
export function timeLabel(value: string | null, date = false) { return value ? new Date(value).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow', ...(date ? { day: '2-digit', month: 'short' } : {}), hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—'; }
export const participantDuration = (participant: MonitoringParticipant) => participant.sessions.reduce((sum, session) => sum + session.duration, 0);
export function rttStats(session: MonitoringSession) {
  const values = session.rtt?.points.flatMap(point => point.value === null ? [] : [point.value]) ?? [];
  return values.length ? { min: Math.min(...values), max: Math.max(...values), mean: values.reduce((sum, value) => sum + value, 0) / values.length, loss: session.packetsSent ? session.packetsLost / session.packetsSent * 100 : null } : null;
}
