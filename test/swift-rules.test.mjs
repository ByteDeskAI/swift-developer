import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { hasSwift, installRules, isEnrolled, main, parseArguments } from '../scripts/swift-rules.mts';

const root = path.resolve(import.meta.dirname, '..');
const packDir = path.join(root, 'rulepack');
const packFiles = fs.readdirSync(packDir).filter(name => name.endsWith('.md')).sort();

function project({ enrolled = true, swift = true, config } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'swift-developer-'));
  if (enrolled) {
    fs.mkdirSync(path.join(dir, '.rules'));
    fs.writeFileSync(path.join(dir, '.rules', 'config.json'),
      config ?? JSON.stringify({ version: 3, initialized: true }));
  }
  if (swift) {
    fs.mkdirSync(path.join(dir, 'mac', 'Sources'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'mac', 'Sources', 'App.swift'), 'struct App {}\n');
  }
  return dir;
}

function run(target, apply, version = '1.0.0') {
  return installRules({ target, apply, packDir, packVersion: version });
}

test('check mode plans every rule and writes nothing', () => {
  const dir = project();
  const plan = run(dir, false);
  assert.equal(plan.ok, true);
  assert.equal(plan.applied, false);
  assert.deepEqual(plan.steps.map(step => step.action), packFiles.map(() => 'create'));
  assert.match(plan.nextStep, /--apply/);
  assert.equal(fs.existsSync(path.join(dir, '.rules', 'swift')), false);
});

test('apply writes the pack and a second run changes nothing', () => {
  const dir = project();
  const first = run(dir, true);
  assert.match(first.nextStep, /Sync Rulebook/);
  for (const name of packFiles) {
    assert.equal(fs.readFileSync(path.join(dir, '.rules', 'swift', name), 'utf8'),
      fs.readFileSync(path.join(packDir, name), 'utf8'));
  }
  const record = JSON.parse(fs.readFileSync(path.join(dir, '.rules', 'swift', '.swift-developer.json'), 'utf8'));
  assert.equal(record.packVersion, '1.0.0');
  assert.deepEqual(Object.keys(record.files).sort(), packFiles);
  const second = run(dir, true);
  assert.deepEqual(second.steps.map(step => step.action), packFiles.map(() => 'unchanged'));
  assert.equal(second.nextStep, 'Nothing to sync.');
});

test('a local edit is kept and an untouched older copy is updated', () => {
  const dir = project();
  run(dir, true);
  const folder = path.join(dir, '.rules', 'swift');
  const recordFile = path.join(folder, '.swift-developer.json');
  // Simulate an older pack: core.md was installed with other text, recorded, and never edited.
  const old = 'older pack text\n';
  fs.writeFileSync(path.join(folder, 'core.md'), old);
  const record = JSON.parse(fs.readFileSync(recordFile, 'utf8'));
  record.files['core.md'] = createHash('sha256').update(old).digest('hex');
  fs.writeFileSync(recordFile, JSON.stringify(record));
  fs.writeFileSync(path.join(folder, 'testing.md'), 'my own rule\n');
  const plan = run(dir, true);
  const actions = Object.fromEntries(plan.steps.map(step => [path.basename(step.file), step.action]));
  assert.equal(actions['core.md'], 'update');
  assert.equal(actions['testing.md'], 'kept-local');
  assert.equal(fs.readFileSync(path.join(folder, 'testing.md'), 'utf8'), 'my own rule\n');
  assert.equal(fs.readFileSync(path.join(folder, 'core.md'), 'utf8'),
    fs.readFileSync(path.join(packDir, 'core.md'), 'utf8'));
});

test('a file that exists without a record is kept', () => {
  const dir = project();
  fs.mkdirSync(path.join(dir, '.rules', 'swift'));
  fs.writeFileSync(path.join(dir, '.rules', 'swift', 'core.md'), 'hand written\n');
  fs.writeFileSync(path.join(dir, '.rules', 'swift', '.swift-developer.json'), '{"files":{"x":1},"packVersion":2}');
  const plan = run(dir, true);
  assert.equal(plan.steps.find(step => step.file.endsWith('core.md')).action, 'kept-local');
});

test('refuses a project that has not enabled Rulebook', () => {
  for (const dir of [
    project({ enrolled: false }),
    project({ config: JSON.stringify({ initialized: false }) }),
    project({ config: JSON.stringify({ initialized: true, enabled: false }) }),
    project({ config: 'not json' }),
    project({ config: '[]' }),
  ]) {
    const outcome = run(dir, true);
    assert.equal(outcome.ok, false);
    assert.equal(outcome.reason, 'not-enrolled');
    assert.equal(fs.existsSync(path.join(dir, '.rules', 'swift')), false);
  }
  const ignored = project();
  fs.writeFileSync(path.join(ignored, '.rulebookignore'), '');
  assert.equal(isEnrolled(ignored), false);
});

test('refuses a project with no Swift and an unsafe target', () => {
  const plain = project({ swift: false });
  assert.equal(run(plain, true).reason, 'no-swift');
  assert.equal(run(path.join(plain, 'missing'), true).reason, 'unsafe-path');
  const linked = project();
  fs.mkdirSync(path.join(linked, 'elsewhere'));
  fs.symlinkSync(path.join(linked, 'elsewhere'), path.join(linked, '.rules', 'swift'));
  assert.equal(run(linked, true).reason, 'unsafe-path');
  assert.deepEqual(fs.readdirSync(path.join(linked, 'elsewhere')), []);
});

test('finds Swift by file or Xcode project and skips build folders', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'swift-developer-'));
  fs.mkdirSync(path.join(dir, '.build'));
  fs.writeFileSync(path.join(dir, '.build', 'Generated.swift'), '');
  assert.equal(hasSwift(dir), false);
  fs.mkdirSync(path.join(dir, 'App.xcodeproj'));
  assert.equal(hasSwift(dir), true);
  const deep = fs.mkdtempSync(path.join(os.tmpdir(), 'swift-developer-'));
  fs.mkdirSync(path.join(deep, 'a', 'b'), { recursive: true });
  fs.writeFileSync(path.join(deep, 'a', 'b', 'X.swift'), '');
  assert.equal(hasSwift(deep, 1), false);
  assert.equal(hasSwift(deep, 2), true);
});

test('parses options and rejects bad ones', () => {
  assert.deepEqual(parseArguments([], '/x'), { target: '/x', apply: false });
  assert.deepEqual(parseArguments(['--apply', '--target', '/y'], '/x'), { target: '/y', apply: true });
  assert.deepEqual(parseArguments(['--apply', '--check'], '/x'), { target: '/x', apply: false });
  assert.throws(() => parseArguments(['--target'], '/x'), /needs a folder/);
  assert.throws(() => parseArguments(['--nope'], '/x'), /Unknown option/);
});

test('main reads the pack version and the command line reports each outcome', () => {
  const dir = project();
  const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
  assert.equal(main(['--target', dir], '/', root).packVersion, version);
  const bare = fs.mkdtempSync(path.join(os.tmpdir(), 'swift-developer-'));
  fs.mkdirSync(path.join(bare, 'rulepack'));
  assert.equal(main(['--target', dir], '/', bare).packVersion, '0.0.0');
  const script = path.join(root, 'scripts', 'swift-rules.mts');
  const out = JSON.parse(execFileSync(process.execPath, [script, '--target', dir, '--apply'], { encoding: 'utf8' }));
  assert.equal(out.applied, true);
  assert.equal(spawnSync(process.execPath, [script, '--target', project({ swift: false })]).status, 2);
  const bad = spawnSync(process.execPath, [script, '--nope'], { encoding: 'utf8' });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /Unknown option/);
});

test('every rule in the pack has valid Rulebook frontmatter', () => {
  const modes = new Set(['always', 'glob', 'on-demand', 'manual']);
  const ids = new Set();
  for (const name of packFiles) {
    const text = fs.readFileSync(path.join(packDir, name), 'utf8');
    const front = text.match(/^---\n([\s\S]*?)\n---\n/);
    assert.ok(front, name);
    const mode = front[1].match(/^mode: (.+)$/m)?.[1];
    assert.ok(modes.has(mode), name);
    assert.notEqual(mode, 'always', `${name} must not add always-on context`);
    assert.match(front[1], /^description: ".+"$/m);
    assert.equal(/^paths:\n( {2}- ".+"\n?)+/m.test(front[1]), mode === 'glob', name);
    const id = front[1].match(/^id: ([a-z0-9][a-z0-9._-]*)$/m)?.[1];
    assert.ok(id && !ids.has(id), name);
    ids.add(id);
  }
});
