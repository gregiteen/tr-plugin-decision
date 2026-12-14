// Private offline strategy diagnostic. No provider, scheduler, live state or dispatch.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../../../../ssss/docs/projects/in-progress/VI_FORMAL_REASONING/fixtures');
const H=b=>createHash('sha256').update(b).digest('hex'), enc=o=>Buffer.from(JSON.stringify(o));
const manifest=fs.readFileSync(path.join(here,'strategy-replay-manifest-v1.json')),m=JSON.parse(manifest);
const read=f=>{const b=fs.readFileSync(path.join(root,f));assert.equal(H(b),m.pins[f],f);return b;};
for(const f of Object.keys(m.pins))read(f);
const srcHash=H(fs.readFileSync(fileURLToPath(import.meta.url)));
const methods=m.strategies,feature=b=>JSON.parse(b).clauses.filter(c=>c.length===1).length>=2?'unit-rich':'other';
const load=v=>{const c=JSON.parse(read('paired-evaluation-v'+v+'/corpus.json')),r=JSON.parse(read('paired-evaluation-v'+v+'/results.json')).rows;assert.equal(c.length,120);assert.equal(r.length,120);const byId=new Map(c.map(x=>[x.id,x]));assert.equal(byId.size,120);assert.equal(new Set(r.map(x=>x.id)).size,120);return r.map(x=>{const raw=Buffer.from(byId.get(x.id).subject,'hex');assert.equal(H(raw),x.id);return {...x,raw,feature:feature(raw)};});};
const train=load(1);
const success=(row,v)=>v.valid===true&&v.independent===v.result&&v.result===(row.label==='sat'?'disproved':'verified');
const stats={};
for(const f of ['unit-rich','other']){const rows=train.filter(r=>r.feature===f);stats[f]={};for(const method of methods){let ok=0,bytes=0,invalid=0;for(const r of rows){const v=r.methods[method];assert(Number.isSafeInteger(v.evidence_bytes)&&v.evidence_bytes>=0&&v.evidence_bytes<=65536);bytes+=v.evidence_bytes;ok+=Number(success(r,v));invalid+=Number(v.valid===true&&!success(r,v));}stats[f][method]={n:rows.length,ok,invalid,bytes,bytes_per_success:ok?bytes/ok:null};}}
const select=s=>methods.filter(k=>s[k].n>=10&&s[k].ok/s[k].n>=0.95&&!s[k].invalid).sort((a,b)=>s[a].bytes_per_success-s[b].bytes_per_success||methods.indexOf(a)-methods.indexOf(b))[0]??'exhaustive';
const policy={schema_version:1,manifest_hash:H(manifest),training_hash:m.pins['paired-evaluation-v1/results.json'],source_hash:srcHash,choices:Object.fromEntries(Object.entries(stats).map(([k,s])=>[k,select(s)])),default:'exhaustive',stats};
const policyHash=H(enc(policy));
const policyFile=path.join(here,'strategy-replay-policy-v1.json');
if(process.argv[2]==='freeze'){fs.writeFileSync(policyFile,enc(policy),{flag:'wx',mode:0o600});console.log(JSON.stringify({policyHash,choices:policy.choices,stats}));process.exit(0);}
assert.equal(process.argv[2],'run');
assert(fs.readFileSync(policyFile).equals(enc(policy)),'frozen policy mismatch');
const out=path.join(here,'strategy-replay-results-v1.json');assert(!fs.existsSync(out));
const {replayResolution}=await import(pathToFileURL(path.join(root,'resolution-replay.mjs')).href);
const {replayCertificate}=await import(pathToFileURL(path.join(root,'propositional-replay.mjs')).href);
const test=load(2),trainIds=new Set(train.map(r=>r.id));assert(test.every(r=>!trainIds.has(r.id)));
const replayed=new Map();let checks=0;
for(const method of methods){
 const batch=[];
 for(const r of test){const v=r.methods[method];if(!v.evidence_sha256){assert(!v.valid);continue;}
  assert.match(v.evidence_sha256,/^[a-f0-9]{64}$/);const b=fs.readFileSync(path.join(root,'paired-evaluation-v2/evidence',v.evidence_sha256+'.json'));assert.equal(H(b),v.evidence_sha256);assert.equal(b.length,v.evidence_bytes);assert(b.length<=65536);
  const x=(method==='resolution'?replayResolution:replayCertificate)(r.raw,b,'sha256:'+r.id);
  assert.equal(x.valid,v.valid);assert.equal(x.result,v.result);
  batch.push({r,v,b,js:x.result});
 }
 const script=method==='resolution'?'independent-resolution-replay.py':'independent-propositional-replay.py';
 const p=spawnSync('/opt/homebrew/bin/python3',[path.join(root,script)],{input:batch.map(x=>JSON.stringify({subject:x.r.raw.toString('hex'),evidence:x.b.toString('hex'),expected:'sha256:'+x.r.id})).join('\n')+'\n',encoding:'utf8',timeout:30000,maxBuffer:65536});
 assert.equal(p.status,0,p.stderr);const lines=p.stdout.trim().split('\n');assert.equal(lines.length,batch.length);
 for(const [i,x] of batch.entries()){assert.equal(lines[i],x.js);assert.equal(lines[i],x.v.independent);replayed.set(x.r.id+':'+method,success(x.r,x.v));checks++;}
}
function admit(method,context){return context?.policyHash===policyHash&&Array.isArray(context.allowed)&&context.allowed.includes(method)&&methods.includes(method)&&Number.isSafeInteger(context.attemptsRemaining)&&context.attemptsRemaining>=1&&context.attemptsRemaining<=1&&context.current===true&&context.revoked===false;}
const ctx={policyHash,allowed:methods,attemptsRemaining:1,current:true,revoked:false};
assert(admit('exhaustive',ctx));const denied=[['foreign',ctx],['resolution',{...ctx,allowed:['exhaustive']}],['exhaustive',{...ctx,attemptsRemaining:undefined}],['exhaustive',{...ctx,attemptsRemaining:0}],['exhaustive',{...ctx,attemptsRemaining:2}],['exhaustive',{...ctx,policyHash:'bad'}],['exhaustive',{...ctx,current:false}],['exhaustive',{...ctx,revoked:true}]];
for(const [k,c] of denied)assert(!admit(k,c));
const reward=(row,method,context)=>admit(method,context)&&replayed.get(row.id+':'+method)===true;
assert(!reward({id:'missing'},'exhaustive',ctx));
const summary={},rows=[];
const choices={fixed_exhaustive:()=> 'exhaustive',fixed_resolution:()=> 'resolution',static:r=>r.feature==='unit-rich'?'resolution':'exhaustive',learned:r=>policy.choices[r.feature]??policy.default};
for(const [name,choose] of Object.entries(choices)){
 let ok=0,bytes=0,ms=0,unknown=0,invalid=0;const counts={exhaustive:0,resolution:0};
 for(const r of test){const k=choose(r);assert(admit(k,ctx));counts[k]++;const v=r.methods[k];assert(Number.isFinite(v.wall_ms)&&v.wall_ms>=0);assert(Number.isSafeInteger(v.evidence_bytes)&&v.evidence_bytes>=0&&v.evidence_bytes<=65536);const accepted=reward(r,k,ctx);ok+=Number(accepted);unknown+=Number(!accepted);invalid+=Number(v.valid===true&&!accepted);bytes+=v.evidence_bytes;ms+=v.wall_ms;rows.push({policy:name,subject:r.id,feature:r.feature,strategy:k,verified:accepted,evidence_hash:v.evidence_sha256,reason:accepted?'independently_replayed':v.reason??'not_verified'});}
 summary[name]={cases:test.length,verified:ok,unknown,invalid_accepted:invalid,bytes,bytes_per_verified:ok?bytes/ok:null,recorded_wall_ms_per_verified:ok?ms/ok:null,choices:counts};
}
const b=summary.fixed_exhaustive,l=summary.learned;
const proxy_reduction_percent=100*(1-l.bytes_per_verified/b.bytes_per_verified),success_delta_pp=100*(l.verified-b.verified)/120;
const result={protocol:m.protocol,manifest_hash:H(manifest),source_hash:srcHash,policy_hash:policyHash,checks,admission_controls:denied.length+1,summary,proxy_reduction_percent,success_delta_pp,passes_proxy_threshold:proxy_reduction_percent>=15&&success_delta_pp>=-2,rows};
fs.writeFileSync(out,enc(result),{flag:'wx',mode:0o600});
console.log(JSON.stringify({...result,rows:undefined,result_hash:H(enc(result))}));
