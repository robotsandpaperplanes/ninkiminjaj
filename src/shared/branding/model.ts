export const defaultReminder = '<h1>{{title}}</h1><p>{{name}}, приглашаем вас на {{webinar_name}}.</p><p>{{webinar_date}}</p><p>{{text}}</p><a href="{{link}}">Присоединиться</a>';
export type Agreement = { id: string; text: string; required: boolean };
export type BrandingTemplate = {
  id: string; created: string; name: string; replyTo: string; sender: string;
  signatureEnabled: boolean; signature: string; htmlEnabled: boolean; html: string;
  smtpEnabled: boolean; smtpLogin: string; smtpEmail: string; smtpSender: string; smtpHost: string; smtpPort: string; smtpSsl: boolean;
  webinarName: string; linkName: string; redirect: string; social: boolean; questions: boolean; questionEmail: string;
  logo: string; lightLogo: string; pauseImage: string; backgrounds: string[]; color: string;
  agreements: Agreement[]; checkedByDefault: boolean;
};
export type BrandingState = { templates: BrandingTemplate[]; defaultId: string };
export const brandingKey = (environment: 'cloud' | 'on-prem') => `mts-link-${environment}-branding-v1`;
export function newTemplate(id: string, name = ''): BrandingTemplate {
  return { id, created: '2026-11-30', name, replyTo: '', sender: '', signatureEnabled: false, signature: '', htmlEnabled: false, html: defaultReminder,
    smtpEnabled: false, smtpLogin: '', smtpEmail: '', smtpSender: '', smtpHost: '', smtpPort: '', smtpSsl: false,
    webinarName: name, linkName: name, redirect: '', social: true, questions: false, questionEmail: '',
    logo: '', lightLogo: '', pauseImage: '', backgrounds: [], color: '#9013FE', agreements: [], checkedByDefault: false };
}
export function brandingSeed(): BrandingState {
  return { templates: [{ ...newTemplate('brand-default', 'Демоорганизация'), sender: 'Демоорганизация', logo: '/brand/mts-link-dark.svg', lightLogo: '/brand/mts-link.svg' }], defaultId: 'brand-default' };
}
const email = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export function brandingErrors(value: BrandingTemplate): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!value.name.trim() || [...value.name.trim()].length > 32) errors.name = 'Введите название: не более 32 символов';
  if (value.replyTo && !email(value.replyTo)) errors.replyTo = 'Введите корректный адрес электронной почты';
  if (value.signatureEnabled && !value.signature.trim()) errors.signature = 'Введите текст подписи';
  if (value.htmlEnabled && !value.html.trim()) errors.html = 'Введите HTML-шаблон';
  if (value.smtpEnabled) {
    for (const key of ['smtpLogin', 'smtpSender', 'smtpHost'] as const) if (!value[key].trim()) errors[key] = 'Заполните поле';
    if (!email(value.smtpEmail)) errors.smtpEmail = 'Введите корректный адрес электронной почты';
    if (!/^\d+$/.test(value.smtpPort) || +value.smtpPort < 1 || +value.smtpPort > 65535) errors.smtpPort = 'Введите порт от 1 до 65535';
  }
  if (value.redirect) { try { const url = new URL(value.redirect); if (!['https:', 'http:'].includes(url.protocol)) throw new Error(); } catch { errors.redirect = 'Введите полный адрес HTTP или HTTPS'; } }
  if (value.questions && !email(value.questionEmail)) errors.questionEmail = 'Введите корректный адрес электронной почты';
  if (!/^#[0-9a-f]{6}$/i.test(value.color)) errors.color = 'Используйте код #RRGGBB';
  if (value.agreements.some(item => !item.text.trim())) errors.agreements = 'Заполните текст каждого соглашения';
  return errors;
}
export function isBrandingState(value: unknown): value is BrandingState {
  if (!value || typeof value !== 'object') return false;
  const state = value as BrandingState;
  const sample = newTemplate('');
  return Array.isArray(state.templates) && state.templates.length > 0 && typeof state.defaultId === 'string' && state.templates.some(item => item.id === state.defaultId)
    && new Set(state.templates.map(item => item?.id)).size === state.templates.length
    && state.templates.every(item => item && Object.entries(sample).every(([key, fallback]) => Array.isArray(fallback) ? Array.isArray(item[key as keyof BrandingTemplate]) : typeof item[key as keyof BrandingTemplate] === typeof fallback)
      && item.backgrounds.every(image => typeof image === 'string') && item.agreements.every(a => a && typeof a.id === 'string' && typeof a.text === 'string' && typeof a.required === 'boolean'));
}
export function reminderPreview(template: BrandingTemplate): string {
  const examples: Record<string, string> = { title: 'Напоминание о мероприятии', name: 'Участник', webinar_name: 'Демонстрация продукта', webinar_date: '30 ноября 2026, 12:00 (UTC+3)', image_url: '', text: 'Мероприятие скоро начнётся.', link: '#preview' };
  return template.html.replace(/\{\{(\w+)\}\}/g, (match, key: string) => examples[key] ?? match);
}
