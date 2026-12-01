const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),A=require('node:assert/strict');
const dir=path.resolve(__dirname,'..'),pkg=require('node:module').createRequire(path.join(dir,'package.json'));
const ts=require('typescript'),{createInstrumenter}=require('istanbul-lib-instrument');
const read=n=>fs.readFileSync(path.join(dir,n),'utf8');
const thdir=path.dirname(pkg.resolve('three')),thfiles={};
for(const n of ['three.module.js','three.core.js']) thfiles[n]=fs.readFileSync(path.join(thdir,n));
const maps={},code={};
for(const n of ['src/game.ts','src/main.ts','src/scene.ts']){
 const i=createInstrumenter({esModules:true,coverageGlobalScope:'globalThis',coverageGlobalScopeFunc:false,parserPlugins:['typescript']});
 const j=i.instrumentSync(read(n),n); maps[n]=i.lastFileCoverage();code[n.replace(/\.ts$/,'.js')]=ts.transpileModule(j,{compilerOptions:{target:99,module:99}}).outputText;
}
const snaps=[];
function realm(globals={}){
 const c=vm.createContext({structuredClone,console:{error(){},warn(){},log(){}},...globals}),m={};
 function moduleOf(n){if(!m[n]){const s=n==='three'?thfiles['three.module.js'].toString():n==='three.core.js'?thfiles[n].toString():n==='src/style.css'?'':code[n]; A.equal(typeof s,'string',n);m[n]=new vm.SourceTextModule(s,{context:c,identifier:n});}return m[n];}
 return {async start(n){const e=moduleOf(n);if(e.status==='unlinked'){await e.link((ref,from)=>moduleOf(ref==='three'?ref:path.posix.normalize(path.posix.join(path.posix.dirname(from.identifier),ref))));await e.evaluate({timeout:10000});}return e.namespace;},capture:()=>{A.ok(c.__coverage__);snaps.push(c.__coverage__);}};
}
function dom(input={},denied=false){
 const all=[],store=new Map(Object.entries(input)),errors=[],contexts=[];
 class E{
 constructor(tag,a={},p=null){this.tag=tag;this.a=a;this.parent=p;this.hidden=Object.hasOwn(a,'hidden');this.open=false;this.dataset=Object.fromEntries(Object.entries(a).filter(([n])=>n.startsWith('data-')).map(([n,v])=>[n.slice(5),v]));this.style={};this.classList={toggle:()=>{},add:()=>{},remove:()=>{}};this.events={};}
 set innerHTML(text){this.markup=text;const descend=e=>{for(let p=e.parent;p;p=p.parent)if(p===this)return true;return false;};for(let i=all.length-1;i>=0;i--)if(descend(all[i]))all.splice(i,1);
  for(const m of text.matchAll(/<([a-z][a-z\d-]*)([^<>]*?)>/gi)){const a=Object.fromEntries([...m[2].matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map(m=>[m[1],m[2]??'']));all.push(new E(m[1],a,this));}
 }
 addEventListener(n,fn){(this.events[n]??=[]).push(fn);}
 fire(n,extra={}){for(const f of this.events[n]??[])f({target:this,...extra});}
 click(){this.onclick?.({target:this,preventDefault(){}});this.fire('click');} append(){} remove(){} setAttribute(n,v){this.a[n]=v;} focus(){doc.activeElement=this;} close(){this.open=false;} showModal(){this.open=true;} closest(s){return s.split(',').includes(this.tag)?this:null;}
 querySelector(sel){return query(sel,this)[0];} querySelectorAll(sel){return query(sel,this);} getContext(n){contexts.push(n);return null;}
 }
 function query(sel,parent){if(sel==='button:not(:disabled),a')return all.filter(e=>e.parent===parent&&(e.tag==='a'||e.tag==='button'&&!Object.hasOwn(e.a,'disabled')));return all.filter(e=>{if(parent&&e.parent!==parent&&sel!=='.modal-close')return false; if(sel.startsWith('#'))return e.a.id===sel.slice(1);if(sel.startsWith('.'))return (e.a.class??'').split(' ').includes(sel.slice(1));const m=sel.match(/^\[([\w-]+)(?:="([^"]+)")?\]$/);A.ok(m,sel);return Object.hasOwn(e.a,m[1])&&(m[2]===undefined||e.a[m[1]]===m[2]);});}
 const doc=new E('document');doc.innerHTML=read('index.html');const one=sel=>{const e=query(sel)[0];A.ok(e,sel);return e;};
 Object.assign(doc,{querySelector:sel=>query(sel)[0],querySelectorAll:query,getElementById:n=>query('#'+n)[0],createElement:t=>new E(t),createElementNS:(_ns,t)=>new E(t)});
 const win=new E('window'), dt=class extends Date{static now(){return 17e11;}};
 const r=realm({document:doc,window:win,Date:dt,console:{error:(...a)=>errors.push(a),warn(){},log(){}},localStorage:{getItem(n){if(denied)throw Error('blocked');return store.get(n)??null;},setItem(n,v){if(denied)throw Error('blocked');store.set(n,v);}},performance:{now:()=>0},requestAnimationFrame(){},setInterval(){},setTimeout(){return 1;},clearTimeout(){}});
 return {r,store,doc,one,query,errors,contexts,click:s=>one(s).click(),mode(v){const e=one('#mode-select');e.value=v;e.fire('change');},key:(key,opts={})=>doc.fire('keydown',{key,code:key,preventDefault(){},target:doc,...opts})};
}
async function run(){
 const d=dom({},false),{r,one,click,store,doc}=d;
 const game=await r.start('src/game.js');const seed=game.createGame(1);seed.skills.Fishing=100;
 store.set(game.SAVE_KEY,game.save(seed));
 await r.start('src/main.js');A.ok(d.contexts.includes('webgl2'));A.match(one('#error').parent.markup,/WebGL/);
 A.match(one('#overlay').markup,/Continue adventure/);click('#welcome-help');A.match(one('#overlay').markup,/FIELD GUIDE/);click('#return-game');A.equal(one('#overlay').hidden,true);
 click('#pause');A.match(one('#overlay').markup,/Adventure paused/);A.equal(game.restore(store.get(game.SAVE_KEY)).skills.Fishing,100);
 const focus=one('#close-dialog');focus.focus();d.key('Tab',{shiftKey:true});A.equal(doc.activeElement,one('#pause-help'));d.key('Tab');A.equal(doc.activeElement,focus);
 click('#resume');A.equal(one('#overlay').hidden,true);
 click('#about');click('#reset');click('#cancel-reset');A.equal(game.restore(store.get(game.SAVE_KEY)).skills.Fishing,100);
 click('#about');click('#reset');click('#confirm-reset');A.equal(game.restore(store.get(game.SAVE_KEY)).skills.Fishing,0);
 click('[data-style="Defence"]');A.equal(game.restore(store.get(game.SAVE_KEY)).style,'Defence');
 d.key('r');doc.hidden=true;doc.fire('visibilitychange');A.match(one('#overlay').markup,/Adventure paused/);A.equal(game.restore(store.get(game.SAVE_KEY)).p.run,true);
 click('#resume');click('#sound');A.equal(one('#sound').textContent,'Sound on');click('#sound');A.equal(one('#sound').textContent,'Sound off');r.capture();
 const other=dom({},true);await other.r.start('src/main.js');other.click('#start');other.click('#pause');A.match(other.one('#save-status').textContent,/Storage unavailable/);A.equal(other.store.size,0);other.r.capture();
  const raw=structuredClone(maps);
 for(const snapshot of snaps)for(const [n,t] of Object.entries(snapshot)){const a=raw[n];for(const k of ['statementMap','fnMap','branchMap'])A.equal(JSON.stringify(a[k]),JSON.stringify(t[k]));for(const k of ['s','f'])for(const id of Object.keys(a[k]))a[k][id]+=t[k][id];for(const id of Object.keys(a.b))a.b[id]=a.b[id].map((v,j)=>v+t.b[id][j]);}
 fs.writeFileSync(path.join(process.cwd(),'fallback-raw.json'),JSON.stringify(raw),{flag:'wx'});console.log('Fallback interaction checks passed.');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
