// npm dependencies must be installed. --write only regenerates the public schema.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { z } from 'zod';
import Ajv2020 from 'ajv/dist/2020.js';
import { manifestSchema } from '../src/lib/skins/manifestSchema.ts';
const path = new URL('../public/schemas/skin-manifest.schema.json',import.meta.url);
const contract=z.toJSONSchema(manifestSchema,{target:'draft-2020-12'});
contract.title='Shell skin manifest';contract.description='A bounded, data-only sample skin descriptor. No URLs, source code, or executable assets.';
const serialized=JSON.stringify(contract,null,2)+'\n';
if(process.argv.includes('--write'))await writeFile(path,serialized);
assert.equal(await readFile(path,'utf8'),serialized,'Public contract drifted. Regenerate intentionally with --write.');
const validate=new Ajv2020().compile(contract);
const records=JSON.parse(await readFile(new URL('../src/lib/skins/catalog.json',import.meta.url),'utf8'));
let checks=0;
const test=(v,expected)=>{assert.equal(manifestSchema.safeParse(v).success,expected);assert.equal(Boolean(validate(v)),expected,JSON.stringify(validate.errors));checks++};
for(const r of records){
 const raw=await readFile(new URL('../public/sample-packs/'+r.slug+'.json',import.meta.url),'utf8');
 const obj=JSON.parse(raw);assert.deepEqual(obj,r.manifest); test(obj,true);
}
const valid=records[0].manifest;
for(const [field,v] of Object.entries({title:'<script>',description:'Visit website.com',slug:'../bad',version:'01.3.1',target:'unknown',accent:'red',tags:Array(7).fill('one'),compatibility:{platform:'windows-11',shellApi:1,external:true},schemaVersion:2,script:'anything'})){test({...valid,[field]:v},false);}
test({...valid,version:'2.0.0-beta.2+build.30'},true);
console.log('Catalog bytes and Zod/JSON Schema parity: '+checks+' cases passed ('+fileURLToPath(path).split('/').pop()+').');
