"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { selectProvider, visibleTiles } = require("../app/basemap");
const deployment = require("../vercel.json");

test("Positron URLs are HTTPS, key-encoded and compatible with the deploy policy", () => {
  const provider = selectProvider({cartoKey:" public+test=/ "});
  assert.equal(provider.available,true);
  const url = new URL(provider.tileURL({z:16,x:46000,y:28000}));
  assert.equal(url.origin,"https://basemaps.cartocdn.com");
  assert.equal(url.pathname,"/light_all/16/46000/28000.png");
  assert.equal(url.searchParams.get("key"),"public+test=/");
  const policy = deployment.headers[0].headers.find(h=>h.key==="Content-Security-Policy").value;
  assert.ok(policy.split(";").find(x=>x.trim().startsWith("img-src ")).includes(url.origin));
  assert.ok(!policy.includes("tile.openstreetmap.org"));
  assert.equal(deployment.outputDirectory,"app");
  assert.equal(deployment.buildCommand,"node scripts/configure-basemap.cjs");
});

test("Grid, missing key and unknown provider never construct tile URLs", () => {
  for (const settings of [undefined,{cartoKey:" "},{provider:"grid",cartoKey:"fixture"},{provider:"bad",cartoKey:"fixture"}]) {
    const provider = selectProvider(settings);
    assert.equal(provider.available,false);
    assert.equal(provider.tileURL,undefined);
  }
});

test("Requests only intersecting tiles, with exact bounds and valid XYZ coordinates", () => {
  const tiles = visibleTiles({left:256,top:256,width:256,height:256,zoom:3});
  assert.deepEqual(tiles.map(t=>t.id),["3/1/1"]);
  const edge = visibleTiles({left:-5,top:2000,width:360,height:200,zoom:3});
  assert.deepEqual(edge.map(t=>t.id).sort(),["3/0/7","3/1/7"]);
  assert.deepEqual(visibleTiles({left:1,top:1,width:0,height:1,zoom:3}),[]);
});

test("Large viewports request at most 20 unique center-first tiles", () => {
  const tiles = visibleTiles({left:0,top:0,width:8192,height:8192,zoom:8});
  assert.equal(tiles.length,20);
  assert.equal(new Set(tiles.map(t=>t.id)).size,20);
  assert.equal(tiles[0].distance,.5);
});
