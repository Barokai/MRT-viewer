// The offline copy must hold the whole app, and nothing but the app.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const list = dir => fs.readdirSync(path.join(root, dir)).map(file => `${dir}/${file}`);

const worker = read('sw.js');
const saved = [...worker.match(/const FILES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(match => match[1]);

test('sw.js saves exactly the files of the app', () => {
  const app = ['./', 'manifest.webmanifest', ...list('css'), ...list('icons'), ...list('js'),
    ...list('lib').filter(file => file.endsWith('.js'))];
  assert.deepEqual([...saved].sort(), app.sort());
});

test('sw.js never saves anything while the app is used', () => {
  assert.equal(worker.match(/\.(put|add|addAll)\(/g).join(), '.addAll(');
  assert.ok(worker.indexOf('.addAll(') < worker.indexOf("addEventListener('activate'"), 'only while installing');
});

test('page and manifest refer to existing icons', () => {
  const { icons } = JSON.parse(read('manifest.webmanifest'));
  const links = [...read('index.html').matchAll(/<link [^>]*href="([^"]+)"/g)].map(match => match[1]);
  assert.ok(links.includes('icons/favicon.svg') && links.includes('manifest.webmanifest'));
  for (const file of [...links, ...icons.map(icon => icon.src)]) {
    assert.ok(fs.existsSync(path.join(root, file)), `${file} does not exist`);
  }
});

test('the workflow publishes everything that is needed', () => {
  const copied = read('.github/workflows/pages.yml').match(/cp -r (.*) _site/)[1].split(' ');
  for (const file of ['index.html', 'sw.js', ...saved.slice(1)]) {
    assert.ok(copied.includes(file.split('/')[0]), `${file} is not published`);
  }
});
