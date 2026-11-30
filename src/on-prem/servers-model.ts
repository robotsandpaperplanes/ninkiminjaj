// @ts-expect-error Native Node model tests require an explicit TypeScript extension.
import { validDomain } from './model.ts';
export const serverRoles = ['CRON', 'STREAMER', 'RTMP', 'HLS', 'RTC_MEETINGS', 'RTC', 'SLAVE', 'RTC_ACTIVE_SPEAKER'] as const;
export type ServerEntry = { id: number; host: string; role: typeof serverRoles[number]; status: 'UP'; state: 'ACTIVE' };
export type ServerRegistry = { version: number; servers: ServerEntry[] };
export const registryFQDN = 'admin.example.test';
export function createServerRegistry(): ServerRegistry {
  return { version: 1, servers: serverRoles.map((role, index) => ({ id: index + 1, host: index === 0 ? registryFQDN : index < 4 ? 'stream.example.test' : index === 6 ? 'message.example.test' : 'rtc.example.test', role, status: 'UP', state: 'ACTIVE' })) };
}
export function serverError(entry: Omit<ServerEntry, 'id'>, servers: ServerEntry[]) {
  if (!validDomain(entry.host)) return 'Укажите полное доменное имя без протокола, порта и пути.';
  if (!serverRoles.includes(entry.role) || entry.status !== 'UP' || entry.state !== 'ACTIVE') return 'Выберите роль, статус и состояние из демонстрационного справочника.';
  if (servers.some(server => server.host.toLowerCase() === entry.host.toLowerCase() && server.role === entry.role)) return 'Сервер с таким хостом и ролью уже добавлен.';
  return '';
}
export function addServer(registry: ServerRegistry, entry: Omit<ServerEntry, 'id'>): ServerRegistry {
  const normalized = { ...entry, host: entry.host.trim().toLowerCase() };
  const error = serverError(normalized, registry.servers);
  if (error) throw new Error(error);
  return { ...registry, servers: [...registry.servers, { ...normalized, id: Math.max(0, ...registry.servers.map(server => server.id)) + 1 }] };
}
export function restoreServerRegistry(value: ServerRegistry): ServerRegistry {
  if (!Array.isArray(value.servers) || new Set(value.servers.map(server => server.id)).size !== value.servers.length || value.servers.some((server, index) => !Number.isSafeInteger(server.id) || server.id < 1 || typeof server.host !== 'string' || serverError(server, value.servers.slice(0, index)))) throw new Error('Invalid server registry');
  return { version: 1, servers: value.servers.map(server => ({ id: server.id, host: server.host, role: server.role, status: server.status, state: server.state })) };
}
