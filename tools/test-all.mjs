import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
for(const file of fs.readdirSync('scripts').filter(f=>/^test-.*\.mjs$/.test(f)).sort()){
  console.log('\n=== '+file+' ===');
  const result=spawnSync(process.execPath,['scripts/'+file],{stdio:'inherit'});
  if(result.status!==0)process.exit(result.status??1);
}
console.log('All tests passed.');
