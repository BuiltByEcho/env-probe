'use strict';

const assert = require('assert');
const { probe, toMarkdown, toCompact } = require('./index.js');

console.log('Running env-probe tests...\n');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.log(`  ✗ ${name}: ${err.message}`);
    failed++;
  }
}

// ── Test probe() returns expected structure ──────────────────────────

const result = probe({ path: __dirname });

test('probe returns an object', () => {
  assert.strictEqual(typeof result, 'object');
});

test('probe has timestamp', () => {
  assert.strictEqual(typeof result.timestamp, 'string');
  assert.ok(result.timestamp.includes('T'));
});

test('probe has system info', () => {
  assert.strictEqual(typeof result.system, 'object');
  assert.ok(result.system.platform);
  assert.ok(result.system.arch);
  assert.ok(result.system.cpuCores > 0);
  assert.ok(result.system.memoryGB > 0);
});

test('probe has runtimes', () => {
  assert.strictEqual(typeof result.runtimes, 'object');
  // We're running on Node, so node must be present
  assert.ok(result.runtimes.node);
  assert.ok(result.runtimes.node.version);
  assert.ok(result.runtimes.node.version.startsWith('2') || result.runtimes.node.version.startsWith('1'));
});

test('probe has package managers', () => {
  assert.strictEqual(typeof result.packageManagers, 'object');
});

test('probe has cloud CLIs', () => {
  assert.strictEqual(typeof result.cloudCLIs, 'object');
});

test('probe has containers', () => {
  assert.strictEqual(typeof result.containers, 'object');
  assert.strictEqual(typeof result.containers.inDocker, 'boolean');
  assert.strictEqual(typeof result.containers.inWSL, 'boolean');
  assert.strictEqual(typeof result.containers.inCI, 'boolean');
});

test('probe has git', () => {
  // Git should be available in dev environments
  if (result.git) {
    assert.ok(result.git.version);
  }
});

test('probe detects project with package.json', () => {
  assert.ok(result.project);
  assert.strictEqual(result.project.type, 'node');
  assert.ok(result.project.root);
});

// ── Test toMarkdown ──────────────────────────────────────────────────

test('toMarkdown produces markdown', () => {
  const md = toMarkdown(result);
  assert.ok(md.includes('# Environment Probe'));
  assert.ok(md.includes('## System'));
  assert.ok(md.includes('## Runtimes'));
  assert.ok(md.includes('node:'));
});

test('toMarkdown includes only detected runtimes', () => {
  const md = toMarkdown(result);
  assert.ok(md.includes('**node:**'));
  assert.ok(md.includes('**npm:**'));
});

// ── Test toCompact ───────────────────────────────────────────────────

test('toCompact produces a single-line summary', () => {
  const compact = toCompact(result);
  assert.ok(compact.includes('node:'));
  assert.ok(!compact.includes('\n'));
});

test('toCompact starts with platform/arch', () => {
  const compact = toCompact(result);
  assert.ok(compact.startsWith(result.system.platform));
});

// ── Summary ──────────────────────────────────────────────────────────

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
console.log('\nAll tests passed ✓');