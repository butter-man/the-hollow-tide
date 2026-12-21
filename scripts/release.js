import fs from 'node:fs';
import {execFileSync} from 'node:child_process';

const kind=process.argv[2]||'patch';
if(!['patch','minor','major'].includes(kind))throw new Error('Release type must be patch, minor, or major');
const file='version.json';
const info=JSON.parse(fs.readFileSync(file,'utf8'));
let tags='';try{tags=execFileSync('git',['tag','--list','v*'],{encoding:'utf8'}).trim()}catch{}
if(tags){let [major,minor,patch]=info.version.split('.').map(Number);if(kind==='major'){major++;minor=0;patch=0}else if(kind==='minor'){minor++;patch=0}else patch++;info.version=`${major}.${minor}.${patch}`;info.build++}
info.releaseDate=new Date().toISOString().slice(0,10);
fs.writeFileSync(file,`${JSON.stringify(info,null,2)}\n`);
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));pkg.version=info.version;fs.writeFileSync('package.json',`${JSON.stringify(pkg,null,2)}\n`);
const section=`## ${info.version} — ${info.releaseDate}\n\n- Automated release from the main branch. See the commit history for changes in this build.\n\n`;
const log=fs.readFileSync('CHANGELOG.md','utf8');fs.writeFileSync('CHANGELOG.md',log.replace('# Changelog\n\n','# Changelog\n\n'+section));
console.log(`Prepared ${info.name} v${info.version} (build ${info.build})`);
