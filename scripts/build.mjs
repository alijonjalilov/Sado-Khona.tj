// SADO-KHONA build: esbuild (TS/React bundle) + Tailwind CSS v4 (compile API).
// Usage: node scripts/build.mjs            -> production build into dist/
//        node scripts/build.mjs --watch    -> rebuild on change (use with scripts/serve.mjs)
import { build, context, transform } from 'esbuild';
import { compile } from 'tailwindcss';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import { existsSync, watch as fsWatch } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'src');
const out = path.join(root, 'dist');
const watchMode = process.argv.includes('--watch');

const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 10);

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])),
  );
  return files.flat();
}

async function copyDir(from, to) {
  await fs.mkdir(to, { recursive: true });
  for (const e of await fs.readdir(from, { withFileTypes: true })) {
    const a = path.join(from, e.name);
    const b = path.join(to, e.name);
    if (e.isDirectory()) await copyDir(a, b);
    else await fs.copyFile(a, b);
  }
}

/** Collect every token in the sources that could be a Tailwind class. */
async function scanCandidates() {
  const set = new Set();
  const files = (await walk(src)).filter((f) => /\.(tsx?|html)$/.test(f));
  files.push(path.join(root, 'index.html'));
  for (const f of files) {
    const text = await fs.readFile(f, 'utf8');
    for (const m of text.matchAll(/[^\s"'`<>{};\\]+/g)) set.add(m[0]);
  }
  return [...set];
}

async function buildCss() {
  const entry = path.join(src, 'styles', 'index.css');
  const input = await fs.readFile(entry, 'utf8');
  const compiler = await compile(input, {
    base: path.dirname(entry),
    async loadStylesheet(id, base) {
      let file;
      if (id === 'tailwindcss') file = path.join(root, 'node_modules/tailwindcss/index.css');
      else if (id.startsWith('tailwindcss/')) file = path.join(root, 'node_modules', id.endsWith('.css') ? id : `${id}.css`);
      else file = path.resolve(base, id);
      return { content: await fs.readFile(file, 'utf8'), base: path.dirname(file), path: file };
    },
  });
  const css = compiler.build(await scanCandidates());
  const min = await transform(css, { loader: 'css', minify: !watchMode, target: ['chrome100', 'safari15', 'firefox100'] });
  return min.code;
}

const esbuildOptions = {
  entryPoints: [path.join(src, 'main.tsx')],
  bundle: true,
  format: 'esm',
  target: ['es2020'],
  jsx: 'automatic',
  write: false,
  minify: !watchMode,
  sourcemap: watchMode ? 'inline' : false,
  legalComments: 'none',
  charset: 'utf8',
  define: {
    'process.env.NODE_ENV': JSON.stringify(watchMode ? 'development' : 'production'),
    'process.env.SITE_API_URL': JSON.stringify(process.env.SITE_API_URL || ''),
  },
  logLevel: 'warning',
};

const SITE_URL = (process.env.SITE_URL || 'https://GITHUB_USER.github.io/sado-khona-audio/').replace(/\/?$/, '/');

async function writeHtml(jsName, cssName) {
  let html = await fs.readFile(path.join(root, 'index.html'), 'utf8');
  html = html
    .replaceAll('%SITE_URL%', SITE_URL)
    .replace('<!--APP_CSS-->', `<link rel="stylesheet" href="./assets/${cssName}" />`)
    .replace('<!--APP_JS-->', `<script type="module" src="./assets/${jsName}"></script>`);
  await fs.writeFile(path.join(out, 'index.html'), html);
  // GitHub Pages serves 404.html for unknown paths; with hash routing we simply send users home.
  await fs.writeFile(
    path.join(out, '404.html'),
    '<!doctype html><meta charset="utf-8"><title>SADO-KHONA</title><script>location.replace("./#/")</script>',
  );
}

/** sitemap.xml + robots.txt with the real site URL (SITE_URL env, set by the GitHub Actions workflow). */
async function writeSeoFiles() {
  const site = (process.env.SITE_URL || 'https://GITHUB_USER.github.io/sado-khona-audio/').replace(/\/?$/, '/');
  const worksSrc = await fs.readFile(path.join(src, 'data', 'works.ts'), 'utf8');
  const ids = [...worksSrc.matchAll(/^\s{4}id: '([^']+)'/gm)].map((m) => m[1]);
  const pages = ['', 'catalog', 'audiobooks', 'podcasts', 'lectures', 'collections', 'discover', 'search', 'about', ...ids.map((id) => `work/${id}`)];
  const today = new Date().toISOString().slice(0, 10);
  const urls = pages
    .map((p) => {
      const loc = p ? `${site}#/${p}` : site;
      const alt = ['tg', 'ru', 'en']
        .map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${site}#/${p}?lang=${l}"/>`)
        .join('\n');
      return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n${alt}\n  </url>`;
    })
    .join('\n');
  await fs.writeFile(
    path.join(out, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`,
  );
  const robots = await fs.readFile(path.join(out, 'robots.txt'), 'utf8');
  await fs.writeFile(path.join(out, 'robots.txt'), robots.replace('https://GITHUB_USER.github.io/sado-khona-audio/', site));
}

async function emit(jsCode) {
  const css = await buildCss();
  await fs.mkdir(path.join(out, 'assets'), { recursive: true });
  const jsName = watchMode ? 'app.js' : `app-${hash(jsCode)}.js`;
  const cssName = watchMode ? 'app.css' : `app-${hash(css)}.css`;
  await fs.writeFile(path.join(out, 'assets', jsName), jsCode);
  await fs.writeFile(path.join(out, 'assets', cssName), css);
  await writeHtml(jsName, cssName);
  return { jsName, cssName, jsKb: (jsCode.length / 1024).toFixed(0), cssKb: (css.length / 1024).toFixed(0) };
}

async function main() {
  if (existsSync(out)) await fs.rm(out, { recursive: true, force: true });
  await fs.mkdir(out, { recursive: true });
  await copyDir(path.join(root, 'public'), out);
  await writeSeoFiles();

  if (!watchMode) {
    const res = await build(esbuildOptions);
    const info = await emit(res.outputFiles[0].text);
    console.log(`✓ build ok  js ${info.jsName} (${info.jsKb} KB)  css ${info.cssName} (${info.cssKb} KB)`);
    return;
  }

  const ctx = await context({
    ...esbuildOptions,
    plugins: [
      {
        name: 'emit',
        setup(b) {
          b.onEnd(async (r) => {
            if (r.errors.length) return;
            const info = await emit(r.outputFiles[0].text);
            console.log(`↻ rebuilt ${new Date().toLocaleTimeString()} js ${info.jsKb} KB css ${info.cssKb} KB`);
          });
        },
      },
    ],
  });
  await ctx.watch();
  // CSS-only changes (and index.html) also need a rebuild.
  let t;
  const kick = () => {
    clearTimeout(t);
    t = setTimeout(() => ctx.rebuild().catch(() => {}), 80);
  };
  fsWatch(src, { recursive: true }, kick);
  fsWatch(path.join(root, 'index.html'), kick);
  console.log('watching src/ …');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
