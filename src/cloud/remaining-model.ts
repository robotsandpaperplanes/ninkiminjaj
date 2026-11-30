export type Device = { id: string; name: string; uri: string };
export const devicesSeed = (): Device[] => [1, 4, 5, 8].map(number => ({ id: `device-${number}`, name: `Конференц-зал-${number}`, uri: `sip:room${number}@devices.example:5060` }));
export const isDevices = (value: unknown): value is Device[] => Array.isArray(value) && value.every(item => item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.uri === 'string') && new Set(value.map(item => item.id)).size === value.length;
export function deviceErrors(device: Device, devices: Device[]) {
  const uri = device.uri.trim();
  const port = uri.match(/:(\d+)$/)?.[1];
  return { name: !device.name.trim() ? 'Введите название устройства' : devices.some(item => item.id !== device.id && item.name.trim().toLocaleLowerCase('ru') === device.name.trim().toLocaleLowerCase('ru')) ? 'Устройство с таким названием уже существует' : '', uri: !/^sips?:[^\s@]+@[^\s@:]+(?::\d{1,5})?$/i.test(uri) ? 'Введите SIP URI, например sip:room@devices.example:5060' : port && (+port < 1 || +port > 65535) ? 'Порт должен быть от 1 до 65535' : '' };
}
export type EndpointSettings = { enabled: boolean; address: string; port: string; format: 'Body' };
export const endpointSeed = (): EndpointSettings => ({ enabled: false, address: '', port: '', format: 'Body' });
export const isEndpoint = (value: unknown): value is EndpointSettings => !!value && typeof value === 'object' && typeof (value as EndpointSettings).enabled === 'boolean' && typeof (value as EndpointSettings).address === 'string' && typeof (value as EndpointSettings).port === 'string' && (value as EndpointSettings).format === 'Body';
export function endpointErrors(value: EndpointSettings) {
  return { address: value.enabled && !/^[a-z0-9][a-z0-9.:-]*$/i.test(value.address.trim()) ? 'Введите IP-адрес или имя сервера без пробелов' : '', port: value.enabled && (!/^\d+$/.test(value.port) || +value.port < 1 || +value.port > 65535) ? 'Введите порт от 1 до 65535' : '' };
}
export const analyticsSeed = () => ['102315', '4815162342'];
export const isCounters = (value: unknown): value is string[] => Array.isArray(value) && value.every(item => typeof item === 'string' && !!item.trim()) && new Set(value).size === value.length;
export function counterError(value: string, counters: string[], original?: string) {
  return !value.trim() ? 'Введите ID счётчика' : counters.some(item => item !== original && item === value.trim()) ? 'Такой счётчик уже добавлен' : '';
}
export const certificateSeed = () => ({ issuer: 'Демоорганизация', logo: '', background: '' });
export type CourseCertificate = ReturnType<typeof certificateSeed>;
export const isCertificate = (value: unknown): value is CourseCertificate => !!value && typeof value === 'object' && ['issuer', 'logo', 'background'].every(key => typeof (value as Record<string, unknown>)[key] === 'string');
export const paidEventRows = [
  { id: 'event-a', month: '2026-09', name: 'Демонстрационный вебинар А', paid: 2, revenue: 2000, commission: 160 },
  { id: 'event-b', month: '2026-09', name: 'Демонстрационный вебинар Б', paid: 1, revenue: 2000, commission: 160 },
  { id: 'event-c', month: '2026-10', name: 'Демонстрационный вебинар В', paid: 3, revenue: 3000, commission: 240 },
] as const;
export function eventTotals(rows: readonly { paid: number; revenue: number; commission: number }[]) {
  return rows.reduce<{ paid: number; revenue: number; commission: number; payout: number }>((sum, row) => ({ paid: sum.paid + row.paid, revenue: sum.revenue + row.revenue, commission: sum.commission + row.commission, payout: sum.payout + row.revenue - row.commission }), { paid: 0, revenue: 0, commission: 0, payout: 0 });
}
