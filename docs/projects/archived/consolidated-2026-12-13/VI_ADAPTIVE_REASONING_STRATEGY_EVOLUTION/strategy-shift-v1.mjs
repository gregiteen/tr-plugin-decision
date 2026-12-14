// Offline synthetic distribution shift and quarantine. No dispatch or live state.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const here=path.dirname(fileURLToPath(import.meta.url)),gh=path.resolve(here,'../../../../..'),root=path.join(gh,'ssss/docs/projects/in-progress/VI_FORMAL_REASONING/fixtures');
const H=b=>createHash('sha256').update(b).digest('hex'), enc=x=>Buffer.from(JSON.stringify(x));
const manifest=fs.readFileSync(path.join(here,'strategy-shift-manifest-v1.json')),m=JSON.parse(manifest),sourceHash=H(fs.readFileSync(fileURLToPath(import.meta.url)));
const pins=Object.fromEntries(Object.keys(m.pins).map(k=>[k,path.join(k.startsWith('strategy-')?here:root,k)]));
pins['e6-corpus']=path.join(gh,'tr-plugin-code-quality/docs/projects/in-progress/VI_ADAPTIVE_EVALUATION/e6-counterfactual-corpus-v1.json');
for(const [k,p] of Object.entries(pins))assert.equal(H(fs.readFileSync(p)),m.pins[k],k);
const policy=JSON.parse(fs.readFileSync(pins['strategy-diverse-policy-v2.json']));assert.equal(policy.choices['0:1:1'],'resolution');
const normal=p=>H(enc([p.variables,p.clauses.map(c=>[...c].sort((a,b)=>a-b).join(',')).sort()]));
const prev=JSON.parse(fs.readFileSync(pins['strategy-diverse-corpus-v2.json']));
const prior=[...prev.development,...prev.evaluation,...['paired-evaluation-v1/corpus.json','paired-evaluation-v2/corpus.json','e6-corpus'].flatMap(k=>{const x=JSON.parse(fs.readFileSync(pins[k]));return Array.isArray(x)?x:x.rows;})];
const used=new Set(prior.map(r=>normal(JSON.parse(Buffer.from(r.subject,'hex'))))),ids=new Set(prior.map(r=>r.id));
let state=m.seed>>>0;const rand=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n);};
const rows=[];
for(const [stage,count] of m.stages){
 let tries=0;
 while(rows.filter(r=>r.stage===stage).length<count){
  assert(++tries<10000);const n=8+rand(3),clauses=[],seen=new Set(),sat=stage==='shift_dense_sat';
  const assignment=Array.from({length:n},()=>rand(2)?1:-1);
  const add=c=>{const k=[...c].sort((a,b)=>a-b).join(',');if(!seen.has(k)){seen.add(k);clauses.push(c);}};
  if(!sat){const a=1+rand(n);let b=1+rand(n-1);if(b>=a)b++;for(const x of [-1,1])for(const y of [-1,1])add([a*x,b*y]);}
  const target=3*n+rand(n);
  while(clauses.length<target){const a=1+rand(n);let b=1+rand(n-1);if(b>=a)b++;const c=[a*(rand(2)?1:-1),b*(rand(2)?1:-1)];if(sat&&!c.some(l=>Math.sign(l)===assignment[Math.abs(l)-1]))continue;add(c);}
  for(let i=clauses.length-1;i>0;i--){const j=rand(i+1);[clauses[i],clauses[j]]=[clauses[j],clauses[i]];}
  const p={schema_version:1,variables:n,clauses},b=enc(p),id=H(b),key=normal(p);
  if(used.has(key)||ids.has(id))continue;used.add(key);ids.add(id);
  rows.push({id,stage,subject:b.toString('hex')});
 }
}
const corpus={manifest_hash:H(manifest),source_hash:sourceHash,rows};
const cp=path.join(here,'strategy-shift-corpus-v1.json'),rp=path.join(here,'strategy-shift-results-v1.json');
if(process.argv[2]==='freeze'){fs.writeFileSync(cp,enc(corpus),{flag:'wx'});console.log(JSON.stringify({rows:rows.length,prior:prior.length,overlap:0,corpus_hash:H(enc(corpus)),source_hash:sourceHash,manifest_hash:H(manifest)}));process.exit(0);}
assert.equal(process.argv[2],'run');assert(!fs.existsSync(rp));assert(fs.readFileSync(cp).equals(enc(corpus)));
const {produceResolution,replayResolution}=await import(pathToFileURL(pins['resolution-replay.mjs']).href);
const {produceCertificate,replayCertificate}=await import(pathToFileURL(pins['propositional-replay.mjs']).href);
function py(args,input){const p=spawnSync('/opt/homebrew/bin/python3',args,{input,encoding:'utf8',timeout:30000,maxBuffer:1024*1024});assert.equal(p.status,0,p.stderr||String(p.error));return p.stdout.trim().split('\n');}
const labels=py(['-c','import sys,json\nfor r in json.load(sys.stdin):\n p=json.loads(bytes.fromhex(r["subject"])); n=p["variables"]; print("sat" if any(all(any(bool(a & (1 << (abs(l)-1))) == (l>0) for l in c) for c in p["clauses"]) for a in range(1<<n)) else "unsat")'],JSON.stringify(rows));assert.equal(labels.length,120);
const evaluated=rows.map((r,i)=>({...r,label:labels[i],methods:{}}));let replays=0;
for(const method of ['exhaustive','resolution']){
 const batch=[];
 for(const r of evaluated){const b=Buffer.from(r.subject,'hex');assert.equal(H(b),r.id);const candidate=method==='exhaustive'?{evidence:produceCertificate(b)}:produceResolution(b);
  const e=candidate.evidence;
  if(!e){r.methods[method]={status:'miss',bytes:0,reason:candidate.reason??'no_evidence'};continue;}
  assert(e.length<=65536);const replay=(method==='exhaustive'?replayCertificate:replayResolution)(b,e,'sha256:'+r.id);assert(replay.valid);
  const v={status:'verified',bytes:e.length,evidence_hash:H(e),evidence:e.toString('hex'),result:replay.result};r.methods[method]=v;batch.push({r,v});
 }
 const vs=py([pins[method==='exhaustive'?'independent-propositional-replay.py':'independent-resolution-replay.py']],batch.map(({r,v})=>JSON.stringify({subject:r.subject,evidence:v.evidence,expected:'sha256:'+r.id})).join('\n')+'\n');
 assert.equal(vs.length,batch.length);for(const [i,{r,v}] of batch.entries()){assert.equal(vs[i],v.result);assert.equal(v.result,r.label==='sat'?'disproved':'verified');v.independent=vs[i];replays++;}
}
// Host-issued fixture verdicts, pinned to subject and method. No external receipt trust claim.
const epoch=H(enc([H(manifest),H(enc(corpus)),m.pins['strategy-diverse-policy-v2.json']]));
const ledger=new Map();
for(const r of evaluated)for(const method of ['exhaustive','resolution']){const v=r.methods[method];const rec={epoch,subject:r.id,method,status:v.status,evidence_hash:v.evidence_hash??null};ledger.set(r.id+':'+method,{...rec,digest:H(enc(rec))});}
const initial=()=>({next:0,misses:0,quarantined:false,halted:false,quarantine_at:null});
const choose=s=>s.halted?null:s.quarantined?'exhaustive':'resolution';
function advance(s,rec){
 if(s.halted||s.next>=evaluated.length||!rec)return null;
 const subject=evaluated[s.next].id,method=choose(s),expected=ledger.get(subject+':'+method);
 if(!expected||H(enc(rec))!==H(enc(expected)))return null;
 const misses=method==='resolution'?(rec.status==='miss'?s.misses+1:0):s.misses;
 const q=s.quarantined||misses>=2;
 return {next:s.next+1,misses,quarantined:q,halted:false,quarantine_at:s.quarantine_at??(q?s.next+1:null)};
}
const first=ledger.get(evaluated[0].id+':resolution'),s0=initial(),s1=advance(s0,first);assert(s1);
const controls=[null,{...first,epoch:'stale'},{...first,subject:'wrong'},{...first,method:'exhaustive'},{...first,status:'miss'},{...first,digest:'forged'},{...first,evidence_hash:null},{...first,status:'unavailable'}];
for(const c of controls)assert.equal(advance(s0,c),null);
assert.equal(advance(s1,first),null);assert.equal(advance({...s0,halted:true},first),null);assert.equal(choose({...s0,halted:true}),null);
let s=initial();const summary={},audit=[];
for(const name of ['fixed_exhaustive','frozen_learned','guarded']){
 let ok=0,bytes=0;const stages={};
 for(const r of evaluated){const method=name==='fixed_exhaustive'?'exhaustive':name==='frozen_learned'?'resolution':choose(s);assert(method);const v=r.methods[method],verified=v.status==='verified';ok+=Number(verified);bytes+=v.bytes;const g=stages[r.stage]??={cases:0,verified:0};g.cases++;g.verified+=Number(verified);
  if(name==='guarded'){const rec=ledger.get(r.id+':'+method);const next=advance(s,rec);assert(next);audit.push({subject:r.id,method,receipt:rec,before:s,after:next});s=next;}
 }
 summary[name]={verified:ok,cases:120,bytes,bytes_per_verified:ok?bytes/ok:null,stages};
}
assert.equal(s.next,120);assert(s.quarantined);assert.equal(s.quarantine_at,42);assert(audit.slice(42).every(r=>r.method==='exhaustive'));assert.equal(summary.guarded.verified,118);
const report={protocol:m.protocol,manifest_hash:H(manifest),source_hash:sourceHash,corpus_hash:H(enc(corpus)),epoch,prior_subjects:prior.length,independent_replays:replays,controls:controls.length+3,summary,final_state:s,audit,evaluated};
fs.writeFileSync(rp,enc(report),{flag:'wx'});console.log(JSON.stringify({...report,audit:undefined,evaluated:undefined,result_hash:H(enc(report))}));
