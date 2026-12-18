import type { productNavigation } from '../app/product-navigation';
import type { CloudSection } from '../app/routes';

export const productsTitle = 'Продукты';

export type ProductAdministration =
  | { kind: 'integrated'; section: Exclude<CloudSection, 'products'> }
  | { kind: 'external'; href?: string }
  | { kind: 'unavailable' };

export const products: readonly { id: keyof typeof productNavigation; description: string; administration: ProductAdministration }[] = [
  { id: 'chats', description: 'Модерирование каналов, групповых чатов и личных сообщений', administration: { kind: 'integrated', section: 'chats-moderation' } },
  { id: 'meetings', description: 'Настройки встреч и видеосвязи', administration: { kind: 'unavailable' } },
  { id: 'boards', description: 'Настройки доступа к доскам', administration: { kind: 'external' } },
  { id: 'drive', description: 'Управление хранилищем и общими дисками', administration: { kind: 'external' } },
  { id: 'mail', description: 'Управление почтовыми ящиками и адресами', administration: { kind: 'external' } },
  { id: 'calendar', description: 'Управление календарями и ресурсами', administration: { kind: 'external' } },
  { id: 'documents', description: 'Настройки доступа к документам', administration: { kind: 'external' } },
];

export const unavailableProductLabel = 'Настройки пока недоступны';
export const unconfiguredExternalLabel = 'Внешняя админ-панель не подключена';
