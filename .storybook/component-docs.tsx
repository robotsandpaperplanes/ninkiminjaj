import { Box } from '@mui/material';
import { ArgTypes, Controls, Description, Primary, Source, Title, useOf } from '@storybook/addon-docs/blocks';

export default function ComponentDocs() {
  const { story } = useOf('story', ['story']);
  const { controls, docs } = story.parameters;
  const editable: string[] = controls?.include ?? [];
  const reference = Object.entries(story.argTypes).filter(([, argType]) => !argType?.table?.disable)
    .map(([name, argType]) => argType?.name || name).filter(name => !editable.includes(name));

  return <>
    <Title />
    <Description />
    <Primary />
    {(editable.length > 0 || reference.length > 0) && <Box sx={{
      // Keep native category labels legible against the dark Docs table.
      '& .docblock-argstable-body > tr[title] > td:first-of-type': { color: 'inherit' },
    }}>
      {editable.length > 0 && <Controls include={editable} />}
      {reference.length > 0 && <ArgTypes include={reference} />}
    </Box>}
    {docs?.integration && <>
      <h2>Integration example</h2>
      <Source code={docs.integration} language="tsx" />
    </>}
  </>;
}
