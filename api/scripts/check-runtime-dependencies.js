import fs from 'node:fs';
import path from 'node:path';

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const current = path.join(dir, entry.name);
    const normalized = current.replaceAll('\\', '/');
    if (/\/@firebase\/firestore(?:-compat)?$/.test(normalized)) throw new Error('Firestore present in production runtime');
    if (/\/@grpc\/grpc-js$/.test(normalized)) {
      const version = JSON.parse(fs.readFileSync(path.join(current, 'package.json'), 'utf8')).version;
      const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
      if (!match || +match[1] < 1 || (+match[1] === 1 && (+match[2] < 13 || (+match[2] === 13 && +match[3] < 6))))
        throw new Error(`Unreviewed grpc-js version in production runtime: ${version}`);
      console.log(`Production grpc-js ${version} is outside the affected range.`);
    }
    walk(current);
  }
}
try { walk('/app/node_modules'); console.log('Production runtime dependency check passed.'); }
catch (error) { console.error(error.message); process.exit(1); }
