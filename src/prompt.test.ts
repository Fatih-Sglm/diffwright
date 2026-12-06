import assert from 'node:assert/strict';
import { MAX_DIFF_CHARS, buildPrompt, cleanOutput, extractWorkItem, formatWorkItem, PromptInput } from './prompt';

assert.equal(extractWorkItem('feature/21394-order-cancel', '(\\d{3,})'), '21394');
assert.equal(extractWorkItem('main', '(\\d{3,})'), undefined);
assert.equal(extractWorkItem(undefined, '(\\d{3,})'), undefined);
assert.equal(extractWorkItem('bug/AB-77', 'AB-\\d+'), 'AB-77');
assert.equal(extractWorkItem('x', '(['), undefined);

assert.equal(formatWorkItem('21394', 'AB#{id}'), 'AB#21394');

assert.equal(cleanOutput('```\nfeat: x\n```\n'), 'feat: x');
assert.equal(cleanOutput('```text\nfix: y\n```'), 'fix: y');
assert.equal(cleanOutput('  fix: y '), 'fix: y');
assert.equal(cleanOutput('abcdef', 3), 'abc');
assert.equal(cleanOutput('feat: add cancel endpoint', 14), 'feat: add');

const full: PromptInput = {
  format: 'FORMAT_X', workItemRef: '#21394', rules: { '*.cs': 'use scope api' }, extra: 'EXTRA_X',
  draft: 'DRAFT_X', maxLength: 72, files: ['a.cs', 'b.ts'], diff: 'DIFF_X',
};
const p = buildPrompt(full);
for (const s of ['FORMAT_X', '#21394', '*.cs', 'use scope api', 'EXTRA_X', 'DRAFT_X', '72', 'a.cs', 'b.ts', 'DIFF_X']) assert.ok(p.includes(s), s);
assert.ok(p.startsWith('Write a git commit message for the changes below. Output ONLY the commit message: no explanation, no code fences.'));

const min = buildPrompt({ format: 'F', rules: {}, extra: '', draft: '', files: ['a'], diff: 'd' });
for (const s of ['Work item', 'Rules', 'Additional instructions', 'Draft from the user', 'Max length', 'at most']) assert.ok(!min.includes(s), s);

const big = buildPrompt({ ...full, diff: 'a'.repeat(MAX_DIFF_CHARS + 10) });
assert.ok(big.includes('[diff truncated]'));
assert.ok(big.length < MAX_DIFF_CHARS + 1000);

console.log('ok');
