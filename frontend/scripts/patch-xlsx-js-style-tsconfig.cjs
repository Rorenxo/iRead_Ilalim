const fs = require('fs');
const path = require('path');

const targetPath = path.join(
  __dirname,
  '..',
  'node_modules',
  'xlsx-js-style',
  'types',
  'tsconfig.json'
);

try {
  if (!fs.existsSync(targetPath)) {
    process.exit(0);
  }

  const raw = fs.readFileSync(targetPath, 'utf8');
  const json = JSON.parse(raw);

  if (!json.compilerOptions) {
    json.compilerOptions = {};
  }

  // TypeScript 6+ deprecates baseUrl in this dependency tsconfig.
  // Removing both keys avoids the warning entirely.
  delete json.compilerOptions.baseUrl;
  delete json.compilerOptions.paths;

  if (json.compilerOptions.ignoreDeprecations !== '6.0') {
    json.compilerOptions.ignoreDeprecations = '6.0';
  }

  fs.writeFileSync(targetPath, `${JSON.stringify(json, null, 4)}\n`, 'utf8');
} catch (err) {
  console.warn('[patch-xlsx-js-style-tsconfig] Skipped:', err.message);
}
