import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { launch } from "./browser-harness.mjs";
const app=await launch({width:1280,height:900});
const {page,baseUrl,context,errors}=app;
try {
  const own=new URL(baseUrl).origin;
  await context.route("**/*",route=>new URL(route.request().url()).origin===own?route.continue():route.abort());
  await page.clock.setFixedTime(new Date("2026-11-06T12:00:00Z"));
  await page.goto(baseUrl,{waitUntil:"networkidle"});
  await page.locator("#world canvas").waitFor({state:"visible"});
  assert.equal(await page.locator("#world canvas").evaluate(c=>Boolean(c.getContext("webgl2"))),true);
  assert.equal(await page.locator(".arcade").getAttribute("href"),"https://intrepion.github.io/");
  const click=s=>page.locator(s).click();
  const act=id=>click('[data-node="'+id+'"]');
  async function dialog(id){await act(id);await page.locator(".dialog").waitFor({state:"visible",timeout:30000});}
  async function log(pattern){await page.waitForFunction(p=>new RegExp(p).test(document.querySelector("#log-lines").textContent),pattern,{timeout:30000});}
  const esc=()=>page.keyboard.press("Escape");
  await click("#start");await dialog("guide");
  for(const id of ["forge","hearth","watch"]) await click('[data-quest="'+id+'"]');
  assert.equal(await page.locator('[data-quest="forge"]').textContent(),"Complete quest");
  await esc();await click("#run");
  await act("copper1");await log("You receive copper ore");
  assert.equal(await page.locator('[data-item-id="copper"]').count(),1);
  await act("tin1");await log("You receive tin ore");
  await act("furnace");await log("You smelt a bronze bar");
  assert.equal(await page.locator('[data-item-id="bar"]').count(),1);
  await act("anvil");await log("You forge a bronze dagger");
  assert.equal(await page.locator('[data-item-id="dagger"]').count(),1);
  await dialog("guide");await click('[data-quest="forge"]');
  assert.match(await page.locator('[data-quest="forge"]').textContent(),/^Completed/);
  await esc();await dialog("bank");await click('[data-deposit="axe"]');
  assert.equal(await page.locator('[data-item-id="axe"]').count(),0);
  await click('[data-withdraw="axe"]');assert.equal(await page.locator('[data-item-id="axe"]').count(),1);
  await esc();await dialog("shop");await click('[data-buy="sword"]');await esc();await click('[data-item-id="sword"]');
  assert.equal(await page.locator("#weapon").textContent(),"Bronze sword");
  await click('[data-tab="skills"]');assert.match(await page.locator("#tab-body").textContent(),/Smithing/);
  await click('[data-tab="pack"]');assert.deepEqual(errors,[]);
  const coverage=await page.evaluate(()=>globalThis.__coverage__);
  assert.deepEqual(Object.keys(coverage).sort(),["src/game.ts","src/main.ts","src/scene.ts"]);
  writeFileSync("browser.json",JSON.stringify(coverage),{flag:"wx"});
  console.log("Desktop WebGL quest, smithing, banking, trade, equipment and tabs passed.");
} finally {await app.close();}
