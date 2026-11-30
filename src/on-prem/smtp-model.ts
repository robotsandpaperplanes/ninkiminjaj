export type SMTPConfiguration = {
  version: number; host: string; port: string; senderEmail: string; senderName: string;
  authentication: boolean; username: string; passwordConfigured: boolean;
  encryption: boolean; encryptionType: 'ssl' | 'tls'; autoTLS: boolean; priorityHosts: boolean;
};
export type SMTPDraft = SMTPConfiguration & { password: string };
export function createSMTPConfiguration(): SMTPConfiguration {
  return { version: 1, host: 'smtp.example.test', port: '465', senderEmail: 'notifications@example.test', senderName: 'МТС Линк · демо', authentication: true, username: 'demo@example.test', passwordConfigured: true, encryption: true, encryptionType: 'ssl', autoTLS: false, priorityHosts: false };
}
const email = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export function smtpErrors(value: SMTPDraft): Partial<Record<keyof SMTPDraft, string>> {
  const errors: Partial<Record<keyof SMTPDraft, string>> = {};
  if (!value.host.trim() || value.host.length > 253 || !/^[a-z\d](?:[a-z\d.-]*[a-z\d])?$/i.test(value.host.trim()) || value.host.split('.').some(label => !label || label.length > 63 || label.startsWith('-') || label.endsWith('-'))) errors.host = 'Укажите хост без протокола, порта и пути.';
  if (!/^\d+$/.test(value.port) || Number(value.port) < 1 || Number(value.port) > 65535) errors.port = 'Порт должен быть целым числом от 1 до 65535.';
  if (!email(value.senderEmail.trim())) errors.senderEmail = 'Укажите корректный адрес отправителя.';
  if (!value.senderName.trim()) errors.senderName = 'Укажите имя отправителя.';
  if (value.authentication && !value.username.trim()) errors.username = 'Укажите пользователя.';
  if (value.authentication && !value.passwordConfigured && !value.password.trim()) errors.password = 'Укажите демонстрационный пароль.';
  if (value.encryption && !['ssl', 'tls'].includes(value.encryptionType)) errors.encryptionType = 'Выберите тип шифрования.';
  return errors;
}
// Use an explicit allowlist: never write a draft password into browser storage.
export function saveSMTPConfiguration(value: SMTPDraft): SMTPConfiguration {
  if (Object.keys(smtpErrors(value)).length) throw new Error('Invalid SMTP configuration');
  return { version: 1, host: value.host.trim().toLowerCase(), port: String(Number(value.port)), senderEmail: value.senderEmail.trim(), senderName: value.senderName.trim(), authentication: value.authentication, username: value.username.trim(), passwordConfigured: value.passwordConfigured || !!value.password, encryption: value.encryption, encryptionType: value.encryptionType, autoTLS: value.autoTLS, priorityHosts: value.priorityHosts };
}
export function restoreSMTPConfiguration(value: SMTPConfiguration): SMTPConfiguration {
  if (['host', 'port', 'senderEmail', 'senderName', 'username'].some(key => typeof value[key as keyof SMTPConfiguration] !== 'string') || ['authentication', 'passwordConfigured', 'encryption', 'autoTLS', 'priorityHosts'].some(key => typeof value[key as keyof SMTPConfiguration] !== 'boolean') || !['ssl', 'tls'].includes(value.encryptionType)) throw new Error('Invalid SMTP configuration');
  return saveSMTPConfiguration({ ...value, password: '' });
}
