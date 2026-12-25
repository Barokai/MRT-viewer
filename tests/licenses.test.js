// Every deployed library must be credited, and nothing else may be loaded.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const libraries = fs.readdirSync(path.join(root, 'lib')).filter(file => file.endsWith('.min.js'));

test('lib/LICENSES.md and lib/README.md list every library', () => {
  assert.ok(libraries.length > 0);
  for (const file of libraries) {
    assert.ok(read('lib/LICENSES.md').includes(`\`${file}\``), `${file} is missing in LICENSES.md`);
    assert.ok(read('lib/README.md').includes(`\`${file}\``), `${file} is missing in README.md`);
  }
});

test('all scripts in index.html exist', () => {
  for (const [, src] of read('index.html').matchAll(/<script[^>]* src="([^"]+)"/g)) {
    assert.ok(fs.existsSync(path.join(root, src)), `${src} does not exist`);
  }
});
