// Minified copies of the render-critical files (css/cms.min.css, css/style.min.css, js/site-components.min.js,
// js/script.min.js). Line 1 of each copy holds the md5 of its source: page.php uses a copy only while that still
// matches, so after an edit the normal file is served until this is run again.
//
// Run after editing css/cms.css, css/style.css, js/site-components.js or js/script.js:
//   in any folder where "npm i terser lightningcss" was done:   node <site folder>/tools/minify.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const need = createRequire(process.cwd() + '/');
const { minify } = need('terser');
const { transform } = need('lightningcss');
const root = fileURLToPath(new URL('../', import.meta.url));
const gz = b => gzipSync(b, { level: 6 }).length;
const md5 = b => createHash('md5').update(b).digest('hex');

for (const f of ['css/cms.css', 'css/style.css', 'js/site-components.js', 'js/script.js']) {
  const src = readFileSync(root + f);
  const code = f.endsWith('.css')
    ? transform({ filename: f, code: src, minify: true }).code.toString()
    : (await minify(src.toString(), { compress: true, mangle: true, format: { comments: false } })).code;
  const out = '/*src-md5:' + md5(src) + '*/\n' + code;
  writeFileSync(root + f.replace(/\.(css|js)$/, '.min.$1'), out);
  console.log(f, 'gzip', gz(src), '->', gz(Buffer.from(out)));
}
