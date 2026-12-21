import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=path.join(root,'node_modules','three');
const target=path.join(root,'drift','vendor');
fs.mkdirSync(target,{recursive:true});
fs.copyFileSync(path.join(source,'build','three.module.js'),path.join(target,'three.module.js'));
fs.copyFileSync(path.join(source,'build','three.core.js'),path.join(target,'three.core.js'));
fs.copyFileSync(path.join(source,'LICENSE'),path.join(target,'THREE-LICENSE.txt'));
console.log('Prepared local Three.js module for Drift');
