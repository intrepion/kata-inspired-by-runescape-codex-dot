import test from 'node:test';import assert from 'node:assert/strict';import * as g from '../src/game.ts';
test('shop refuses unaffordable purchase atomically, then sells logs to fund it',()=>{
 const s=g.createGame(1);s.dialog='shop';
 const before=structuredClone(s.inventory);assert.equal(g.trade(s,'shield'),false);assert.deepEqual(s.inventory,before);
 assert.equal(g.trade(s,'oak',false),false);
 assert.ok(g.add(s,'logs'));assert.ok(g.trade(s,'logs',false));assert.equal(g.count(s,'coins'),27);
 assert.ok(g.trade(s,'pickaxe'));assert.equal(g.count(s,'coins'),7);assert.equal(g.count(s,'pickaxe'),2);
});
test('sold zero-value burnt shrimp frees one spot without fabricating coins',()=>{
 const s=g.createGame(1);s.dialog='shop';assert.ok(g.add(s,'burnt'));
 while(g.add(s,'logs')){};const before=g.count(s,'coins');assert.equal(g.trade(s,'hammer'),false);
 assert.ok(g.trade(s,'burnt',false));assert.equal(g.count(s,'burnt'),0);assert.equal(g.count(s,'coins'),before);
 assert.ok(g.trade(s,'hammer'));assert.equal(g.count(s,'coins'),before-2);
});

test('saved adventure rejects malformed equipment, experience and inventory',()=>{
 const invalid=[
  ['wrong version',s=>{s.version=2}],
  ['no bank',s=>{s.bank=null}],
  ['too many slots',s=>{s.inventory=Array.from({length:29},()=>({id:'logs',qty:1}))}],
  ['impossible skill',s=>{s.skills.Cooking=200000001}],
  ['unknown item',s=>{s.inventory[0].id='not-an-item'}],
  ['stacked tool',s=>{s.inventory[0].qty=2}],
  ['outside the map',s=>{s.p.x=-1}],
  ['invalid weapon',s=>{s.equipment.weapon='logs'}],
  ['invalid shield',s=>{s.equipment.shield='coins'}],
  ['seed overflow',s=>{s.seed=4294967296}],
  ['negative crafted count',s=>{s.crafted=-1}],
 ];
 for(const [label,edit] of invalid){const s=g.createGame(7);edit(s);assert.equal(g.restore(JSON.stringify(s)),null,label);}
 assert.equal(g.restore('{'),null);
});
test('a restored campfire lasts only within its saved tick window',()=>{
 const s=g.createGame(7);s.tick=50;s.p.hp=99;s.p.energy=-8;s.p.prayer=-8;
 s.fire={x:s.p.x,y:s.p.y,until:100};
 s.logs=['A remembered line',7];s.savedAt='2026-11-06T12:00:00Z';
 const good=g.restore(JSON.stringify(s));assert.ok(good);
 assert.deepEqual(good.fire,s.fire);
 assert.deepEqual(good.logs,['A remembered line']);
 assert.equal(good.savedAt,s.savedAt);
 assert.deepEqual([good.p.hp,good.p.energy,good.p.prayer],[10,0,0]);
 for(const until of [50,151]){s.fire.until=until;assert.equal(g.restore(JSON.stringify(s))?.fire,undefined);}
});
