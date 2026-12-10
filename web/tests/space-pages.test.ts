import assert from 'node:assert/strict';
import test from 'node:test';

import { createSpacePageAdapter } from '../src/plugins/space-pages.ts';

function adapterWithReadError(error: unknown) {
  return createSpacePageAdapter({
    read: async () => { throw error; },
    createOnly: async () => {},
    refresh: async () => {},
    open: async () => {},
  }, () => true);
}

test('a page that does not exist reads as null in every Windows locale', async () => {
  const messages = [
    'No such file or directory (os error 2)',
    'The system cannot find the file specified. (os error 2)',
    'The system cannot find the path specified. (os error 3)',
    '系统找不到指定的文件。(os error 2)',
    '系统找不到指定的路径。(os error 3)',
  ];
  for (const message of messages) {
    const adapter = adapterWithReadError(new Error(message));
    assert.equal(await adapter.read('journal/2026-12-10.md'), null, message);
  }
});

test('errors that are not a missing file still surface', async () => {
  for (const message of [
    '拒绝访问。(os error 5)',
    'Access is denied. (os error 5)',
    'Git could not read the remote',
  ]) {
    const adapter = adapterWithReadError(new Error(message));
    await assert.rejects(() => adapter.read('journal/2026-12-10.md'));
  }
});

test('an ENOENT code counts as a missing file', async () => {
  const error = Object.assign(new Error('boom'), { code: 'ENOENT' });
  const adapter = adapterWithReadError(error);
  assert.equal(await adapter.read('journal/2026-12-10.md'), null);
});
