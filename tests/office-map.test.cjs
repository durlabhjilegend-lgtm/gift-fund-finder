"use strict";
const assert=require("node:assert/strict");
const test=require("node:test");
const geo=require("../app/gift-geography");
const data=require("../app/data/snapshot.json");
require("../app/data/gift-streets");

test("Four sourced locations map 18 distinct snapshot funds, with five in the alternate list",()=>{
  const {locations,unlocated,total}=geo.districts(data);
  assert.equal(total,23);
  assert.deepEqual(locations.map(loc=>[loc.id,loc.funds.length]),[["flexone",8],["pragya",7],["signature",2],["accelerator",1]]);
  assert.equal(new Set([...locations.flatMap(loc=>loc.funds),...unlocated].map(f=>f.id)).size,total);
  const [west,south,east,north]=globalThis.GIFT_STREETS.bounds;
  for (const loc of locations) {
    assert.ok(loc.lon>west && loc.lon<east && loc.lat>south && loc.lat<north);
    assert.ok(loc.source);
  }
  assert.ok(globalThis.GIFT_STREETS.layers.street.length>30);
  assert.ok(globalThis.GIFT_STREETS.layers.building.length>20);
});

test("Matching a fund or office recomputes the selected cluster counts",()=>{
  const p=geo.districts(data,{query:"Pragya II",category:"Open-ended retail"});
  assert.equal(p.locations.length,1);
  assert.equal(p.locations[0].id,"pragya");
  assert.equal(p.locations[0].funds.length,5);
  assert.equal(geo.districts(data,{query:"FLEXONE"}).locations[0].funds.length,8);
});

test("Google Maps links use a matching building or an office query",()=>{
  const locations=geo.districts(data).locations;
  const direct=new URL(geo.mapsURL(locations[0]));
  assert.equal(direct.hostname,"www.google.com");
  assert.equal(direct.searchParams.get("api"),"1");
  assert.match(direct.searchParams.get("query"),/FLEXONE 15C2/);
  assert.ok(direct.searchParams.get("query_place_id"));
  const address=new URL(geo.mapsURL(locations[3]));
  assert.match(address.searchParams.get("query"),/Pragya Accelerator II 15B/);
  assert.equal(address.searchParams.has("query_place_id"),false);
});

test("Brief preserves disclosed fee basis and excludes unsourced values",()=>{
  const fund=data.funds.find(row=>row.id==="sp500");
  const brief=geo.sourceBrief(fund);
  assert.ok(brief.every(row=>row.sources.length && row.sources.every(id=>data.sources[id])));
  assert.match(brief[1].sentence,/USD 500.*0.35%.*including underlying ETF/);
  const modified=structuredClone(fund);
  delete modified.evidence.ter;
  assert.doesNotMatch(geo.sourceBrief(modified).map(row=>row.sentence).join(" "),/0.35%/);
});

test("Offline view bounds support mobile fit and geographic pan",()=>{
  const z=geo.fit(360,390);
  assert.ok(z>15 && z<17);
  assert.ok(geo.fit(800,530)>=z);
  const [lat,lon]=geo.unproject(...geo.project(23.16213,72.684143,z),z);
  assert.ok(Math.abs(lat-23.16213)<1e-8 && Math.abs(lon-72.684143)<1e-8);
  const bounded=geo.constrain([0,0],z,360,390,globalThis.GIFT_STREETS.bounds);
  assert.ok(bounded[0]>23.157 && bounded[1]>72.677);
});
