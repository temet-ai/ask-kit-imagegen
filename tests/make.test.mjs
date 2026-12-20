import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import make from '../scripts/make.mjs';
import { installedSkill } from '../lib/studio.mjs';

// A set of jobs queued with make's default wait blocked 50 s per job before any wait ran.
test('make with wait 0 queues without waiting', async () => {
  let n = 0, waited = 0;
  const imagegen = {
    make: (o) => ({ id: `img-test-${++n}`, studio: o.studio, kind: 'make', status: 'queued', request: o, queuedAt: new Date().toISOString() }),
    edit: () => { throw new Error('not an edit'); },
    wait: async (id) => { waited++; return { id, status: 'running' }; },
  };
  const ids = [];
  for (const k of ['a', 'b', 'c', 'd']) ids.push((await make({ imagegen }, { prompt: `sketch ${k}`, studio: 'set', wait: 0 })).id);
  assert.equal(waited, 0);
  assert.deepEqual(ids, ['img-test-1', 'img-test-2', 'img-test-3', 'img-test-4']);
});

test('a missing imagegen skill names the paths that were checked', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'imagegen-codex-'));
  const saved = process.env.CODEX_HOME;
  process.env.CODEX_HOME = home;
  try {
    assert.throws(installedSkill, (e) => e.message.includes(path.join(home, 'skills/imagegen/SKILL.md')) && e.message.includes(path.join(home, 'skills/.system/imagegen/SKILL.md')));
  } finally {
    if (saved === undefined) delete process.env.CODEX_HOME; else process.env.CODEX_HOME = saved;
    fs.rmSync(home, { recursive: true, force: true });
  }
});
