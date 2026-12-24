export type LogoAsset = { name: string; size: number; source: string };

export const ORGANIZATION_LOGOS_STORAGE = 'mts-link-admin-organization-logos-v1';
function validAsset(value: unknown): value is LogoAsset {
  if (!value || typeof value !== 'object') return false;
  const asset = value as LogoAsset;
  return typeof asset.name === 'string' && Number.isSafeInteger(asset.size) && asset.size > 0 && asset.size <= 1024 * 1024
    && typeof asset.source === 'string' && /^data:image\/(png|jpeg|svg\+xml|tiff);base64,[a-z0-9+/=]+$/i.test(asset.source);
}
export function loadOrganizationLogo(): LogoAsset | null {
  try {
    const stored = JSON.parse(localStorage.getItem(ORGANIZATION_LOGOS_STORAGE) ?? 'null');
    if (validAsset(stored?.primary)) return stored.primary;
    // Older 2B prototypes allowed a second variant. Preserve an existing image
    // when the user had uploaded only the dark variant.
    if (validAsset(stored?.dark)) return stored.dark;
  } catch { /* Missing or malformed saved files are treated as empty. */ }
  return null;
}
