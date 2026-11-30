import { expect, spyOn, test } from 'bun:test';
import { createTestRenderer } from '@opentui/core/testing';
import { parseKeypress } from '@opentui/core';
import { MarkdownPreviewApp } from './src/app';

test('Escape waits for the renderer to close before exiting', async () => {
  const { renderer } = await createTestRenderer({ width: 40, height: 12 });
  const actualClosed = renderer.closed;
  let finishClose!: () => void;
  const delayedClose = new Promise<void>(resolve => { finishClose = resolve; });
  Object.defineProperty(renderer, 'closed', { configurable: true, get: () => delayedClose });
  const exit = spyOn(process, 'exit').mockImplementation((() => undefined) as typeof process.exit);
  const app = new MarkdownPreviewApp('unused.md');
  const internals = app as unknown as {
    renderer: typeof renderer;
    setupKeyboard: () => void;
    keyboardHandler: (key: NonNullable<ReturnType<typeof parseKeypress>>) => void;
  };
  internals.renderer = renderer;
  internals.setupKeyboard();

  try {
    const key = parseKeypress('\x1b');
    if (!key) throw new Error('Escape key was not parsed');
    internals.keyboardHandler(key);
    expect(exit).not.toHaveBeenCalled();
    finishClose();
    await delayedClose;
    await Promise.resolve();
    expect(exit).toHaveBeenCalledWith(0);
  } finally {
    exit.mockRestore();
    finishClose();
    app.destroy();
    await actualClosed;
  }
});
