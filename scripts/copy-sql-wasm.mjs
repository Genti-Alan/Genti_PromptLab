// Copia el binario WASM de sql.js a public/assets para que jeep-sqlite funcione en web.
// IMPORTANTE: jeep-sqlite 2.8 trae embebido el JS "glue" de sql.js 1.11/1.12; el .wasm
// tiene que ser de esa misma versión (el de sql.js 1.13+ falla con "LinkError").
// Por eso se usa el alias fijo `sql.js-wasm-for-jeep` (= sql.js@1.12.0) en devDependencies.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const candidates = [join(root, 'node_modules', 'sql.js-wasm-for-jeep', 'dist', 'sql-wasm.wasm')];
const src = candidates.find((p) => existsSync(p));
if (!src) {
  console.error('No se encontró sql-wasm.wasm. ¿Corriste npm install?');
  process.exit(1);
}
const destDir = join(root, 'public', 'assets');
mkdirSync(destDir, { recursive: true });
copyFileSync(src, join(destDir, 'sql-wasm.wasm'));
console.log('sql-wasm.wasm copiado a public/assets');
