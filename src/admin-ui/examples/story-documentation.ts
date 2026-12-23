import type { Meta } from '@storybook/react-vite';

type ArgTypes = NonNullable<Meta['argTypes']>;

export function playgroundControls(description: string, integration: string, argTypes: ArgTypes) {
  // Storybook matches the displayed arg name when one is provided.
  const include = Object.entries(argTypes).filter(([, argType]) => argType?.control !== false)
    .map(([name, argType]) => argType?.name || name);
  return {
    argTypes,
    parameters: { controls: { include }, docs: { description: { component: description }, integration } },
  };
}

export function exampleControls(description: string, variants: Record<string, string>, extra: ArgTypes, integration: string) {
  return playgroundControls(description, integration, {
    variant: { name: 'Сценарий', description: 'Selects the synthetic fixture.', options: Object.keys(variants),
      control: { type: 'select', labels: variants }, table: { category: 'Сценарий' } },
    ...extra,
  });
}
