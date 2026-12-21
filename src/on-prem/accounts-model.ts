// @ts-expect-error Native Node model tests require an explicit TypeScript extension.
import { employeeSeed, type Employee } from '../employee-data.ts';
// Identity objects come directly from the central immutable seed; only missing dates are derived.
export function accountRegistrationDate(index: number) { return Date.UTC(2026, 10, 26 - Math.floor(index / 8), 0, 47); }
export function accountsAvailable(scenario: string) { return scenario !== 'unavailable' && scenario !== 'loading'; }
export function findAccounts(query: string, descending: boolean) {
  const term = query.trim().toLocaleLowerCase('ru');
  return employeeSeed.map((employee: Readonly<Employee>, index) => ({ employee, registered: accountRegistrationDate(index) })).filter(({ employee }) => `${employee.name} ${employee.email}`.toLocaleLowerCase('ru').includes(term)).sort((a, b) => descending ? b.registered - a.registered : a.registered - b.registered);
}
