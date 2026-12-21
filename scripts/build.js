import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'dist');
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
for(const name of ['index.html','version.json','.nojekyll'])fs.copyFileSync(path.join(root,name),path.join(out,name));
fs.cpSync(path.join(root,'src'),path.join(out,'src'),{recursive:true});
console.log(`Built Pages site at ${out}`);
