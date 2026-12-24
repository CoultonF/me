const fs = require('fs');
const path = require('path');

const cfgPath = path.join(__dirname, '..', 'dist', '_worker.js', 'wrangler.json');
const shimPath = path.join(__dirname, '..', 'dist', '_worker.js', 'index.js');

const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
// Remove fields that conflict with Pages deploy
delete cfg.assets;       // Reserved binding in Pages
delete cfg.rules;
delete cfg.main;         // Conflicts with pages_build_output_dir
delete cfg.no_bundle;    // Not used by Pages
// Remove absolute paths that won't work in CI
delete cfg.configPath;
delete cfg.userConfigPath;
// Remove auto-generated SESSION KV binding (no ID, we don't use astro:session)
if (cfg.kv_namespaces) {
  cfg.kv_namespaces = cfg.kv_namespaces.filter(ns => ns.id);
  if (cfg.kv_namespaces.length === 0) delete cfg.kv_namespaces;
}
// Keep pages_build_output_dir so wrangler recognizes this as a Pages config
// (and applies compatibility_flags like nodejs_compat)
cfg.pages_build_output_dir = '..';
fs.writeFileSync(cfgPath, JSON.stringify(cfg));

// Shim index.js → entry.mjs since Pages expects index.js
fs.writeFileSync(shimPath, 'export { default } from "./entry.mjs";\n');

// Move static assets from dist/client/ to dist/ root so Pages serves them
const distDir = path.join(__dirname, '..', 'dist');
const clientDir = path.join(distDir, 'client');
if (fs.existsSync(clientDir)) {
  fs.cpSync(clientDir, distDir, { recursive: true });
  fs.rmSync(clientDir, { recursive: true });
  console.log('Moved dist/client/* to dist/ root for Pages static serving');
}

// Only these paths run the Function; everything else is a static file or the static 404.
// Cloudflare doesn't document whether /private/* also matches /private, so list both.
// Images are served at /private/_image. Astro's default, /_image, is listed so it can never become a static path.
const include = ['/api/*', '/_image', '/private', '/private/*'];
const runsFunction = route =>
  include.some(rule => (rule.endsWith('/*') ? route.startsWith(rule.slice(0, -1)) : route === rule));

const routesPath = path.join(distDir, '_routes.json');
const errors = [];

// The adapter lists every server-rendered route it built. One outside `include` would be a 404 once deployed.
// (/_server-islands/* is always listed; this site has none. Without a static 404 page the adapter lists only /*.)
for (const route of JSON.parse(fs.readFileSync(routesPath, 'utf8')).include) {
  if (route !== '/_server-islands/*' && !runsFunction(route)) {
    errors.push(
      `${route} is server-rendered but not routed to the Function (missing prerender = true, or no static 404 page?)`,
    );
  }
}

const pagesDir = path.join(__dirname, '..', 'src', 'pages');
for (const file of fs.readdirSync(pagesDir, { recursive: true, withFileTypes: true })) {
  if (!file.isFile()) continue;
  const relative = path.relative(pagesDir, path.join(file.parentPath, file.name));
  const route = '/' + relative.replace(/\.[^./]+$/, '').replace(/\/index$/, '');
  if (/^\/(private|api)(\/|$)/.test(route) && !runsFunction(route)) {
    errors.push(`${route} is not routed to the Function`);
  }
}

// A static file here would be served without the login check. private/index.astro would become private.html.
for (const file of fs.readdirSync(distDir, { recursive: true })) {
  if (/^(private|api|_image)([./]|$)/i.test(file)) errors.push(`dist/${file} must not be a static file`);
}

if (errors.length > 0) {
  console.error(`Build rejected:\n  ${errors.join('\n  ')}`);
  process.exit(1);
}

fs.writeFileSync(routesPath, JSON.stringify({ version: 1, include, exclude: [] }, null, 2));

console.log('Patched dist/_worker.js for Pages deploy');
