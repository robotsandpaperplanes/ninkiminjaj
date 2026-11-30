import test from 'node:test';
import assert from 'node:assert/strict';
import { productPages, productAvailability, changeDomain, productSeed, restoreProduct } from '../src/on-prem/product-admin-model.ts';
import { inventory } from '../src/on-prem/product-admin-catalog.ts';
import { parseRoute, routePath } from '../src/app/routes.ts';
import { onPremNavigation } from '../src/on-prem/navigation.ts';

test('all fifteen destinations retain five separate groups and round-trip direct URLs', () => {
  const products = onPremNavigation.find(group => group.id === 'products');
  assert.equal(Object.keys(productPages).length, 15);
  for (const [section, page] of Object.entries(productPages)) {
    const group = products.items.find(item => item.id === page.product);
    assert(group.children.some(child => child.section === section));
    const route = { mode: 'on-prem', section };
    assert.deepEqual(parseRoute(routePath(route)), route);
    for (const tab of page.tabs) {
      const data = inventory(section, tab);
      assert(data.description);
      assert(data.columns.length);
      for (const row of data.rows) assert.equal(row.length, data.columns.length);
    }
  }
});

test('installation and availability remain distinct; deployment pairs are explicit', () => {
  assert.deepEqual(productAvailability('reduced', 'mail'), { installed: false, available: true });
  assert.deepEqual(productAvailability('mail-outage', 'mail'), { installed: true, available: false });
  for (const product of ['boards', 'calendar', 'drive', 'documents']) assert.deepEqual(productAvailability('mail-outage', product), { installed: true, available: true });
  for (const product of ['drive', 'documents']) assert.deepEqual(productAvailability('storage-outage', product), { installed: true, available: false });
});

test('domain demo changes are idempotent, isolated and retain failed results', () => {
  const original = productSeed();
  const baseline = structuredClone(original);
  assert.equal(changeDomain(original, '', false), original);
  assert.equal(changeDomain(original, original.domains[0], false), original);
  const added = changeDomain(original, 'second.example.test', false);
  assert(added.domains.includes('second.example.test'));
  const failed = changeDomain(added, 'second.example.test', true, true);
  assert.deepEqual(failed.domains, added.domains);
  assert.match(failed.history[0].result, /Ошибка/);
  const removed = changeDomain(failed, 'second.example.test', true);
  assert(!removed.domains.includes('second.example.test'));
  assert.equal(removed.history.length, 3);
  assert.deepEqual(original, baseline);
  assert.deepEqual(restoreProduct(JSON.parse(JSON.stringify(removed))), removed);
  assert.deepEqual(restoreProduct({ version: 1, domains: null }), productSeed());
});

test('delegation, domains and control retain product ownership', () => {
  assert(productPages['mail-aliases'].tabs.includes('Доступ к ящикам'));
  assert(!productPages['calendar-delegation'].tabs.includes('Доступ к ящикам'));
  assert(productPages['mail-settings'].tabs.includes('Домены Почты'));
  assert(productPages['documents-control'].tabs.every(tab => tab.endsWith('Диска')));
  assert(!productPages['documents-templates'].tabs.some(tab => /Одобрить|Отклонить/.test(tab)));
});
