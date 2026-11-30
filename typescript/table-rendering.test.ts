import { afterEach, expect, test } from 'bun:test';
import { MarkdownRenderable, SyntaxStyle } from '@opentui/core';
import { createTestRenderer } from '@opentui/core/testing';

const renderers: Array<{
  renderer: Awaited<ReturnType<typeof createTestRenderer>>['renderer'];
  style?: SyntaxStyle;
  markdown?: MarkdownRenderable;
}> = [];

afterEach(async () => {
  for (const { renderer, style, markdown } of renderers.splice(0)) {
    markdown?.destroy();
    style?.destroy();
    renderer.destroy();
    await renderer.closed;
  }
});

test('wraps long markdown table cells instead of clipping their endings', async () => {
  const setup = await createTestRenderer({ width: 36, height: 16 });
  const resources: (typeof renderers)[number] = { renderer: setup.renderer };
  renderers.push(resources);
  const style = SyntaxStyle.fromStyles({}, setup.renderer.nativeScene);
  resources.style = style;
  const markdown = new MarkdownRenderable(setup.renderer, {
    id: 'wrapped-table',
    width: '100%',
    syntaxStyle: style,
    content: '| First column | Second column |\n| --- | --- |\n| alpha beta gamma delta epsilon | one two three four five six |',
  });
  resources.markdown = markdown;
  setup.renderer.root.add(markdown);

  await setup.renderOnce();

  const frame = setup.captureCharFrame();
  expect(frame).toContain('epsilon');
  expect(frame).toContain('six');
});

test('keeps an edited markdown table between its surrounding paragraphs', async () => {
  const setup = await createTestRenderer({ width: 48, height: 16 });
  const resources: (typeof renderers)[number] = { renderer: setup.renderer };
  renderers.push(resources);
  const style = SyntaxStyle.fromStyles({}, setup.renderer.nativeScene);
  resources.style = style;

  const markdown = new MarkdownRenderable(setup.renderer, {
    id: 'ordered-table',
    width: '100%',
    syntaxStyle: style,
    content: 'Before marker\n\n| Value |\n| --- |\n| old value |\n\nAfter marker',
  });
  resources.markdown = markdown;
  setup.renderer.root.add(markdown);
  await setup.renderOnce();

  markdown.content = 'Before marker\n\n| Value |\n| --- |\n| updated value |\n\nAfter marker';
  await setup.renderOnce();

  const frame = setup.captureCharFrame();
  const before = frame.indexOf('Before marker');
  const table = frame.indexOf('updated value');
  const after = frame.indexOf('After marker');
  expect(before).toBeGreaterThanOrEqual(0);
  expect(table).toBeGreaterThan(before);
  expect(after).toBeGreaterThan(table);
});
