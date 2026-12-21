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
const driftOut=path.join(out,'drift');
fs.cpSync(path.join(root,'drift'),driftOut,{recursive:true});
const driftIndex=path.join(driftOut,'index.html');
let driftHtml=fs.readFileSync(driftIndex,'utf8');
driftHtml=driftHtml.replace('href="style.css"',`href="style.css?v=${version}"`)
  .replace('src="main.js"',`src="main.js?v=${version}"`);
fs.writeFileSync(driftIndex,driftHtml);
for(const name of ['main.js','renderer3d.js','track3d.js','car3d.js','vehicle.js','tracks.js','audio.js']){
  const file=path.join(driftOut,name);
  let source=fs.readFileSync(file,'utf8');
  source=source.replace(/(from\s+['"])(\.\/[^'"]+\.js)(['"])/g,`$1$2?v=${version}$3`);
  fs.writeFileSync(file,source);
}
console.log(`Built Pages site at ${out}`);
