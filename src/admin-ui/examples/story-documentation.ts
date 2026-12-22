import { catalog } from './catalog';

export function storyDocumentation(name: string) {
  const entry = catalog.find(item => item.name === name);
  if (!entry) throw new Error(`Unknown component: ${name}`);
  return { docs: { description: { component: entry.purpose }, source: { code: entry.snippet } } };
}
