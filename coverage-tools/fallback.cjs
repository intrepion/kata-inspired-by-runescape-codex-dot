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
 function moduleOf(n){if(!m[n]){const s=n==='three'&&globals.TestRenderer
  ?'export * from "./three.module.js"; export const WebGLRenderer=globalThis.TestRenderer;'
  :n==='three'||n==='three.module.js'?thfiles['three.module.js'].toString():n==='three.core.js'?thfiles[n].toString():n==='src/style.css'?'':code[n]; A.equal(typeof s,'string',n);m[n]=new vm.SourceTextModule(s,{context:c,identifier:n});}return m[n];}
 return {async start(n){const e=moduleOf(n);if(e.status==='unlinked'){await e.link((ref,from)=>moduleOf(ref==='three'?ref:path.posix.normalize(path.posix.join(path.posix.dirname(from.identifier),ref))));await e.evaluate({timeout:10000});}return e.namespace;},capture:()=>{A.ok(c.__coverage__);snaps.push(c.__coverage__);}};
}
function dom(input={},denied=false,graphics={}){
 const all=[],store=new Map(Object.entries(input)),errors=[],contexts=[];let raf,time=0;
 class E{
 constructor(tag,a={},p=null){this.tag=tag;this.tagName=tag.toUpperCase();this.clientWidth=800;this.clientHeight=500;this.a=a;this.parent=p;this.hidden=Object.hasOwn(a,'hidden');this.open=false;this.dataset=Object.fromEntries(Object.entries(a).filter(([n])=>n.startsWith('data-')).map(([n,v])=>[n.slice(5),v]));this.style={};this.classList={toggle:()=>{},add:()=>{},remove:()=>{}};this.events={};}
 set innerHTML(text){this.markup=text;const descend=e=>{for(let p=e.parent;p;p=p.parent)if(p===this)return true;return false;};for(let i=all.length-1;i>=0;i--)if(descend(all[i]))all.splice(i,1);
  for(const m of text.matchAll(/<([a-z][a-z\d-]*)([^<>]*?)>/gi)){const a=Object.fromEntries([...m[2].matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map(m=>[m[1],m[2]??'']));all.push(new E(m[1],a,this));}
 }
 addEventListener(n,fn){(this.events[n]??=[]).push(fn);}
 fire(n,extra={}){for(const f of this.events[n]??[])f({target:this,...extra});}
 click(extra={}){this.onclick?.({target:this,preventDefault(){},...extra});this.fire('click',extra);} append(){} remove(){} setAttribute(n,v){this.a[n]=v;} focus(){doc.activeElement=this;} close(){this.open=false;} showModal(){this.open=true;} closest(s){return s.split(',').includes(this.tag)?this:null;}
 querySelector(sel){return query(sel,this)[0];} querySelectorAll(sel){return query(sel,this);} getContext(n){contexts.push(n);return null;}
 }
 function query(sel,parent){if(sel==='button:not(:disabled),a')return all.filter(e=>e.parent===parent&&(e.tag==='a'||e.tag==='button'&&!Object.hasOwn(e.a,'disabled')));return all.filter(e=>{if(parent&&e.parent!==parent&&sel!=='.modal-close')return false; if(sel.startsWith('#'))return e.a.id===sel.slice(1);if(sel.startsWith('.'))return (e.a.class??'').split(' ').includes(sel.slice(1));const m=sel.match(/^\[([\w-]+)(?:="([^"]+)")?\]$/);A.ok(m,sel);return Object.hasOwn(e.a,m[1])&&(m[2]===undefined||e.a[m[1]]===m[2]);});}
 const doc=new E('document');doc.innerHTML=read('index.html');const one=sel=>{const e=query(sel)[0];A.ok(e,sel);return e;};
 Object.assign(doc,{querySelector:sel=>query(sel)[0],querySelectorAll:query,getElementById:n=>query('#'+n)[0],createElement:t=>t==='canvas'&&graphics.__makeCanvas?graphics.__makeCanvas():new E(t),createElementNS:(_ns,t)=>new E(t)});
 const win=new E('window'), dt=class extends Date{static now(){return 17e11;}};
 const r=realm({document:doc,window:win,Date:dt,console:{error:(...a)=>errors.push(a),warn(){},log(){}},localStorage:{getItem(n){if(denied)throw Error('blocked');return store.get(n)??null;},setItem(n,v){if(denied)throw Error('blocked');store.set(n,v);}},performance:{now:()=>time},requestAnimationFrame(fn){raf=fn;},setInterval(){},setTimeout(){return 1;},clearTimeout(){},...graphics});
 return {r,store,doc,one,query,errors,contexts,click:(s,extra)=>one(s).click(extra),frames(n){for(let i=0;i<n;i++)raf(time+=100);},mode(v){const e=one('#mode-select');e.value=v;e.fire('change');},key:(key,opts={})=>doc.fire('keydown',{key,code:key,preventDefault(){},target:doc,...opts})};
}
function recordingRenderer(){
 const listeners=new Map(),attrs=new Map(),sprites=[];
 const canvas={
  style:{},getBoundingClientRect:()=>({left:0,top:0,width:800,height:500}),
  setAttribute:(k,v)=>attrs.set(k,v),addEventListener:(k,v)=>listeners.set(k,v),
 };
 let renderer,resize,resizeObserverDisconnected=false;
 class TestRenderer {
  constructor(){this.domElement=canvas;this.shadowMap={};renderer=this;}
  setPixelRatio(ratio){this.pixelRatio=ratio;}
  setClearColor(){}
  setSize(w,h){this.size=[w,h];}
  render(scene,camera){
   scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
   this.scene=scene;this.camera=camera;
  }
  dispose(){this.disposed=true;}
 }
 class ResizeObserver {
  constructor(callback){resize=callback;}
  observe(){}
  disconnect(){resizeObserverDisconnected=true;}
 }
 const label={beginPath(){},arc(){},roundRect(){},fill(){},stroke(){},fillText(text){sprites.push(text);}};
 const __makeCanvas=()=>({getContext(type){A.equal(type,'2d');return label;}});
 const graphics={TestRenderer,ResizeObserver,devicePixelRatio:3,__makeCanvas};
 const project=point=>{
  const p=point.project(renderer.camera);
  return {clientX:(p.x+1)*400,clientY:(1-p.y)*250};
 };
 const aimedAt=mesh=>project(mesh.getWorldPosition(mesh.position.clone()));
 const ground=(x,z)=>project(renderer.camera.position.clone().set(x,0,z));
 return {graphics,canvas,attrs,sprites,aimedAt,ground,resize:()=>resize(),current:()=>renderer,
   observerDisconnected:()=>resizeObserverDisconnected,emit:(name,event)=>listeners.get(name)(event)};
}
async function exerciseScene(){
 const model=recordingRenderer();
 const {graphics,canvas,attrs,sprites,aimedAt,emit}=model;
 const r=realm({...graphics,document:{createElement(tag){A.equal(tag,'canvas');return graphics.__makeCanvas();}}});
 const {createGame,NODES}=await r.start('src/game.js');
 const {createScene}=await r.start('src/scene.js');
 const clicked=[],hovered=[], host={clientWidth:800,clientHeight:500,append(c){A.strictEqual(c,canvas);}};
 const world=createScene(host,p=>clicked.push(p),h=>hovered.push(h));
 const renderer=model.current();
 A.equal(renderer.pixelRatio,2);
 A.equal(attrs.get('role'),'img');
 const state=createGame(20), rat=NODES.find(n=>n.id==='rat1');
 world.frame(state,0.016,1);
 const root=renderer.scene;
 const permanentSprites=root.children.filter(o=>o.isSprite).length;
 sprites.length=0;
 const ratParts=[];
 root.traverse(o=>{if(o.userData.nodeId==='rat1')ratParts.push(o);});
 A.ok(ratParts.length>0);
 const target=aimedAt(ratParts[0]);
 emit('pointermove',target);A.equal(hovered.at(-1),'rat1');
 A.equal(canvas.style.cursor,'pointer');
 emit('click',target);A.equal(clicked.at(-1).id,'rat1');
 emit('pointerleave');A.equal(hovered.at(-1),null);
 let wheelHandled=false;
 emit('wheel',{deltaY:100,preventDefault(){wheelHandled=true;}});
 A.equal(wheelHandled,true);
 host.clientWidth=650;model.resize();
 A.deepEqual(renderer.size,[650,500]);
 const hitData=[{kind:'hit',text:'3',x:rat.x,y:rat.y},{kind:'hurt',text:'0',x:state.p.x,y:state.p.y}];
 state.selected='rat1';
 state.action={id:'rat1',wait:0};
 state.fire={x:state.p.x,y:state.p.y,until:20};
 state.loot={x:rat.x,y:rat.y,items:[{id:'bones',qty:1}]};
 state.tick++;
 state.events=hitData;
 world.frame(state,0.016,2);
 A.deepEqual(sprites,['3','0']);
 A.equal(root.children.filter(o=>o.isSprite).length,permanentSprites+2);
 world.frame(state,0.016,2.1);
 A.equal(root.children.filter(o=>o.isSprite).length,permanentSprites+2,'same tick does not duplicate combat text');
 state.nodes.rat1.respawn=20;
 state.fire.until=state.tick;
 state.loot=null;state.selected='missing';state.action=null;
 world.frame(state,0.016,4);
 A.equal(root.children.filter(o=>o.isSprite).length,permanentSprites);
 A.equal(ratParts[0].visible,false);
 const empty={clientX:30,clientY:45};
 emit('pointermove',empty);A.equal(hovered.at(-1),null);
 A.equal(canvas.style.cursor,'crosshair');
 emit('click',empty);
 A.equal(typeof clicked.at(-1).x,'number');
 A.equal(typeof clicked.at(-1).y,'number');
 world.dispose();
 A.equal(renderer.disposed,true);
 A.equal(model.observerDisconnected(),true);
 r.capture();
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
 click('#resume');click('#help');click('#return-game');A.equal(one('#overlay').hidden,true);click('#sound');A.equal(one('#sound').textContent,'Sound on');click('#sound');A.equal(one('#sound').textContent,'Sound off');r.capture();
 const other=dom({},true);await other.r.start('src/main.js');
 other.click('#pause');A.match(other.one('#overlay').markup,/Enter the valley/);
 other.click('[data-node="guide"]');A.equal(other.one('#activity').dataset.action,'');
 other.click('[data-item-id="axe"]');A.equal(other.query('[data-item-id="axe"]').length,1);
 other.click('#start');other.click('#pause');A.match(other.one('#save-status').textContent,/Storage unavailable/);A.equal(other.store.size,0);other.r.capture();
 const worldFixture=recordingRenderer();
 const work=dom({},false,worldFixture.graphics),{r:travel,store:progress,one:find,click:use,frames}=work;
 const engine=await travel.start('src/game.js');
 const fixture=engine.createGame(45);
 fixture.p.x=18;fixture.p.y=22;
 fixture.logs.push('Journal: <oak> & "river"');
 fixture.skills.Attack=engine.XP[98];fixture.skills.Strength=engine.XP[98];fixture.skills.Cooking=engine.XP[98];
 for(const id of ['logs','raw','shield','shrimp'])engine.add(fixture,id);
 progress.set(engine.SAVE_KEY,engine.save(fixture));
 await travel.start('src/main.js');
 A.match(find('#log-lines').markup,/&lt;oak&gt; &amp; &quot;river&quot;/);
 frames(1);
 const locateRat=()=>worldFixture.current().scene.children.find(o=>o.userData.nodeId==='rat1');
 A.ok(locateRat());
 const initialSelection=find('#selected').markup;
 worldFixture.emit('click',worldFixture.aimedAt(locateRat()));
 A.equal(find('#selected').markup,initialSelection,'welcome dialog blocks world interaction');
 use('#close-dialog');
 A.equal(find('#overlay').hidden,true);
 use('#campfire');A.equal(find('#activity').dataset.action,'','no campfire means no cooking action');
 use('[data-item-id="shield"]');
 A.equal(find('#shield').textContent,'Wooden shield');
 use('[data-item-id="shrimp"]',{shiftKey:true});
 A.equal(work.query('[data-item-id="shrimp"]').length,0);
 A.match(find('#log-lines').markup,/drop shrimps/i);
 use('[data-tab="skills"]');
 A.match(find('#tab-body').markup,/next level maximum/);
 use('[data-tab="pack"]');
 use('[data-item-id="logs"]');
 A.equal(find('#campfire').hidden,false);
 worldFixture.emit('click',worldFixture.ground(16,20));
 A.match(find('#activity').textContent,/Walking/);
 for(let i=0;i<120&&/Walking/.test(find('#activity').textContent);i++)frames(1);
 A.equal(find('#activity').dataset.x,16);
 A.equal(find('#activity').dataset.y,20);
 use('#campfire');
 for(let i=0;i<120&&!work.query('[data-item-id="shrimp"]').length;i++)frames(1);
 A.match(find('#log-lines').markup,/successfully cook some shrimps/);
 A.equal(work.query('[data-item-id="shrimp"]').length,1);
 use('#stop');
 const aimed=worldFixture.aimedAt(locateRat());
 worldFixture.emit('pointermove',aimed);
 A.match(find('#hover').textContent,/Attack · Giant rat/);
 worldFixture.emit('click',aimed);
 use('#interact-selected');
 A.match(find('#target-health').textContent,/Health: 5/);
 for(let i=0;i<480&&find('#loot').hidden;i++)frames(1);
 A.equal(find('#loot').hidden,false);
 A.match(find('#target-health').textContent,/Defeated/);
 use('#loot');
 A.equal(work.query('[data-item-id="bones"]').length,1);
 A.equal(find('#loot').hidden,true);
 use('[data-node="bank"]');
 for(let i=0;i<480&&find('#overlay').hidden;i++)frames(1);
 A.match(find('#overlay').markup,/Valley bank/);
 use('#deposit-all');
 A.match(find('#overlay').markup,/Backpack empty/);
 A.ok(engine.count(engine.restore(progress.get(engine.SAVE_KEY)),'bones','bank')>0);
 use('#close-dialog');use('[data-node="guide"]');
 find('[data-node="guide"]').focus();
 work.key(' ',{code:'Space'});
 A.equal(find('#activity').dataset.action,'guide','Space on a focused button stays reserved for that button');
 work.doc.activeElement=work.doc;
 work.key(' ',{code:'Space'});
 A.equal(find('#activity').dataset.action,'');
 work.doc.hidden=false;work.doc.fire('visibilitychange');
 A.equal(find('#overlay').hidden,true,'becoming visible does not open the pause overlay');
 const openGuide=find('[data-node="guide"]');
 openGuide.click();
 for(let i=0;i<300&&find('#overlay').hidden;i++)frames(1);
 A.match(find('#overlay').markup,/Warden Elowen/);
 find('#close-dialog').focus();
 work.key('Tab');
 A.equal(work.doc.activeElement,find('#close-dialog'),'Tab is not trapped until the last control');
 use('#close-dialog');
 work.doc.hidden=true;work.doc.fire('visibilitychange');
 A.match(find('#overlay').markup,/Adventure paused/);
 A.deepEqual(work.errors,[]);
 travel.capture();
 for(const [x,y,region] of [[8,14,'The western woods'],[30,14,'The lowlands']]){
  const regional=dom();
  const model=await regional.r.start('src/game.js');
  const explorer=model.createGame(2);
  explorer.p.x=x;explorer.p.y=y;
  explorer.logs=[];
  regional.store.set(model.SAVE_KEY,model.save(explorer));
  await regional.r.start('src/main.js');
  regional.click('#start');
  A.equal(regional.one('#region').textContent,region);
  A.equal(regional.one('#log-lines').markup??'','');
  if(x<10){
   regional.click('[data-node="bank"]');
   for(let i=0;i<320&&regional.one('#overlay').hidden;i++)regional.frames(1);
   A.match(regional.one('#overlay').markup,/Valley bank/);
   A.equal(model.restore(regional.store.get(model.SAVE_KEY)).logs.length,0);
  }
  regional.r.capture();
 }
  await exerciseScene();
  const raw=structuredClone(maps);
 for(const snapshot of snaps)for(const [n,t] of Object.entries(snapshot)){const a=raw[n];for(const k of ['statementMap','fnMap','branchMap'])A.equal(JSON.stringify(a[k]),JSON.stringify(t[k]));for(const k of ['s','f'])for(const id of Object.keys(a[k]))a[k][id]+=t[k][id];for(const id of Object.keys(a.b))a.b[id]=a.b[id].map((v,j)=>v+t.b[id][j]);}
 fs.writeFileSync(path.join(process.cwd(),'fallback-raw.json'),JSON.stringify(raw),{flag:'wx'});console.log('Fallback interaction checks passed.');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
