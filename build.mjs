import { mkdirSync, copyFileSync } from 'node:fs';

mkdirSync('dist/site', { recursive: true });
for (const file of ['index.html', 'styles.css', 'site.js', 'atlantic.svg', 'portrait.png']) {
  copyFileSync(file, 'dist/site/' + file);
}
