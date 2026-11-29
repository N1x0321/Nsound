// Copia la interfaz ya empaquetada (app/dist) a macos/ui para meterla dentro de la app.
import { cpSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(here, '..', 'app', 'dist');
const ui = join(here, 'ui');
if (!existsSync(join(dist, 'index.html'))) throw new Error('Falta app/dist/index.html: ejecuta antes "node app/build.mjs".');
rmSync(ui, { recursive: true, force: true });
mkdirSync(ui, { recursive: true });
for (const f of ['index.html', 'eq.js', 'sw.js']) cpSync(join(dist, f), join(ui, f));
console.log('Interfaz copiada a macos/ui');
