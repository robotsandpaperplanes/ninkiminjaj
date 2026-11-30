export const SSO_STORAGE = 'mts-link-admin-sso-v1';
export type MeetingPolicy = 'none' | 'all' | 'selected';
export type SsoProvider = {
  protocol: 'OAuth'; provider: 'Google Workspace'; clientId: string;
  secretConfigured: boolean; scopes: string; certificate: string;
};
export type SsoDomain = { id: string; name: string; verified: boolean };
export type SsoState = {
  version: 1; tab: 'identification' | 'synchronization'; provider: SsoProvider;
  domains: SsoDomain[]; allowSignIn: boolean; ssoOnlyRegistration: boolean;
  meetingPolicy: MeetingPolicy; employeeIds: string[];
};

export function createSsoState(): SsoState {
  return {
    version: 1, tab: 'identification',
    provider: { protocol: 'OAuth', provider: 'Google Workspace', clientId: 'demo_cloud_sso_client',
      secretConfigured: true, scopes: 'openid email profile', certificate: 'Демонстрационный сертификат провайдера · demo-cloud-sso' },
    domains: [
      { id: 'sso-domain-1', name: 'paper.example', verified: true },
      { id: 'sso-domain-2', name: 'sales.paper.example', verified: false },
    ],
    allowSignIn: false, ssoOnlyRegistration: false, meetingPolicy: 'none', employeeIds: [],
  };
}

export function domainError(input: string, domains: SsoDomain[]): string {
  const name = input.trim().toLowerCase();
  if (!name) return 'Введите домен';
  if (name.length > 253 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])$/i.test(name)) {
    return 'Введите домен без протокола, пути и адреса электронной почты, например company.example';
  }
  return domains.some(domain => domain.name.toLowerCase() === name) ? 'Этот домен уже добавлен' : '';
}

export function providerErrors(provider: SsoProvider, secret = '') {
  return {
    clientId: !provider.clientId.trim() ? 'Введите идентификатор клиента' : /\s/.test(provider.clientId.trim()) || provider.clientId.length > 1024 ? 'Идентификатор не должен содержать пробелы и превышать 1024 символа' : '',
    secret: !provider.secretConfigured && !secret.trim() ? 'Введите демонстрационный ключ' : secret && !secret.trim() ? 'Ключ не должен состоять из пробелов' : '',
    scopes: !provider.scopes.trim() ? 'Укажите области доступа' : provider.scopes.length > 2048 || !/^[\x21\x23-\x5b\x5d-\x7e]+(?: +[\x21\x23-\x5b\x5d-\x7e]+)*$/.test(provider.scopes.trim()) ? 'Укажите области доступа через пробел' : '',
    certificate: provider.certificate.length > 16000 ? 'Максимум 16000 символов' : '',
  };
}

// Store only a configured marker for the demo secret; never retain credential text.
export function loadSsoState(): SsoState {
  const defaults = createSsoState();
  try {
    const saved: SsoState | null = JSON.parse(localStorage.getItem(SSO_STORAGE) ?? 'null');
    if (!saved || saved.version !== 1) return defaults;
    const provider = saved.provider;
    const validProvider = provider && provider.protocol === 'OAuth' && provider.provider === 'Google Workspace'
      && typeof provider.clientId === 'string' && typeof provider.secretConfigured === 'boolean'
      && typeof provider.scopes === 'string' && typeof provider.certificate === 'string'
      && !Object.values(providerErrors(provider)).some(Boolean);
    const domains: SsoDomain[] = [];
    if (Array.isArray(saved.domains)) for (const domain of saved.domains) {
      if (domain && typeof domain.id === 'string' && domain.id && !domains.some(d => d.id === domain.id)
        && typeof domain.name === 'string' && typeof domain.verified === 'boolean' && !domainError(domain.name, domains)) {
        domains.push({ id: domain.id, name: domain.name.trim().toLowerCase(), verified: domain.verified });
      }
    }
    return {
      ...defaults, tab: saved.tab === 'synchronization' ? 'synchronization' : 'identification',
      provider: validProvider ? { protocol: provider.protocol, provider: provider.provider, clientId: provider.clientId,
        secretConfigured: provider.secretConfigured, scopes: provider.scopes, certificate: provider.certificate } : defaults.provider,
      domains: Array.isArray(saved.domains) ? domains : defaults.domains,
      allowSignIn: typeof saved.allowSignIn === 'boolean' ? saved.allowSignIn : defaults.allowSignIn,
      ssoOnlyRegistration: typeof saved.ssoOnlyRegistration === 'boolean' ? saved.ssoOnlyRegistration : defaults.ssoOnlyRegistration,
      meetingPolicy: ['none', 'all', 'selected'].includes(saved.meetingPolicy) ? saved.meetingPolicy : defaults.meetingPolicy,
      employeeIds: Array.isArray(saved.employeeIds) ? [...new Set(saved.employeeIds.filter((id): id is string => typeof id === 'string'))] : [],
    };
  } catch { return defaults; }
}
