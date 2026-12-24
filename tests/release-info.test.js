const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { parseChangelog, generate, TARGET } = require('../scripts/release-info.js');

const root = path.join(__dirname, '..');
const { version } = require('../package.json');
const releases = parseChangelog(fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8'));

test('reads versions, dates and changes, ignoring comments', () => {
  assert.deepStrictEqual(parseChangelog('# Changelog\n<!-- - x -->\n## 1.1.0 – 2026-12-10\n\n- **Sun:** new\n- old'), [
    { version: '1.1.0', date: '2026-12-10', changes: [{ topic: 'Sun:', text: 'new' }, { topic: '', text: 'old' }] },
  ]);
  assert.throws(() => parseChangelog('- change before any heading'), /unexpected line/);
});

test('CHANGELOG.md starts with the version in package.json', () => {
  assert.strictEqual(releases[0].version, version);
});

test('CHANGELOG.md is sorted newest first and has no empty release', () => {
  const dates = releases.map(r => r.date);
  assert.deepStrictEqual(dates, [...dates].sort().reverse());
  assert.ok(releases.every(r => r.changes.length > 0));
});

test('js/release-info.js is up to date (npm run release-info)', () => {
  assert.strictEqual(fs.readFileSync(TARGET, 'utf8').replace(/\r\n/g, '\n'), generate());
});
