import fs from 'node:fs';

// Reviewed exception: only the four paths to this precise grpc-js advisory.
// A new high/critical finding, changed version, failed audit, or expiry blocks CI.
const allowed = new Map([
  ['@grpc/grpc-js', ['GHSA-m9gg-hp2v-232j', 'GHSA-f596-whhp-79r4']],
  ['@firebase/firestore', ['@grpc/grpc-js']],
  ['@firebase/firestore-compat', ['@firebase/firestore']],
  ['firebase', ['@firebase/firestore', '@firebase/firestore-compat']],
]);
const expectedVersions = {
  'node_modules/@grpc/grpc-js': '1.9.16',
  'node_modules/@firebase/firestore': '4.17.2',
  'node_modules/@firebase/firestore-compat': '0.4.14',
  'node_modules/firebase': '12.19.0',
};
try {
  const [reportPath, status] = process.argv.slice(2);
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  if (!['0', '1'].includes(status) || report.error || !report.metadata?.vulnerabilities || !report.vulnerabilities)
    throw new Error('npm audit did not return a valid report');
  if (report.metadata.vulnerabilities.critical !== 0) throw new Error('Critical vulnerabilities are not excepted');
  const high = Object.entries(report.vulnerabilities).filter(([, v]) => v.severity === 'high' || v.severity === 'critical');
  if (high.length === 0 && status === '0') { console.log('No high vulnerabilities reported.'); process.exit(0); }
  if (Date.now() >= Date.parse('2026-12-08T00:00:00Z')) throw new Error('Temporary audit exception expired');
  if (status !== '1' || high.length !== allowed.size || report.metadata.vulnerabilities.high !== allowed.size)
    throw new Error('Unexpected audit result');
  const lock = JSON.parse(fs.readFileSync('client/package-lock.json', 'utf8'));
  for (const [path, version] of Object.entries(expectedVersions))
    if (lock.packages[path]?.version !== version) throw new Error(`Unexpected package version: ${path}`);
  for (const [name, finding] of high) {
    const expected = allowed.get(name);
    if (!expected || finding.severity !== 'high') throw new Error(`Unreviewed finding: ${name}`);
    const via = finding.via.map(item => typeof item === 'string' ? item : item.url?.split('/').pop()).sort();
    if (JSON.stringify(via) !== JSON.stringify([...expected].sort())) throw new Error(`Unreviewed advisory or dependency path: ${name}`);
  }
  console.log('Temporary exception applied to four reviewed Firebase/Firestore/grpc-js entries; expires 2026-12-08 UTC.');
} catch (error) { console.error(`Client audit gate failed: ${error.message}`); process.exit(1); }
