// Windows/macOS/Linux build without bash. Run from the V24 project directory.
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const out=spawnSync(process.execPath,['scripts/generate.mjs'],{stdio:'inherit'});
if(out.status!==0)process.exit(out.status??1);
for(const dir of ['dist/server','dist/.openai'])fs.mkdirSync(dir,{recursive:true});
fs.copyFileSync('worker/index.js','dist/server/index.js');
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
console.log('Build complete: '+path.resolve('dist/server/index.js'));
