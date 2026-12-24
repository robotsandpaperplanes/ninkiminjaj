import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.ORGANIZATION_TEST_URL || 'http://127.0.0.1:5187';
const output = 'output/playwright/organization-2b';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL || 'chrome' });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const button = name => page.getByRole('button', { name, exact: true });
const title = name => page.getByRole('heading', { name, exact: true });
const file = (name, fill) => ({ name, mimeType: 'image/svg+xml', buffer: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="20"><rect width="80" height="20" fill="${fill}"/></svg>`) });
const assertVisible = async locator => locator.waitFor({ state: 'visible' });
async function scenario(label) {
  await button('Сценарии прототипа').click();
  await page.getByRole('menuitem', { name: new RegExp(label) }).click();
}
async function chooseLogo(label, asset) { await page.getByLabel(label, { exact: true }).and(page.locator('input[type="file"]')).setInputFiles(asset); }
async function preview(label) { return page.getByAltText(label).getAttribute('src'); }
async function waitImage(label) { await page.getByAltText(label).waitFor(); await page.getByAltText(label).evaluate(img => img.decode()); }
try {
  await mkdir(output, { recursive: true });
  await page.goto(`${base}/cloud/organization`);
  await title('Организация').waitFor();
  await scenario('Текущий вариант');
  await assertVisible(page.getByRole('tab', { name: 'Телефония' }));
  await scenario('Целевой вариант');
  await title('Основная информация').waitFor();
  assert.equal(await page.getByRole('tab', { name: 'Телефония' }).count(), 0);
  const info = page.locator('section').filter({ has: title('Основная информация') }).last();
  const geometry = await info.evaluate(card => {
    const buttons = [...card.querySelectorAll('button')];
    const bounds = card.getBoundingClientRect();
    return buttons.map(button => {
      const rect = button.getBoundingClientRect();
      const divider = getComputedStyle(button, '::after');
      return { height: rect.height, left: rect.left - bounds.left, right: bounds.right - rect.right,
        bottom: bounds.bottom - rect.bottom, dividerLeft: divider.left, dividerRight: divider.right, dividerContent: divider.content };
    });
  });
  assert.equal(geometry.length, 2);
  for (const rowBounds of geometry) {
    assert.equal(rowBounds.height, 56);
    assert.equal(rowBounds.left, 1);
    assert.equal(rowBounds.right, 1);
  }
  assert.equal(geometry[0].dividerLeft, '24px');
  assert.equal(geometry[0].dividerRight, '0px');
  assert.equal(geometry[1].dividerContent, 'none');
  assert.equal(geometry[1].bottom, 1);
  const firstInfoRow = info.getByRole('button', { name: /Название организации/ });
  for (const x of [1, (await firstInfoRow.boundingBox()).width - 1]) {
    await firstInfoRow.hover({ position: { x, y: 28 } });
    assert.notEqual(await firstInfoRow.evaluate(row => getComputedStyle(row).backgroundColor), 'rgba(0, 0, 0, 0)');
  }
  console.log('PASS information rows have full-width targets, 56px height and inset divider');
  await button('Включить светлую тему').click();
  await page.screenshot({ path: `${output}/reference-empty-light.png`, fullPage: true, animations: 'disabled' });
  await button('Включить тёмную тему').click();
  const row = page.getByRole('button', { name: /Название организации/ });
  const before = await row.innerText();
  await row.focus(); await row.press('Enter');
  let dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill('Демо отмена');
  await dialog.getByRole('button', { name: 'Отмена' }).click();
  assert.equal(await row.innerText(), before);
  await row.click(); await dialog.getByRole('textbox').fill('Демо организация 2B');
  await dialog.getByRole('button', { name: 'Сохранить' }).click();
  await assertVisible(row.getByText('Демо организация 2B'));
  await info.getByRole('button', { name: /^Домен / }).click();
  await assertVisible(dialog.getByText('Домен организации недоступен для изменения.'));
  await dialog.getByRole('button', { name: 'Закрыть' }).click();
  console.log('PASS scenario switching, name cancel/save, immutable slug');

  const logos = page.locator('section').filter({ has: title('Логотип') }).last();
  await chooseLogo('Логотип', file('primary.svg', 'blue'));
  await waitImage('Логотип — светлый фон');
  let primary = await preview('Логотип — светлый фон');
  assert.equal(await preview('Логотип — тёмный фон'), primary);
  assert.equal(await logos.getByRole('button', { name: 'Сохранить' }).count(), 0);
  await chooseLogo('Логотип', file('replace.svg', 'red'));
  await page.getByText('replace.svg', { exact: false }).waitFor();
  assert.notEqual(await preview('Логотип — светлый фон'), primary);
  primary = await preview('Логотип — светлый фон');
  assert.equal(await preview('Логотип — тёмный фон'), primary);
  await page.reload(); await waitImage('Логотип — светлый фон'); await waitImage('Логотип — тёмный фон');
  assert.equal(await preview('Логотип — светлый фон'), primary);
  assert.equal(await preview('Логотип — тёмный фон'), primary);
  await logos.getByRole('button', { name: 'Удалить' }).click();
  assert.equal(await page.getByAltText('Логотип — тёмный фон').count(), 0);
  await page.reload();
  await logos.getByRole('button', { name: 'Добавить логотип' }).waitFor();
  await chooseLogo('Логотип', file('primary.svg', 'blue'));
  await waitImage('Логотип — светлый фон');
  primary = await preview('Логотип — светлый фон');
  console.log('PASS single logo preview, immediate replacement/removal and refresh');
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    window.restoreOrgStorage = () => { Storage.prototype.setItem = original; };
    Storage.prototype.setItem = function(key, value) {
      if (key === 'mts-link-admin-organization-logos-v1') throw new DOMException('Test quota exceeded', 'QuotaExceededError');
      return original.call(this, key, value);
    };
  });
  await chooseLogo('Логотип', file('storage-failure.svg', 'green'));
  await assertVisible(logos.getByText(/Не удалось сохранить логотип/));
  await page.evaluate(() => window.restoreOrgStorage());
  assert.equal(await preview('Логотип — светлый фон'), primary);
  console.log('PASS logo storage failure preserves the previous saved asset');


  await button('Управлять ссылками').click();
  dialog = page.getByRole('dialog', { name: 'Управление ссылками' });
  await assertVisible(dialog.getByText('Основная ссылка', { exact: true }));
  await dialog.getByRole('button', { name: 'Создать ссылку' }).click();
  await dialog.getByRole('textbox', { name: 'Название ссылки' }).fill('Ссылка теста');
  await dialog.getByRole('button', { name: 'Создать ссылку' }).click();
  await assertVisible(dialog.getByText('Ссылка теста', { exact: true }));
  const card = dialog.locator('.MuiPaper-root').filter({ hasText: 'Ссылка теста' }).last();
  await card.getByRole('button', { name: 'Копировать' }).click();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^https:\/\/link\.example\/organization\/invite\/demo-organization-[a-f0-9-]+$/);
  await dialog.getByRole('button', { name: 'Действия: Ссылка теста' }).click();
  await page.getByRole('menuitem', { name: 'Переименовать' }).click();
  await dialog.getByRole('textbox').fill('Ссылка переименована');
  await dialog.getByRole('button', { name: 'Сохранить' }).click();
  await dialog.getByRole('button', { name: 'Действия: Ссылка переименована' }).click();
  await page.getByRole('menuitem', { name: 'Отозвать' }).click();
  await dialog.getByRole('button', { name: 'Отозвать' }).click();
  assert.equal(await dialog.getByText('Ссылка переименована', { exact: true }).count(), 0);
  await dialog.getByRole('tab', { name: 'История' }).click();
  await assertVisible(dialog.getByText('Отозвана'));
  await page.reload();
  await button('Управлять ссылками').click();
  await dialog.getByRole('tab', { name: 'История' }).click();
  await assertVisible(dialog.getByText('Ссылка переименована', { exact: true }));
  await dialog.getByRole('button', { name: 'Закрыть' }).first().click();
  console.log('PASS invitation migrated primary, create, copy, rename, revoke and refresh');

  const settings = page.locator('section').filter({ has: title('Добавление в организацию') }).last();
  const joiningRows = await settings.evaluate(card => {
    const bounds = card.getBoundingClientRect();
    return [...card.querySelectorAll('.MuiFormControlLabel-root')].map(row => {
      const rect = row.getBoundingClientRect();
      return { height: rect.height, left: rect.left - bounds.left, right: bounds.right - rect.right, bottom: bounds.bottom - rect.bottom };
    });
  });
  assert.equal(joiningRows.length, 2);
  assert.equal(joiningRows[0].height, 80);
  assert.equal(joiningRows[1].height, 56);
  assert.equal(joiningRows[1].bottom, 1);
  assert(joiningRows.every(row => row.left === 1 && row.right === 1));
  const domain = settings.getByRole('switch', { name: /почтовым доменом/ });
  const password = settings.getByRole('switch', { name: /Защитить ссылку/ });
  assert(await password.isDisabled());
  await domain.click();
  const domainValue = await domain.isChecked();
  assert.equal(await settings.getByRole('button', { name: 'Сохранить' }).count(), 0);
  await page.reload(); await domain.waitFor();
  assert.equal(await domain.isChecked(), domainValue);
  assert(await password.isDisabled());
  console.log('PASS immediate domain joining persists and password protection remains unavailable');
  for (const [label, tab] of [['Управление продуктами', 'products'], ['Права по умолчанию', 'permissions'], ['Настройки по умолчанию', 'settings']]) {
    await button(label).click();
    await page.waitForURL(new RegExp(`/cloud/multi-groups/[^?]+\\?tab=${tab}$`));
    await page.goBack();
    await title('Основная информация').waitFor();
  }
  console.log('PASS informational alert navigates to existing group defaults');


  for (const width of [1920, 1600, 1440, 1280, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await title('Файлы').waitFor();
    // Let the shell's responsive sidebar and the previous drawer's scroll lock settle.
    await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth, null, { timeout: 3000 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Page overflow at ${width}`);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `${output}/page-${width}.png`, fullPage: true, animations: 'disabled' });
    await button('Управлять ссылками').click();
    await dialog.waitFor();
    assert(await dialog.evaluate(el => el.getBoundingClientRect().width <= innerWidth && el.scrollWidth <= el.clientWidth), `Drawer overflow at ${width}`);
    await page.screenshot({ path: `${output}/drawer-${width}.png`, animations: 'disabled' });
    assert(await dialog.evaluate(el => el.getBoundingClientRect().right <= innerWidth + 1 && el.getBoundingClientRect().left >= -1), `Drawer offscreen at ${width}`);
    await dialog.getByRole('button', { name: 'Закрыть' }).first().click();
    await dialog.waitFor({ state: 'hidden' });
    console.log(`PASS responsive ${width}px`);
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await scenario('Текущий вариант'); await assertVisible(page.getByRole('tab', { name: 'Телефония' }));
  for (const [path, heading] of [['/cloud/employees', 'Сотрудники'], ['/cloud/groups', 'Группы (сейчас)'], ['/cloud/multi-groups', 'Группы (мульти)'], ['/cloud/roles', 'Роли'], ['/cloud/branding', 'Брендирование'], ['/on-prem/accounts', 'Аккаунты'], ['/on-prem-lab/accounts', 'Аккаунты']]) {
    await page.goto(base + path); await title(heading).waitFor();
    console.log('PASS regression ' + path);
  }
  await page.goto(base + '/cloud/organization');
  await scenario('Целевой вариант');
  await page.evaluate(() => {
    const key = 'mts-link-admin-organization-invitations-v1';
    const data = JSON.parse(localStorage.getItem(key));
    const fixture = { createdAt: '2025-01-01T00:00:00.000Z', status: 'active', usedCount: 0, maxUses: null, expiresAt: null };
    data.links.push({ ...fixture, id: 'expired', name: 'Истекшая тестовая', token: 'demo-test-expired', expiresAt: '2025-01-02T00:00:00.000Z' },
      { ...fixture, id: 'exhausted', name: 'Исчерпанная тестовая', token: 'demo-test-exhausted', maxUses: 1, usedCount: 1 });
    localStorage.setItem(key, JSON.stringify(data));
  });
  await page.reload();
  await button('Управлять ссылками').click();
  await dialog.getByRole('tab', { name: 'История' }).click();
  await assertVisible(dialog.getByText('Истёк срок', { exact: true }));
  await assertVisible(dialog.getByText('Лимит исчерпан', { exact: true }));
  await dialog.getByRole('button', { name: 'Закрыть' }).first().click();
  await dialog.waitFor({ state: 'hidden' });
  await button('Включить светлую тему').click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${output}/light-1440.png`, fullPage: true, animations: 'disabled' });
  await waitImage('Логотип — светлый фон');
  await waitImage('Логотип — тёмный фон');
  console.log('PASS deterministic expired and exhausted UI states, light theme previews');
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
