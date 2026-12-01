import { useState } from 'react';
const preferenceKey = 'mts-link-on-prem-lab-overview-open-v1';
export function useOverviewPreference(wide: boolean) {
  const [preference, setPreference] = useState<boolean | null>(() => {
    try { const saved = sessionStorage.getItem(preferenceKey); return saved === 'true' ? true : saved === 'false' ? false : null; } catch { return null; }
  });
  const setOpen = (value: boolean) => {
    setPreference(value);
    try { sessionStorage.setItem(preferenceKey, String(value)); } catch { /* Session memory remains usable. */ }
  };
  return { open: preference ?? wide, setOpen };
}
