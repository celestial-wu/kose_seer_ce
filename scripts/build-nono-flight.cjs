'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { encodeSwf, parseSwf, sha, worktreeRoot } = require('./lib/swf-compile.cjs');

const args = process.argv.slice(2);
assert.equal(args.length, 4, 'Usage: node scripts/build-nono-flight.cjs <java> <ffdec.jar> <input SWF> <output SWF>');
const [java, ffdec, input, output] = args.map(arg => path.resolve(arg));
assert.notEqual(input, output, 'Choose a separate output path');

const tagName = 'com/robot/core/cmd/nono/FollowCmdListener';
const original = parseSwf(fs.readFileSync(input));
const targets = original.tags.filter(tag => tag.name === tagName);
assert.equal(targets.length, 1, `Expected one ${tagName} tag`);
assert.equal(sha(targets[0].payload), '284fe4cbda0af75412bff059fe3620a5ef74086927dd44404de0cb5fe0c357ef',
  'Reconcile changes to FollowCmdListener before patching');
const index = original.tags.indexOf(targets[0]);
const source = path.join(worktreeRoot, 'compat/client-patches/nono-flight/FollowCmdListener.as');
const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'seer-nono-flight-'));

try {
  const compiledFile = path.join(workspace, 'compiled.swf');
  execFileSync(java, [
    '-Djava.awt.headless=true', '-Xmx2g', '-jar', ffdec, '-onerror', 'abort',
    '-replace', input, compiledFile, tagName.replaceAll('/', '.'), source,
  ], { stdio: 'inherit', timeout: 120000 });

  const compiled = parseSwf(fs.readFileSync(compiledFile));
  assert.equal(compiled.tags.length, original.tags.length);
  assert.equal(compiled.tags[index].name, tagName);
  assert.ok(!compiled.tags[index].raw.equals(targets[0].raw), 'FollowCmdListener did not change');
  const bytes = encodeSwf(original, original.tags.map((tag, i) => i === index ? compiled.tags[i].raw : tag.raw));
  fs.writeFileSync(output, bytes);
  console.log(JSON.stringify({ changed: tagName, before: sha(original.raw), after: sha(bytes) }, null, 2));
} finally {
  fs.rmSync(workspace, { recursive: true, force: true });
}
