/// <reference types="vite/client" />

const localStorybookUrl = 'http://127.0.0.1:6006/';
const publishedStorybookUrl = 'https://ninkiminjaj-storybook.vercel.app/';

function storybookUrl() {
  const configured = import.meta.env?.VITE_STORYBOOK_URL?.trim();
  const destination = configured || (import.meta.env?.DEV ? localStorybookUrl : publishedStorybookUrl);
  try {
    const url = new URL(destination, window.location.origin);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return;
    if (!url.pathname.endsWith('/')) url.pathname += '/';
    return url;
  } catch {
    return;
  }
}

export async function openStorybook(notify: (message: string) => void) {
  const url = storybookUrl();
  if (!url) {
    notify('Адрес Storybook не настроен.');
    return;
  }

  // Reserve the tab during the click to retain user activation while probing the index.
  const tab = window.open('', '_blank');
  if (!tab) {
    notify('Разрешите открывать новые вкладки для Storybook.');
    return;
  }

  try {
    tab.opener = null;
    tab.document.title = 'Storybook';
    tab.document.body.textContent = 'Проверяем доступность Storybook…';
    const response = await fetch(new URL('index.json', url), {
      cache: 'no-store',
      signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) throw new Error('Storybook index unavailable');
    const index = await response.json();
    if (typeof index?.v !== 'number' || !index.entries || !Object.keys(index.entries).length) {
      throw new Error('Invalid Storybook index');
    }
    if (!tab.closed) tab.location.replace(url.href);
  } catch {
    if (tab.closed) return;
    tab.close();
    notify('Storybook недоступен. Попробуйте открыть его позже.');
  }
}
