"use strict";

(async () => {
  const by=selector=>document.querySelector(selector);
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function until(condition) {
    for(let tries=0;tries<100;tries++) {
      if(condition()) return;
      await delay(30);
    }
    throw Error("Timed out waiting for browser state");
  }
  const outcomes=[];
  const check=(condition,label)=>{
    if(!condition) throw Error(label);
    outcomes.push(label);
  };
  const marker=id=>by('#map-markers [data-building="'+id+'"]');
  const tile=()=>by("#map-view img:not([hidden])");
  const control=action=>by('[data-map="'+action+'"]').click();
  const result=by("#result");
  try {
    const canvas=by("#street-map");
    const colors=new Set();
    const pixels=canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data;
    for(let i=0;i<pixels.length;i+=96) colors.add(pixels.slice(i,i+3).join());
    check(colors.size>16,"offline canvas renders actual roads and buildings before any tile request");
    check(tileFixture.requests.length===0,"offline district map renders without remote tiles");
    check(document.querySelectorAll("#map-markers .marker").length===4,"four clickable building locations are visible");
    check(marker("pragya").textContent.includes("7"),"Pragya II displays its seven linked funds");
    const initialPosition=[marker("pragya").style.left,marker("pragya").style.top].join(",");
    marker("flexone").click();
    check(by("#office-results h2").textContent==="FLEXONE" && document.querySelectorAll("#office-results [data-fund]").length===8,"clicking FLEXONE shows eight fund names");
    check(marker("flexone").getAttribute("aria-pressed")==="true","building marker remains selected");
    by('[data-fund="hdfc-dev"]').click();
    check(by("#district-fund-detail h3").textContent.includes("Developed Markets Equity"),"selecting a fund opens the matching brief");
    check(by(".district-terms").textContent.includes("$5,000") && by(".district-terms .citation"),"key terms display with their evidence");
    check(by('a[href="#fund/hdfc-dev"]'),"the full profile uses the existing fund ID");
    check([...document.querySelectorAll("#district-fund-detail a")].some(a=>new URL(a.href).searchParams.has("query_place_id")),"Google Maps link resolves the selected building query");
    await until(()=>!by("#ai-office-brief")?.hidden);
    by("#ai-office-brief").click();
    await until(()=>by("#ai-office-text").textContent.trim());
    check(by("#ai-office-status").textContent.includes("On-device") && by("#ai-office-text").textContent.includes("MSCI"),"AI summary path uses the selected fund's cited facts");
    check(!/5,000|0.50%|0.06%/.test(summaryFixture.input),"fee and minimum values stay in the sourced brief");
    summaryFixture.answer="The fund charges a 9% fee.";
    by('[data-fund="hdfc-em"]').click();
    await until(()=>!by("#ai-office-brief")?.hidden);
    by("#ai-office-brief").click();
    await until(()=>by("#ai-office-status").textContent.includes("unavailable"));
    check(!by("#ai-office-text").textContent && by(".district-brief li"),"unsupported AI fee text falls back to the sourced brief");
    summaryFixture.answer=null;
    by("[data-back]").click();
    check(by("#office-results h2").textContent==="Buildings","back returns to the building directory");

    const search=by("#office-filter");
    search.value="DSP";
    search.dispatchEvent(new Event("input"));
    check(marker("pragya")?.textContent.includes("1") && !marker("flexone"),"search updates both marker coverage and count");
    const category=by("#office-cat");
    category.value="Announced product";
    category.dispatchEvent(new Event("change"));
    check(!by("#map-markers .marker") && by("#office-results").textContent.includes("No matching"),"category and search combine");
    category.value="";
    search.value="";
    search.dispatchEvent(new Event("input"));
    check(document.querySelectorAll("#map-markers .marker").length===4,"clearing filters restores all markers");

    control("tiles");
    await until(()=>tile()?.naturalWidth===256 && tileFixture.active===0);
    check(by("#map-attrib").textContent.includes("CARTO"),"optional live tiles retain attribution and render above the bundled map");
    check(tileFixture.requests.every(url=>url.pathname.startsWith("/light_all/") && url.searchParams.get("key")==="browser-fixture-key"),"configured requests use the correct Positron URL");
    check([marker("pragya").style.left,marker("pragya").style.top].join(",")===initialPosition,"live tiles preserve the same marker position");
    const count=tileFixture.requests.length;
    const image=tile();
    marker("pragya").click();
    await delay(220);
    check(tileFixture.requests.length===count && tile()===image,"selecting a cluster reuses visible tiles");
    const map=by("#map-view");
    map.setPointerCapture=()=>{};
    map.dispatchEvent(new PointerEvent("pointerdown",{pointerId:1,clientX:150,clientY:130,bubbles:true,pointerType:"mouse"}));
    map.dispatchEvent(new PointerEvent("pointerup",{pointerId:1,clientX:175,clientY:146,bubbles:true,pointerType:"mouse"}));
    check([marker("pragya").style.left,marker("pragya").style.top].join(",")!==initialPosition,"drag pans the geographic map");
    control("reset");
    check([marker("pragya").style.left,marker("pragya").style.top].join(",")===initialPosition,"recenter restores map and building coordinates");
    control("in");control("in");control("out");
    await until(()=>tileFixture.active===0 && tileFixture.requests.some(url=>url.pathname.startsWith("/light_all/16/") || url.pathname.startsWith("/light_all/17/")));
    check(tileFixture.peak<=4,"four tile requests at most were in flight");
    const mapMode=by("#map-mode");
    mapMode.click();
    check(map.hidden && by("#office-results a"),"list mode retains office actions");
    mapMode.click();
    await until(()=>tile()?.naturalWidth===256 && tileFixture.active===0);
    check(!map.hidden && marker("pragya"),"map mode restores the street layer and building pin");

    tileFixture.fail=true;
    control("in");control("in");control("in");
    await until(()=>by(".map-status").textContent.includes("unavailable"));
    check(!tile() && canvas.width>0 && marker("pragya"),"tile error leaves the offline street map and marker visible");
    const afterFailure=tileFixture.requests.length;
    await delay(300);
    check(tileFixture.requests.length===afterFailure,"failed provider does not auto-retry");

    result.textContent="PASS · "+outcomes.length+" Chromium assertions";
    result.title=outcomes.join("\n");
    document.title=result.textContent;
  } catch(error) {
    result.textContent="FAIL after "+outcomes.length+" assertions · "+error.message;
    document.title=result.textContent;
    console.error(error);
  }
})();
