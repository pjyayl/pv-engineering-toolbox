import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outHtmlPath = path.resolve(rootDir, '../../完整应用-双击打开.html');
const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');

const result = await esbuild.build({
  entryPoints: [path.join(rootDir, 'src/main.tsx')],
  bundle: true,
  minify: true,
  write: false,
  outdir: path.join(rootDir, 'dist-singlefile'),
  format: 'iife',
  target: ['es2020'],
  jsx: 'automatic',
  define: {
    'process.env.NODE_ENV': '"production"',
  },
});

const jsFile = result.outputFiles.find((f) => f.path.endsWith('.js'));
const cssFile = result.outputFiles.find((f) => f.path.endsWith('.css'));

if (!jsFile) {
  throw new Error('Missing JS bundle from esbuild');
}

const cssContent = cssFile ? cssFile.text : '';
// Escape </script> inside bundled JS just in case a string literal contains it
const safeJs = jsFile.text.replace(/<\/script>/gi, '<\\/script>');

let html = indexHtml.replace(
  /<script\s+type="module"\s+src="\/src\/main\.tsx"><\/script>/i,
  '',
);

html = html.replace(
  '</head>',
  () => `  <style>${cssContent}</style>\n  </head>`,
);

// 用函数式替换：字符串式 replace 会把包内的 $& / $' / $\` 当成替换模式，
// 导致产物被注入 "</body>" 之类的垃圾并直接语法错误（本次就是整页白屏的根因）
html = html.replace(
  '</body>',
  () => `  <script>${safeJs}</script>\n  </body>`,
);

fs.writeFileSync(outHtmlPath, html, 'utf8');
const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Exported single-file HTML (${kb} KB) -> ${outHtmlPath}`);
