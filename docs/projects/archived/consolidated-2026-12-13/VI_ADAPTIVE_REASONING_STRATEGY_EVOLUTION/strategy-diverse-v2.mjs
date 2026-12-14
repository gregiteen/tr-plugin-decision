// Private synthetic evaluation. No provider calls or live state.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const here=path.dirname(fileURLToPath(import.meta.url)),gh=path.resolve(here,'../../../../..');
const root=path.join(gh,'ssss/docs/projects/in-progress/VI_FORMAL_REASONING/fixtures');
const H=b=>createHash('sha256').update(b).digest('hex'),enc=x=>Buffer.from(JSON.stringify(x));
const manifest=fs.readFileSync(path.join(here,'strategy-diverse-manifest-v2.json')),m=JSON.parse(manifest);
const pins={...Object.fromEntries(Object.keys(m.pins).map(k=>[k,path.join(root,k)])),'e6-corpus':path.join(gh,'tr-plugin-code-quality/docs/projects/in-progress/VI_ADAPTIVE_EVALUATION/e6-counterfactual-corpus-v1.json')};
for(const [k,p] of Object.entries(pins))assert.equal(H(fs.readFileSync(p)),m.pins[k],k);
const sourceHash=H(fs.readFileSync(fileURLToPath(import.meta.url)));
const normal=p=>H(enc([p.variables,p.clauses.map(c=>[...c].sort((a,b)=>a-b).join(',')).sort()]));
const old=['paired-evaluation-v1/corpus.json','paired-evaluation-v2/corpus.json','e6-corpus'].flatMap(k=>{const x=JSON.parse(fs.readFileSync(pins[k]));return Array.isArray(x)?x:x.rows;});
const used=new Set(old.map(r=>normal(JSON.parse(Buffer.from(r.subject,'hex'))))),exact=new Set(old.map(r=>r.id));
const features=p=>[Number(p.clauses.filter(c=>c.length===1).length>=2),Number(p.clauses.every(c=>c.length<=2)),Number(p.clauses.length/p.variables>=3)].join(':');
function generate(seed){
 let state=seed>>>0;const rand=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n);};
 const rows=[];
 for(const stratum of m.strata){
  let attempts=0;
  while(rows.filter(r=>r.stratum===stratum).length<20){
   assert(++attempts<10000);const n=8+rand(3),clauses=[],seen=new Set();
   const add=c=>{const key=[...c].sort((a,b)=>a-b).join(',');if(!seen.has(key)){seen.add(key);clauses.push(c);}};
   const lit=x=>rand(2)?x:-x;
   const clause=k=>{const a=[];while(a.length<k){const x=lit(1+rand(n));if(!a.some(y=>Math.abs(x)===Math.abs(y)))a.push(x);}return a;};
   if(stratum.startsWith('unit_')){
    const v=Array.from({length:n},(_,i)=>i+1);for(let i=n-1;i>0;i--){const j=rand(i+1);[v[i],v[j]]=[v[j],v[i]];}
    const l=v.map(lit);add([l[0]]);for(let i=1;i<n;i++)add([-l[i-1],l[i]]);add([stratum==='unit_consistent'?l.at(-1):-l.at(-1)]);
    for(let i=0;i<rand(5);i++)add([l[rand(n)]]);
   }else{
    const k=stratum.endsWith('binary')?2:3;
    const target=stratum.startsWith('sparse')?n+rand(n):n*(k===2?4:6)+rand(n);
    let loops=0;while(clauses.length<target){assert(++loops<10000);add(clause(k));}
   }
   for(let i=clauses.length-1;i>0;i--){const j=rand(i+1);[clauses[i],clauses[j]]=[clauses[j],clauses[i]];}
   const subject={schema_version:1,variables:n,clauses},b=enc(subject),id=H(b),key=normal(subject);
   if(used.has(key)||exact.has(id))continue;used.add(key);exact.add(id);
   rows.push({id,stratum,feature:features(subject),subject:b.toString('hex')});
  }
 }
 return rows;
}
const corpus={schema_version:1,manifest_hash:H(manifest),source_hash:sourceHash,development:generate(m.development_seed),evaluation:generate(m.evaluation_seed)};
const corpusPath=path.join(here,'strategy-diverse-corpus-v2.json'),policyPath=path.join(here,'strategy-diverse-policy-v2.json'),resultPath=path.join(here,'strategy-diverse-results-v2.json');
if(process.argv[2]==='freeze'){fs.writeFileSync(corpusPath,enc(corpus),{flag:'wx'});console.log(JSON.stringify({development:120,evaluation:120,prior:old.length,overlap:0,corpus_hash:H(enc(corpus)),source_hash:sourceHash,manifest_hash:H(manifest)}));process.exit(0);}
assert(fs.readFileSync(corpusPath).equals(enc(corpus)));
const {produceResolution,replayResolution}=await import(pathToFileURL(pins['resolution-replay.mjs']).href);
const {produceCertificate,replayCertificate}=await import(pathToFileURL(pins['propositional-replay.mjs']).href);
const py='/opt/homebrew/bin/python3';
function python(args,input){const x=spawnSync(py,args,{input,encoding:'utf8',timeout:30000,maxBuffer:1024*1024});assert.equal(x.status,0,x.stderr||String(x.error));return x.stdout.trim().split('\n');}
function evaluate(rows){
 const labels=python(['-c','import sys,json\nfor r in json.load(sys.stdin):\n p=json.loads(bytes.fromhex(r["subject"])); n=p["variables"]; print("sat" if any(all(any(bool(a & (1 << (abs(l)-1))) == (l>0) for l in c) for c in p["clauses"]) for a in range(1<<n)) else "unsat")'],JSON.stringify(rows));
 assert.equal(labels.length,rows.length);const output=rows.map((r,i)=>({...r,label:labels[i],methods:{}}));
 for(const method of m.methods){const batch=[];
  for(const r of output){const b=Buffer.from(r.subject,'hex');assert.equal(H(b),r.id);const start=performance.now();
   const candidate=method==='exhaustive'?{evidence:produceCertificate(b)}:produceResolution(b);
   const evidence=candidate.evidence;
   if(!evidence){r.methods[method]={verified:false,bytes:0,ms:performance.now()-start,reason:candidate.reason??'no_evidence'};continue;}
   assert(evidence.length<=65536);const replay=(method==='exhaustive'?replayCertificate:replayResolution)(b,evidence,'sha256:'+r.id);
   assert(replay.valid);const v={verified:false,bytes:evidence.length,ms:performance.now()-start,result:replay.result,evidence_hash:H(evidence),evidence:evidence.toString('hex')};r.methods[method]=v;batch.push({r,v});
  }
  const script=pins[method==='exhaustive'?'independent-propositional-replay.py':'independent-resolution-replay.py'];
  const verdicts=python([script],batch.map(({r,v})=>JSON.stringify({subject:r.subject,evidence:v.evidence,expected:'sha256:'+r.id})).join('\n')+'\n');
  assert.equal(verdicts.length,batch.length);
  for(const [i,{r,v}] of batch.entries()){assert.equal(verdicts[i],v.result);assert.equal(v.result,r.label==='sat'?'disproved':'verified');v.verified=true;v.independent=verdicts[i];}
 }
 return output;
}
function learn(rows){const buckets={};for(const r of rows){const b=buckets[r.feature]??={};for(const k of m.methods){const s=b[k]??={n:0,ok:0,bytes:0};s.n++;s.ok+=Number(r.methods[k].verified);s.bytes+=r.methods[k].bytes;}}
 return {schema_version:1,manifest_hash:H(manifest),corpus_hash:H(enc(corpus)),source_hash:sourceHash,choices:Object.fromEntries(Object.entries(buckets).map(([f,b])=>[f,m.methods.filter(k=>b[k].n>=10&&b[k].ok/b[k].n>=.95).sort((a,c)=>b[a].bytes/b[a].ok-b[c].bytes/b[c].ok||m.methods.indexOf(a)-m.methods.indexOf(c))[0]??'exhaustive'])),buckets,default:'exhaustive'};
}
if(process.argv[2]==='train'){const rows=evaluate(corpus.development),policy=learn(rows);fs.writeFileSync(path.join(here,'strategy-diverse-development-v2.json'),enc(rows),{flag:'wx'});fs.writeFileSync(policyPath,enc(policy),{flag:'wx'});console.log(JSON.stringify({policy_hash:H(enc(policy)),choices:policy.choices,buckets:policy.buckets}));process.exit(0);}
assert.equal(process.argv[2],'run');assert(!fs.existsSync(resultPath));
const policy=JSON.parse(fs.readFileSync(policyPath)),development=JSON.parse(fs.readFileSync(path.join(here,'strategy-diverse-development-v2.json')));
assert(enc(policy).equals(enc(learn(development))));
const rows=evaluate(corpus.evaluation),choices={fixed_exhaustive:()=> 'exhaustive',fixed_resolution:()=> 'resolution',static_v1:r=>r.feature.startsWith('1:')?'resolution':'exhaustive',learned:r=>policy.choices[r.feature]??policy.default},summary={};
for(const [name,choose] of Object.entries(choices)){let verified=0,bytes=0,ms=0;const counts={exhaustive:0,resolution:0};for(const r of rows){const k=choose(r);assert(m.methods.includes(k));counts[k]++;const v=r.methods[k];verified+=Number(v.verified);bytes+=v.bytes;ms+=v.ms;}summary[name]={verified,total:rows.length,bytes,bytes_per_verified:verified?bytes/verified:null,producer_js_ms:ms,counts};}
const a=summary.learned,b=summary.fixed_exhaustive,c=summary.static_v1,report={protocol:m.protocol,manifest_hash:H(manifest),corpus_hash:H(enc(corpus)),source_hash:sourceHash,policy_hash:H(enc(policy)),labels:{sat:rows.filter(r=>r.label==='sat').length,unsat:rows.filter(r=>r.label==='unsat').length},independent_replays:rows.reduce((n,r)=>n+m.methods.filter(k=>r.methods[k].verified).length,0),summary,byte_reduction_pct:100*(1-a.bytes_per_verified/b.bytes_per_verified),success_delta_pp:100*(a.verified-b.verified)/rows.length,learned_vs_static_success_delta_pp:100*(a.verified-c.verified)/rows.length,learned_vs_static_byte_reduction_pct:100*(1-a.bytes_per_verified/c.bytes_per_verified),rows};
fs.writeFileSync(resultPath,enc(report),{flag:'wx'});console.log(JSON.stringify({...report,rows:undefined,result_hash:H(enc(report))}));
