/**
 * Detecta código muerto en `src/` sin dependencias externas.
 *
 *  - Archivos de producción que ningún otro archivo de producción importa
 *    (los usados solo por tests también cuentan como muertos). Hacen fallar el script.
 *  - Exports que no se usan en ningún otro archivo (ni de producción ni de test).
 *    Solo se listan con `--exports` (incluye tipos de props, que suelen ser legítimos).
 *
 * Uso: `npm run check:dead`
 */
const fs = require('fs');
const path = require('path');

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const all = walk('src')
  .filter((f) => /\.(ts|tsx)$/.test(f))
  .map((f) => f.split(path.sep).join('/'));
const isTest = (f) => /\.test\.|\/test\//.test(f);
const prod = all.filter((f) => !isTest(f));
const source = Object.fromEntries(all.map((f) => [f, fs.readFileSync(f, 'utf8')]));
const ENTRY_POINTS = new Set(['main', 'vite-env.d']);

const deadFiles = [];
for (const file of prod) {
  const base = path.basename(file).replace(/\.(tsx?)$/, '');
  if (ENTRY_POINTS.has(base)) continue;
  const escaped = base.split('.').join('[.]');
  const importRe = new RegExp(
    "from ['\"][^'\"]*/" + escaped + "['\"]|import[(]['\"][^'\"]*/" + escaped + "['\"]",
  );
  const used = prod.some((other) => other !== file && importRe.test(source[other]));
  if (!used) deadFiles.push(file);
}

const unusedExports = [];
for (const file of prod) {
  const names = [
    ...source[file].matchAll(/export\s+(?:async\s+)?(?:const|function|class|type|interface|enum)\s+(\w+)/g),
  ].map((m) => m[1]);
  for (const name of names) {
    const re = new RegExp('\\b' + name + '\\b');
    if (!all.some((other) => other !== file && re.test(source[other]))) {
      unusedExports.push(`${file}: ${name}`);
    }
  }
}

if (process.argv.includes('--exports') && unusedExports.length > 0) {
  console.warn(`Exports sin uso (${unusedExports.length}):`);
  unusedExports.forEach((line) => console.warn('  ' + line));
}
if (deadFiles.length > 0) {
  console.error(`Archivos que nadie importa (${deadFiles.length}):`);
  deadFiles.forEach((f) => console.error('  ' + f));
  process.exit(1);
}
console.log('Sin archivos muertos.');
