import fs from 'node:fs';
import path from 'node:path';

function walk(d, out = []) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) walk(p, out);
    else if (/\.(tsx|ts)$/.test(f.name)) out.push(p);
  }
  return out;
}

const refs = new Map();
for (const f of [...walk('components'), ...walk('app').filter((x) => !x.includes('api'))]) {
  const s = fs.readFileSync(f, 'utf8');
  for (const m of s.matchAll(/href=["'{`]?\s*["'`](\/[A-Za-z0-9_\-\/\[\]\\${}.]+)/g)) {
    let u = m[1].split('?')[0];
    if (u.includes('${') && !u.includes('}')) u = u.slice(0, u.indexOf('${'));
    if (!u || u.endsWith('/')) continue;
    if (u.startsWith('/_next')) continue;
    if (!refs.has(u)) refs.set(u, new Set());
    refs.get(u).add(f);
  }
  for (const m of s.matchAll(/(?:router\.push|redirect|window\.location\.href\s*=)\s*\(\s*[`'"](\/[A-Za-z0-9_\-\/\[\]\\${}.]+)/g)) {
    let u = m[1].split('?')[0];
    if (u.endsWith('/')) continue;
    if (!refs.has(u)) refs.set(u, new Set());
    refs.get(u).add(f);
  }
}

const routes = new Set();
for (const f of walk('app')) {
  if (!/page\.tsx$/.test(f)) continue;
  const seg = f.split(path.sep).slice(1, -1);
  if (seg[0] === 'api') continue;
  routes.add('/' + seg.join('/'));
}

const norm = (u) => u.replace(/\$\{[^}]*\}/g, '[x]').replace(/\[[^\]]+\]/g, '[x]');

const missing = [];
for (const [u, fs_] of [...refs].sort((a, b) => a[0].localeCompare(b[0]))) {
  const nu = norm(u);
  let ok = false;
  for (const r of routes) {
    if (norm(r) === nu) ok = true;
    if (u.endsWith('/') && r.startsWith(u + '[')) ok = true;
  }
  if (!ok) missing.push(u + '  <- ' + [...fs_].slice(0, 2).map((x) => path.basename(x)).join(', '));
}

console.log('ROUTES (' + routes.size + '):');
console.log([...routes].sort().join('\n'));
console.log('\nMISSING LINKS (' + missing.length + '):');
console.log(missing.join('\n'));
