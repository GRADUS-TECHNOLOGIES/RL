import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

function run(report, status='1') {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rl-audit-test-'));
  try {
    const file=path.join(dir,'audit.json'); fs.writeFileSync(file, JSON.stringify(report));
    return spawnSync(process.execPath,['api/scripts/check-client-audit.js',file,status],{encoding:'utf8',timeout:5000}).status;
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
}
const report=()=>({metadata:{vulnerabilities:{high:4,critical:0}},vulnerabilities:{
  '@grpc/grpc-js':{severity:'high',via:[{url:'https://github.com/advisories/GHSA-m9gg-hp2v-232j'},{url:'https://github.com/advisories/GHSA-f596-whhp-79r4'}]},
  '@firebase/firestore':{severity:'high',via:['@grpc/grpc-js']},
  '@firebase/firestore-compat':{severity:'high',via:['@firebase/firestore']},
  firebase:{severity:'high',via:['@firebase/firestore','@firebase/firestore-compat']},
}});
test('la excepción admite exclusivamente los avisos y paquetes documentados',()=>{
  assert.equal(run(report()),0);
  const extra=report();extra.vulnerabilities['other']={severity:'high',via:[]};extra.metadata.vulnerabilities.high=5;assert.notEqual(run(extra),0);
  const changed=report();changed.vulnerabilities['@grpc/grpc-js'].via.push({url:'https://github.com/advisories/GHSA-new'});assert.notEqual(run(changed),0);
  const critical=report();critical.metadata.vulnerabilities.critical=1;assert.notEqual(run(critical),0);
  assert.notEqual(run(report(),'2'),0);
});
