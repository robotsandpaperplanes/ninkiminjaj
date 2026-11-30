// Reference inventory only. P-6 release parity is not supplied by ARC-A-2383.
export type Product = 'boards' | 'mail' | 'calendar' | 'drive' | 'documents';
export type ProductPage = { product: Product; title: string; tabs: string[]; note?: string };
export const productPages = {
  'boards-organizations': { product: 'boards', title: 'Организации', tabs: ['Организации'], note: 'Создание, удаление, тарифы, лицензии и несколько организаций требуют подтверждения для поставляемой версии Досок.' },
  'boards-domains': { product: 'boards', title: 'Домены', tabs: ['Домены организации'] },
  'boards-import': { product: 'boards', title: 'Импорт из CSV', tabs: ['Импорт участников'], note: 'Схема CSV, поддержка команд и ролей, проверки и обработка частичного импорта не согласованы. Файл можно выбрать для ознакомления; импорт не выполняется.' },
  'mail-people': { product: 'mail', title: 'Люди и адреса', tabs: ['Группы', 'Динамические группы', 'Адреса'] },
  'mail-aliases': { product: 'mail', title: 'Ящики и алиасы', tabs: ['Ящики', 'Алиасы', 'Доступ к ящикам'], note: 'Доступ и делегирование почтовых ящиков остаются в Почте. Создание, настройки и ограничения требуют руководства поставляемой версии.' },
  'mail-settings': { product: 'mail', title: 'Настройки', tabs: ['Списки отправителей компании', 'Личные списки отправителей', 'Заблокированные отправители', 'Нарушения', 'Миграция из Яндекс 360', 'Администраторы Почты', 'Приложения', 'Домены Почты', 'Аудит Почты', 'МТС Линк'] },
  'mail-storage': { product: 'mail', title: 'Хранение', tabs: ['Квоты Почты', 'Хранение почты', 'Восстановление писем'], note: 'Квоты, сроки хранения, условия восстановления и гарантии результата не определены в предоставленных материалах.' },
  'calendar-resources': { product: 'calendar', title: 'Ресурсы', tabs: ['Ресурсы'], note: 'Состав полей ресурса и доступные операции требуют подтверждения для поставляемой версии.' },
  'calendar-delegation': { product: 'calendar', title: 'Делегирование', tabs: ['Календари', 'Делегирование календарей'], note: 'Принадлежность делегирования календарям не подтверждена (П-6). Делегирование почтовых ящиков здесь не дублируется.' },
  'drive-employees': { product: 'drive', title: 'Диски сотрудников', tabs: ['Обзор', 'Лимиты сотрудников', 'Политики дисков сотрудников', 'Смена владельца'], note: 'Смена владельца относится к файлам и документам сотрудника. Состав передаваемых объектов, права и обработка ошибок требуют подтверждения.' },
  'drive-shared': { product: 'drive', title: 'Общие диски', tabs: ['Обзор', 'Реестр общих дисков', 'Политики создания', 'Удалённые диски', 'Восстановление файлов'] },
  'drive-trash': { product: 'drive', title: 'Корзина', tabs: ['Удалённые файлы', 'Политики хранения'], note: 'Сроки хранения, допустимость восстановления и правила окончательного удаления не подтверждены. Восстановление недоступно без этих данных.' },
  'documents-access': { product: 'documents', title: 'Доступ к документам', tabs: ['Документы в общем доступе', 'Политики внешнего доступа', 'Политики общего доступа'] },
  'documents-control': { product: 'documents', title: 'Контроль', tabs: ['Аудит Диска', 'Уведомления Диска', 'Отчёты Диска'], note: 'Область данных: Диск / Документы. Расположение в меню Документов не ограничивает контроль только документами.' },
  'documents-templates': { product: 'documents', title: 'Шаблоны', tabs: ['Галерея', 'На модерации', 'Политики шаблонов'], note: 'Переходы модерации и права публикации не определены. Решения о публикации не имитируются.' },
} satisfies Record<string, ProductPage>;
export type ProductSection = keyof typeof productPages;
export const productNames: Record<Product, string> = { boards: 'Доски', mail: 'Почта', calendar: 'Календарь', drive: 'Диск', documents: 'Документы' };
export function isProductSection(value: string): value is ProductSection { return Object.hasOwn(productPages, value); }
export type InstallationScenario = 'full' | 'reduced' | 'mail-outage' | 'storage-outage';
export function productAvailability(scenario: InstallationScenario, product: Product) {
  return { installed: scenario !== 'reduced' || product === 'drive' || product === 'documents', available: !(scenario === 'mail-outage' && product === 'mail') && !(scenario === 'storage-outage' && (product === 'drive' || product === 'documents')) };
}
export type ProductState = { version: number; domains: string[]; history: { object: string; action: string; date: string; result: string }[] };
export const productSeed = (): ProductState => ({ version: 1, domains: ['boards.example.test'], history: [] });
export function restoreProduct(value: ProductState): ProductState {
  if (!Array.isArray(value.domains) || !value.domains.every(item => typeof item === 'string') || !Array.isArray(value.history)) return productSeed();
  return { version: 1, domains: [...new Set(value.domains)], history: value.history.filter(item => item && ['object', 'action', 'date', 'result'].every(key => typeof item[key as keyof typeof item] === 'string')) };
}
export function changeDomain(state: ProductState, domain: string, remove: boolean, failure = false): ProductState {
  const name = domain.trim();
  if (!name || (remove ? !state.domains.includes(name) : state.domains.includes(name))) return state;
  return { ...state, domains: failure ? state.domains : remove ? state.domains.filter(item => item !== name) : [...state.domains, name], history: [{ object: name, action: remove ? 'Удаление домена' : 'Добавление домена', date: new Date().toISOString(), result: failure ? 'Ошибка имитации · изменения не применены' : 'Применено в макете' }, ...state.history] };
}
