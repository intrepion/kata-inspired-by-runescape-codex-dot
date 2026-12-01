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
