import fs from 'node:fs';
import {execFileSync} from 'node:child_process';

const kind=process.argv[2]||'patch';
if(!['patch','minor','major'].includes(kind))throw new Error('Release type must be patch, minor, or major');
const info=JSON.parse(fs.readFileSync('version.json','utf8'));
const tags=execFileSync('git',['tag','--list','v*','--sort=-version:refname'],{encoding:'utf8'}).trim().split(/\r?\n/).filter(Boolean);
const hasPreviousRelease=tags.length>0;
if(hasPreviousRelease){let [major,minor,patch]=info.version.split('.').map(Number);if(kind==='major'){major++;minor=0;patch=0}else if(kind==='minor'){minor++;patch=0}else patch++;info.version=`${major}.${minor}.${patch}`;info.build++}
info.releaseDate=new Date().toISOString().slice(0,10);
fs.writeFileSync('version.json',`${JSON.stringify(info,null,2)}\n`);
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));pkg.version=info.version;fs.writeFileSync('package.json',`${JSON.stringify(pkg,null,2)}\n`);
const lockPath='package-lock.json';if(fs.existsSync(lockPath)){const lock=JSON.parse(fs.readFileSync(lockPath,'utf8'));lock.version=info.version;if(lock.packages?.[''])lock.packages[''].version=info.version;fs.writeFileSync(lockPath,`${JSON.stringify(lock,null,2)}\n`)}

const log=fs.readFileSync('CHANGELOG.md','utf8');
let section;
if(hasPreviousRelease){
  const subjects=execFileSync('git',['log',`${tags[0]}..HEAD`,'--format=%s'],{encoding:'utf8'}).trim().split(/\r?\n/).filter(Boolean);
  const bullets=subjects.map(subject=>`- ${subject}`).join('\n')||'- Release metadata and publishing workflow updated.';
  section=`## ${info.version} — ${info.releaseDate}\n\n${bullets}\n\n`;
  fs.writeFileSync('CHANGELOG.md',log.replace('# Changelog\n\n','# Changelog\n\n'+section));
}else{
  section=log.match(/^## [^\r\n]+(?:\r?\n)(?:(?!## ).*(?:\r?\n|$))*/m)?.[0]||`## ${info.version} — ${info.releaseDate}\n`;
}
fs.writeFileSync('RELEASE_NOTES.md',section.trim()+'\n');
console.log(`Prepared ${info.name} v${info.version} (build ${info.build})`);
