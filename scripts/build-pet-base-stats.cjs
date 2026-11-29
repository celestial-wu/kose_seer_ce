'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { parseSwf, encodeSwf } = require('./lib/swf-compile.cjs');

const [java, ffdec, input, output] = process.argv.slice(2);
assert.ok(output, 'Usage: node scripts/build-pet-base-stats.cjs <java> <ffdec.jar> <input NieoCore.swf> <output NieoCore.swf>');

const panel = 'com/robot/app/petbag/ui/PetDataPanel';
const original = parseSwf(fs.readFileSync(input));
const matches = original.tags.filter(tag => tag.name === panel);
assert.equal(matches.length, 1, 'Expected one PetDataPanel DoABC in the client core');
const index = original.tags.indexOf(matches[0]);

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'seer-pet-base-stats-'));
try {
  const imports = path.join(work, 'imports');
  const script = path.join(imports, 'scripts', panel + '.as');
  const compiledFile = path.join(work, 'compiled.swf');
  fs.mkdirSync(path.dirname(script), { recursive: true });
  fs.copyFileSync(path.join(__dirname, '../compat/client-patches/pet-base-stats/PetDataPanel.as'), script);

  execFileSync(java, [
    '-Djava.awt.headless=true', '-Xmx2g', '-jar', ffdec,
    '-onerror', 'abort', '-importScript', input, compiledFile, imports,
  ], { stdio: 'inherit', timeout: 120000 });

  const compiled = parseSwf(fs.readFileSync(compiledFile));
  assert.equal(compiled.tags.length, original.tags.length, 'SWF tag count changed during compilation');
  const replacement = compiled.tags[index];
  assert.equal(replacement.name, panel, 'SWF tag order changed during compilation');
  assert.ok(replacement.payload.includes(Buffer.from('种族值')), 'The species stats display was not compiled');

  const tags = original.tags.map((tag, i) => i === index ? replacement.raw : tag.raw);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, encodeSwf(original, tags));
} finally {
  fs.rmSync(work, { recursive: true, force: true });
}
