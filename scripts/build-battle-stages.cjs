'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {compileClasses, parseSwf, sha, worktreeRoot} = require('./lib/swf-compile.cjs');

const args = process.argv.slice(2);
assert.equal(args.length, 5, 'Usage: node scripts/build-battle-stages.cjs <java> <ffdec.jar> <NieoCore.swf> <PetFightDLL.swf> <output directory>');
const [java, ffdec, coreFile, battleFile, output] = args.map(arg => path.resolve(arg));
const coreOutput = path.join(output, 'NieoCore.swf');
const battleOutput = path.join(output, 'PetFightDLL.swf');
assert.notEqual(coreFile, coreOutput);
assert.notEqual(battleFile, battleOutput);

function compile(movie, core, className, originalHash) {
  const tag = parseSwf(movie).tags.find(tag => tag.name === className);
  assert.ok(tag, 'Missing ' + className);
  assert.equal(sha(tag.payload), originalHash, 'Reconcile changes to ' + className + ' before patching');
  const source = path.join(worktreeRoot, 'compat/client-patches/battle-stages', path.basename(className) + '.as');
  const {bytes, changed} = compileClasses(movie, core, {[className]: fs.readFileSync(source, 'utf8')}, [className], {java, ffdec});
  assert.deepEqual(changed, [className]);
  return bytes;
}

const attackPrefix = 'com/robot/core/info/fightInfo/attack/';
const battlePrefix = 'com/robot/petFightModule/';
let core = fs.readFileSync(coreFile);
let battle = fs.readFileSync(battleFile);
core = compile(core, core, attackPrefix + 'AttackValue', 'e2e86130048d94bc476162d4b79f26acdceefdc7bb1a70e0d83e810041439c6b');
core = compile(core, core, attackPrefix + 'UseSkillInfo', 'b3b2361ede23df8cdbc84b85fc4c7612648cb9254a96fa82fe3a9f57fd9d7922');
battle = compile(battle, core, battlePrefix + 'view/BaseFighterPropView', '1ba06affd155d9d37eae2eb91d981467118d93ff97681cb261745c39cd63b15b');
battle = compile(battle, core, battlePrefix + 'PetFightMsgManager', '36a923e8c3fd36b0036abc8f4f08b21a642fd4eff65d893d0f6f4fb2e0fa76aa');

fs.mkdirSync(output, {recursive: true});
fs.writeFileSync(coreOutput, core);
fs.writeFileSync(battleOutput, battle);
console.log(JSON.stringify({core: sha(core), battle: sha(battle)}, null, 2));
