import type { Meta } from '@storybook/react-vite';

export function exampleControls(description: string, variants: Record<string, string>, extra: NonNullable<Meta['argTypes']> = {}) {
  const argTypes: NonNullable<Meta['argTypes']> = {
    variant: { description: 'Selects the synthetic fixture.', options: Object.keys(variants), control: { type: 'select', labels: variants } },
    ...extra,
  };
  return {
    argTypes,
    parameters: { controls: { include: Object.keys(argTypes) }, docs: { description: { component: description } } },
  };
}
