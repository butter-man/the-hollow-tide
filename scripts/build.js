import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'dist');
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
const version=JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8')).version;
let html=fs.readFileSync(path.join(root,'index.html'),'utf8');
html=html.replace('href="src/style.css"',`href="src/style.css?v=${version}"`)
  .replace('src="src/main.js"',`src="src/main.js?v=${version}"`);
fs.writeFileSync(path.join(out,'index.html'),html);
for(const name of ['version.json','.nojekyll'])fs.copyFileSync(path.join(root,name),path.join(out,name));
fs.cpSync(path.join(root,'src'),path.join(out,'src'),{recursive:true});
fs.cpSync(path.join(root,'drift'),path.join(out,'drift'),{recursive:true});
console.log(`Built Pages site at ${out}`);
