import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const home = read('index.html');
const shared = home.slice(home.indexOf('<section id="writing"'), home.indexOf('</main>'));
if (!shared.includes('id="about"')) throw new Error('Missing writing or experience');

mkdirSync('dist', { recursive: true });
for (const file of ['index.html', 'styles.css', 'site.js', 'atlantic.svg', 'leandro.jpg', 'themes.css', 'experiment.js']) {
  copyFileSync(file, 'dist/' + file);
}

function publish(route, html) {
  mkdirSync('dist/' + route, { recursive: true });
  writeFileSync('dist/' + route + '/index.html', html);
}

for (const theme of ['a', 'b']) {
  const template = read('portfolio.html');
  const content = template.replaceAll('{{theme}}', theme)
    .replace('{{opening}}', read('opening-' + theme + '.html'))
    .replace('{{experience}}', shared);
  publish(theme, content);
}
for (const route of ['compare', 'test']) publish(route, read(route + '.html'));
