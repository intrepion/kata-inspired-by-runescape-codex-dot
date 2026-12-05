const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),cp=require("node:child_process"),A=require("node:assert/strict"),{pathToFileURL}=require("node:url");
const root=path.resolve(__dirname,"..");
const pkg=require("node:module").createRequire(path.join(root,"package.json"));
const {createInstrumenter}=require("istanbul-lib-instrument"),{createFileCoverage}=require("istanbul-lib-coverage");
const keys=["src/game.ts","src/main.ts","src/scene.ts"],maps={},code={};
const read=n=>fs.readFileSync(path.join(root,n),"utf8");
function execute(file,cwd,ms=20000,args=[]){return cp.execFileSync(process.execPath,[...args,file],{cwd,encoding:"utf8",timeout:ms,maxBuffer:2*1024*1024});}
async function main(){
 const prepare=process.argv.slice(2).join(" ")==="--prepare-only";
 A.ok(prepare||process.argv.length===2,"unsupported argument");
 const stage=fs.mkdtempSync(path.join(os.tmpdir(),"embervale-report-"));
 try{
 const put=(n,s)=>{const to=path.join(stage,n);fs.mkdirSync(path.dirname(to),{recursive:true});fs.writeFileSync(to,s,{flag:"wx"});};
 for(const n of keys){
  const i=createInstrumenter({esModules:true,coverageGlobalScope:"globalThis",coverageGlobalScopeFunc:false,parserPlugins:["typescript"]});
  code[n]=i.instrumentSync(read(n),n);
  maps[n]=JSON.parse(JSON.stringify(i.lastFileCoverage()));
 }
 const {build}=await import(pathToFileURL(pkg.resolve("vite")).href);
 const seen=new Set();
 // The installed browser/site package is locked at the repo root. Build only into the scratch directory.
 await build({root,configFile:false,base:"./",publicDir:false,build:{outDir:path.join(stage,"dist"),emptyOutDir:false,
  rollupOptions:{output:{manualChunks:{three:["three"]}}}},
  plugins:[{name:"embervale-authored-counters",enforce:"pre",transform(_s,id){const k=path.relative(root,id).split(path.sep).join("/");if(code[k]){seen.add(k);return code[k];}return null;}}]});
 A.deepEqual([...seen].sort(),keys);
 put("package.json",'{"type":"module"}');
 put("src/game.ts",code["src/game.ts"]);
 put("tests/game.test.js",read("tests/game.test.js"));
 put("tests/shop.test.js",read("coverage-tools/shop.test.js"));
 put("unit.mjs","import './tests/game.test.js';import './tests/shop.test.js';import fs from 'node:fs';process.on('exit',()=>fs.writeFileSync('unit.json',JSON.stringify(globalThis.__coverage__),{flag:'wx'}));");
 const unit=execute("unit.mjs",stage);const count=(label)=>Number(unit.match(new RegExp(`^ℹ ${label} (\\d+)const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),cp=require("node:child_process"),A=require("node:assert/strict"),{pathToFileURL}=require("node:url");
const root=path.resolve(__dirname,"..");
const pkg=require("node:module").createRequire(path.join(root,"package.json"));
const {createInstrumenter}=require("istanbul-lib-instrument"),{createFileCoverage}=require("istanbul-lib-coverage");
const keys=["src/game.ts","src/main.ts","src/scene.ts"],maps={},code={};
const read=n=>fs.readFileSync(path.join(root,n),"utf8");
function execute(file,cwd,ms=20000,args=[]){return cp.execFileSync(process.execPath,[...args,file],{cwd,encoding:"utf8",timeout:ms,maxBuffer:2*1024*1024});}
async function main(){
 const prepare=process.argv.slice(2).join(" ")==="--prepare-only";
 A.ok(prepare||process.argv.length===2,"unsupported argument");
 const stage=fs.mkdtempSync(path.join(os.tmpdir(),"embervale-report-"));
 try{
 const put=(n,s)=>{const to=path.join(stage,n);fs.mkdirSync(path.dirname(to),{recursive:true});fs.writeFileSync(to,s,{flag:"wx"});};
 for(const n of keys){
  const i=createInstrumenter({esModules:true,coverageGlobalScope:"globalThis",coverageGlobalScopeFunc:false,parserPlugins:["typescript"]});
  code[n]=i.instrumentSync(read(n),n);
  maps[n]=JSON.parse(JSON.stringify(i.lastFileCoverage()));
 }
 const {build}=await import(pathToFileURL(pkg.resolve("vite")).href);
 const seen=new Set();
 // The installed browser/site package is locked at the repo root. Build only into the scratch directory.
 await build({root,configFile:false,base:"./",publicDir:false,build:{outDir:path.join(stage,"dist"),emptyOutDir:false,
  rollupOptions:{output:{manualChunks:{three:["three"]}}}},
  plugins:[{name:"embervale-authored-counters",enforce:"pre",transform(_s,id){const k=path.relative(root,id).split(path.sep).join("/");if(code[k]){seen.add(k);return code[k];}return null;}}]});
 A.deepEqual([...seen].sort(),keys);
 put("package.json",'{"type":"module"}');
 put("src/game.ts",code["src/game.ts"]);
 put("tests/game.test.js",read("tests/game.test.js"));
 put("tests/shop.test.js",read("coverage-tools/shop.test.js"));
 put("unit.mjs","import './tests/game.test.js';import './tests/shop.test.js';import fs from 'node:fs';process.on('exit',()=>fs.writeFileSync('unit.json',JSON.stringify(globalThis.__coverage__),{flag:'wx'}));");
 const unit=execute("unit.mjs",stage);,"m"))?.[1]);
 const passed=count("pass"); A.equal(count("fail"),0); A.ok(Number.isInteger(passed)&&passed>=43); A.equal(count("tests"),passed);
 const fallback=execute(path.join(__dirname,"fallback.cjs"),stage,20000,["--experimental-vm-modules"]);
 A.match(fallback,/Fallback interaction checks passed/);
 const input=n=>JSON.parse(fs.readFileSync(path.join(stage,n),"utf8"));
 const built=structuredClone(maps);
 function merge(trial,expected){
  A.deepEqual(Object.keys(trial).sort(),expected);
  for(const [n,t] of Object.entries(trial)){
   const r=built[n];
   for(const k of ["statementMap","fnMap","branchMap"])A.deepEqual(r[k],t[k]);
   for(const k of ["s","f"])for(const id of Object.keys(r[k])){A.ok(Number.isSafeInteger(t[k][id])&&t[k][id]>=0);r[k][id]+=t[k][id];}
   for(const id of Object.keys(r.b)){A.equal(r.b[id].length,t.b[id].length);r.b[id]=r.b[id].map((v,i)=>{A.ok(Number.isSafeInteger(t.b[id][i])&&t.b[id][i]>=0);return v+t.b[id][i];});}
  }
 }
 merge(input("unit.json"),["src/game.ts"]);merge(input("fallback-raw.json"),keys);
 if(prepare){console.log("Instrumented bundle and offline tests passed; no browser and no full coverage result.");return;}
 const harness=read("scripts/browser-harness.mjs");
 A.equal(harness.split('from "playwright"').length,2);
 A.equal(harness.split("chromium.launch()").length,2);
 put("browser-harness.mjs",harness.replace('from "playwright"',"from "+JSON.stringify(pathToFileURL(path.join(path.dirname(pkg.resolve("playwright/package.json")),"index.mjs")).href))
  .replace("chromium.launch()","chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})"));
 put("browser.mjs",read("coverage-tools/browser.mjs"));
 console.log(execute("browser.mjs",stage,210000));
 merge(input("browser.json"),keys);
 const totals={lines:{covered:0,total:0},branches:{covered:0,total:0}},files={};
 for(const [n,r] of Object.entries(built)){
  const d=createFileCoverage(r).toSummary().data;files[n]={};
  for(const k of Object.keys(totals)){files[n][k]=d[k];totals[k].covered+=d[k].covered;totals[k].total+=d[k].total;}
 }
 console.log(JSON.stringify({checkout:cp.execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim(),unit:passed,scenarios:["real desktop WebGL render and quest/forge/bank/shop/equip","real fallback entry with deterministic DOM/storage boundaries"],files,totals},null,2));
 }finally{fs.rmSync(stage,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e.stdout?.toString()||"",e.stderr?.toString()||"",e);process.exitCode=1;});
