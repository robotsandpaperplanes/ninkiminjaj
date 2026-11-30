import type { OnPremSection } from '../app/routes';

const icons = {
  accounts: new URL('../icons/group_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 (1) 1.svg', import.meta.url).href,
  branding: new URL('../icons/palette_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', import.meta.url).href,
  security: new URL('../icons/shield 2.svg', import.meta.url).href,
  federations: new URL('../icons/handshake_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', import.meta.url).href,
  smtp: new URL('../icons/local_post_office_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', import.meta.url).href,
  network: new URL('../icons/dns 2.svg', import.meta.url).href,
  certificates: new URL('../icons/license 2.svg', import.meta.url).href,
  license: new URL('../icons/key 2.svg', import.meta.url).href,
  solution: new URL('../icons/power_settings_new 2.svg', import.meta.url).href,
  logs: new URL('../icons/troubleshoot 2.svg', import.meta.url).href,
  meetings: new URL('../icons/videocam 2.svg', import.meta.url).href,
  chats: new URL('../icons/forum 2.svg', import.meta.url).href,
  boards: new URL('../icons/view_kanban_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', import.meta.url).href,
  mail: new URL('../icons/mail 2.svg', import.meta.url).href,
  calendar: new URL('../icons/calendar_month_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', import.meta.url).href,
  drive: new URL('../icons/data_usage 2.svg', import.meta.url).href,
  documents: new URL('../icons/docs_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', import.meta.url).href,
};

export const navigationChevron = new URL('../icons/chevron_right_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24 1.svg', import.meta.url).href;
export const accountActionIcon = new URL('../icons/IconButton.svg', import.meta.url).href;

export type NavigationItem = {
  id: string;
  label: string;
  icon?: string;
  // Missing destinations stay unavailable until an existing On-Prem route is assigned.
  section?: OnPremSection;
  children?: readonly NavigationItem[];
};
type NavigationSection = { id: string; label?: string; items: readonly NavigationItem[] };

export const onPremNavigation: readonly NavigationSection[] = [
  { id: 'organization', items: [
    { id: 'accounts', label: 'Аккаунты', icon: icons.accounts, section: 'accounts' },
    { id: 'branding', label: 'Брендирование', icon: icons.branding, section: 'branding' },
    { id: 'security', label: 'Безопасность', icon: icons.security, section: 'security' },
    { id: 'federations', label: 'Федерации', icon: icons.federations },
  ] },
  { id: 'infrastructure', label: 'Инфраструктура', items: [
    { id: 'smtp', label: 'SMTP', icon: icons.smtp, section: 'smtp' },
    { id: 'network', label: 'Серверы и сеть', icon: icons.network, section: 'servers' },
    { id: 'certificates', label: 'Сертификаты', icon: icons.certificates, section: 'certificates' },
    { id: 'license', label: 'Лицензия', icon: icons.license, section: 'license' },
  ] },
  { id: 'operations', label: 'Эксплуатация', items: [
    { id: 'solution', label: 'Управление решением', icon: icons.solution, section: 'solution' },
    { id: 'logs', label: 'Логи и диагностика', icon: icons.logs, section: 'logs' },
  ] },
  { id: 'products', label: 'Продукты', items: [
    { id: 'meetings', label: 'Встречи', icon: icons.meetings, children: [
      { id: 'meetings-media', label: 'ВКС и медиа', section: 'meetings-media' },
      { id: 'meetings-settings', label: 'Управление функциональностью', section: 'meetings-settings' },
    ] },
    { id: 'chats', label: 'Чаты', icon: icons.chats, children: [
      { id: 'chats-settings', label: 'Управление функциональностью', section: 'chats-settings' },
    ] },
    { id: 'boards', label: 'Доски', icon: icons.boards, children: [
      { id: 'boards-organizations', label: 'Организации', section: 'boards-organizations' },
      { id: 'boards-domains', label: 'Домены', section: 'boards-domains' },
      { id: 'boards-import', label: 'Импорт из CSV', section: 'boards-import' },
    ] },
    { id: 'mail', label: 'Почта', icon: icons.mail, children: [
      { id: 'mail-people', label: 'Люди и адреса', section: 'mail-people' },
      { id: 'mail-aliases', label: 'Ящики и алиасы', section: 'mail-aliases' },
      { id: 'mail-settings', label: 'Настройки', section: 'mail-settings' },
      { id: 'mail-storage', label: 'Хранение', section: 'mail-storage' },
    ] },
    { id: 'calendar', label: 'Календарь', icon: icons.calendar, children: [
      { id: 'calendar-resources', label: 'Ресурсы', section: 'calendar-resources' },
      { id: 'calendar-delegation', label: 'Делегирование', section: 'calendar-delegation' },
    ] },
    { id: 'drive', label: 'Диск', icon: icons.drive, children: [
      { id: 'drive-employees', label: 'Диски сотрудников', section: 'drive-employees' },
      { id: 'drive-shared', label: 'Общие диски', section: 'drive-shared' },
      { id: 'drive-trash', label: 'Корзина', section: 'drive-trash' },
    ] },
    { id: 'documents', label: 'Документы', icon: icons.documents, children: [
      { id: 'documents-access', label: 'Доступ к документам', section: 'documents-access' },
      { id: 'documents-control', label: 'Контроль', section: 'documents-control' },
      { id: 'documents-templates', label: 'Шаблоны', section: 'documents-templates' },
    ] },
  ] },
];
