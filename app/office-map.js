
"use strict";

function fundMap() {
  const categories=[...new Set(data.funds.map(f=>f.fields.category))].sort();
  return pageHead("GIFT City fund map","Choose a building to see its funds and open a sourced fund brief.")
    + `<section class="card district-card">
      <div class="district-tools">
        <label class="search">Search funds or buildings<input id="office-filter" type="search" maxlength="100" placeholder="e.g. HDFC or FLEXONE"></label>
        <label>Category<select id="office-cat">${options([["","All categories"],...categories.map(x=>[x,x])],"")}</select></label>
        <button class="btn secondary" id="map-mode" type="button" aria-pressed="false">List view</button>
      </div>
      <div class="district-layout">
        <div id="map-view" tabindex="0" role="region" aria-label="GIFT City street map with fund clusters">
          <canvas id="street-map" aria-hidden="true"></canvas><div id="map-tiles" aria-hidden="true"></div>
          <div id="map-markers"></div><div class="map-controls"></div>
          <div class="map-north" aria-label="North is up">↑<span>N</span></div>
          <div class="map-scale" aria-hidden="true">100 m</div>
          <div class="map-caption" id="map-attrib"></div>
          <div class="map-status" role="status"></div>
        </div>
        <aside id="office-results" class="district-panel" aria-label="Building and fund details"></aside>
      </div></section>`;
}

function initMap() {
  const geo=globalThis.GiftGeography;
  const streets=globalThis.GIFT_STREETS;
  const box=document.querySelector("#map-view");
  const sidebar=document.querySelector("#office-results");
  const search=document.querySelector("#office-filter");
  const category=document.querySelector("#office-cat");
  const toggle=document.querySelector("#map-mode");
  const canvas=box.querySelector("#street-map");
  const markerLayer=box.querySelector("#map-markers");
  const controls=box.querySelector(".map-controls");
  const scale=box.querySelector(".map-scale");
  const credit=box.querySelector("#map-attrib");
  const status=box.querySelector(".map-status");
  const provider=globalThis.GiftBasemap.selectProvider(globalThis.GIFT_BASEMAP_CONFIG);
  const summaries=new Map();
  let center=[...geo.initial.center], zoom=null, districtId="", fundId="", list=false, live=false;
  let dragStart=null, generation=null, changedViewport=false;
  const raster=new globalThis.GiftBasemap.RasterLayer(box.querySelector("#map-tiles"),provider,()=>{
    live=false;
    status.textContent="Live tiles are unavailable. Showing the bundled street map.";
    drawMap();
  });

  function mapLink(location, office) {
    return `<a class="btn secondary" href="${esc(geo.mapsURL(location,office))}" target="_blank" rel="noopener noreferrer">Open in Google Maps ↗</a>`;
  }

  function marker(location, x, y) {
    return `<button class="marker marker-${location.labelSide}" type="button" style="left:${x}px;top:${y}px"
      data-building="${location.id}" aria-pressed="${location.id===districtId}" title="${esc(location.precision)}"
      aria-label="${esc(location.title)} · ${location.funds.length} ${location.funds.length===1?"fund":"funds"}"><span class="marker-number">${location.funds.length}</span>
      <span class="marker-label">${esc(location.title)}</span></button>`;
  }

  function drawMap() {
    box.hidden=list;
    if (list) {
      raster.clear();
      return;
    }
    const width=box.clientWidth, height=box.clientHeight;
    const fit=geo.fit(width,height);
    if (!changedViewport) { zoom=fit; center=[...geo.initial.center]; }
    center=geo.constrain(center,zoom,width,height,streets.bounds);
    const [cx,cy]=geo.project(...center,zoom);
    const left=cx-width/2, top=cy-height/2;
    geo.renderStreetMap(canvas,streets,{width,height,left,top,zoom});
    if (live) {
      const z=Math.floor(zoom), ratio=2**(z-zoom);
      const [x,y]=geo.project(...center,z);
      const tiles=box.querySelector("#map-tiles");
      tiles.style.transform=`scale(${1/ratio})`;
      raster.update({left:x-width*ratio/2,top:y-height*ratio/2,width:width*ratio,height:height*ratio,zoom:z});
    } else raster.clear();
    markerLayer.innerHTML=filtered().locations.map(location=>{
      const [x,y]=geo.project(location.lat,location.lon,zoom);
      const px=x-left, py=y-top;
      return px>=10 && px<=width-10 && py>=10 && py<=height-10 ? marker(location,px,py) : "";
    }).join("");
    scale.style.width=(100*256*2**zoom/(40075016.69*Math.cos(center[0]*Math.PI/180)))+"px";
    credit.innerHTML=`<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>
      ${live?' · <a href="https://carto.com/attribution/" target="_blank" rel="noopener noreferrer">© CARTO</a>':""}`;
    controls.querySelector('[data-map="tiles"]')?.setAttribute("aria-pressed",String(live));
  }

  function locationSource(location) {
    return location.source==="filing" ? sourceLink("pragya","Building coordinate filing")
      : `<a class="citation" href="${esc(location.source)}" target="_blank" rel="noopener noreferrer">Building position source ↗</a>`;
  }

  const filtered=()=>geo.districts(data,{query:search.value,category:category.value});
  const districtButtons=locations=>locations.map(location=>`<button type="button" class="district-row${location.id===districtId?" current":""}"
    data-building="${location.id}" aria-pressed="${location.id===districtId}"><span><strong>${esc(location.title)}</strong>
    <small>Block ${esc(location.block)} · ${location.officeCount} ${location.officeCount===1?"fund manager":"fund managers"}</small></span>
    <span class="district-count">${location.funds.length}<span aria-hidden="true"> ↗</span></span></button>`).join("");
  const fundButtons=funds=>funds.map(fund=>`<button type="button" class="district-row${fund.id===fundId?" current":""}"
    data-fund="${fund.id}" aria-pressed="${fund.id===fundId}"><span><strong>${esc(fund.fields.name)}</strong>
    <small>${esc(fund.fields.category)} · ${esc(data.entities[fund.fme].name)}</small></span><span aria-hidden="true">›</span></button>`).join("");

  function brief(fund,location) {
    const office=data.entities[fund.fme];
    const facts=geo.sourceBrief(fund);
    const canSummarize=facts.some(line=>line.kind==="strategy" || line.kind==="risk");
    const rendered=facts.map(row=>`<li>${esc(row.sentence)} <span class="brief-source">${row.sources.map(id=>sourceLink(id,"Source")).join(" ")}</span></li>`).join("");
    const specs=["category","minimum","ter","lock_months","resident"].map(key=>{
      if (fund.fields[key]==null) return "";
      return `<div><dt>${e.fields[key]}</dt><dd>${value(fund,key)}${evidence(fund,key)}</dd></div>`;
    }).join("");
    const summary=summaries.get(fund.id);
    return `<section class="district-detail" id="district-fund-detail" tabindex="-1">
      <p class="small">${esc(office.name)}</p><h3>${esc(fund.fields.name)}</h3>
      <dl class="district-terms">${specs}</dl>
      <div class="district-brief">
        <h4>Fund brief</h4>
        ${rendered ? `<ul>${rendered}</ul>` : '<p class="small">No sourced brief is available for this fund.</p>'}
        ${canSummarize ? `<button type="button" class="btn secondary" id="ai-office-brief" data-summarize="${fund.id}" hidden>Summarize with AI</button>
        <p class="small live-summary" id="ai-office-status" role="status">${summary ? "On-device AI summary" : ""}</p>
        <p class="ai-result" id="ai-office-text">${summary ? esc(summary) : ""}</p>` : ""}
      </div>
      <div class="actions"><a class="btn" href="#fund/${fund.id}">View full fund profile →</a>${mapLink(location,office)}</div>
    </section>`;
  }

  function showPanel(focusSelector) {
    const {locations,unlocated,total}=filtered();
    const location=locations.find(row=>row.id===districtId);
    if (!location && districtId!=="unlocated") districtId="";
    const funds=location?.funds || (districtId==="unlocated" ? unlocated : []);
    const chosen=funds.find(fund=>fund.id===fundId);
    if (!chosen) fundId="";
    if (!total) {
      sidebar.innerHTML=`<h2>Locations</h2>${empty("No matching funds. Try a different name or category.")}`;
      return;
    }
    if (!districtId) {
      sidebar.innerHTML=`<div class="district-panel-title"><h2>Buildings</h2><p class="small">${locations.length} mapped · ${total-unlocated.length} funds at mapped buildings</p></div>
        <div class="district-rows">${districtButtons(locations)}
        ${unlocated.length ? `<button class="district-row" type="button" data-building="unlocated"><span>Offices without a mapped pin</span><span class="district-count">${unlocated.length}</span></button>` : ""}</div>`;
    } else {
      sidebar.innerHTML=`<button class="district-back" type="button" data-back>← All buildings</button>
        <div class="district-panel-title"><h2>${esc(location?.title || "Offices without a mapped pin")}</h2>
        <p class="small">${funds.length} ${funds.length===1?"fund":"funds"}${location ? " · Block "+esc(location.block)+" · "+esc(location.precision) : ""}</p></div>
        ${location ? `<div class="actions">${mapLink(location)}</div>
          <details class="district-evidence"><summary>Office and pin sources</summary><p class="small">${esc(location.precision)}</p>
          <div class="citations">${locationSource(location)}
          ${[...new Set(funds.map(f=>f.fme))].map(id=>sourceLink(data.entities[id].source,data.entities[id].name)).join(" ")}</div></details>` : ""}
        <div class="district-rows fund-rows">${fundButtons(funds)}</div>${chosen?brief(chosen,location):""}`;
      if (chosen && globalThis.Summarizer?.availability) {
        const button=sidebar.querySelector("#ai-office-brief");
        if (button && !summaries.has(chosen.id)) {
          globalThis.Summarizer.availability(summaryOptions).then(state=>{
            if (!button.isConnected || !["available","downloadable","downloading"].includes(state)) return;
            if (state!=="available") {
              button.textContent="Enable AI summary";
              button.title="Your browser may download its on-device AI model.";
            }
            button.hidden=false;
          }).catch(()=>{});
        }
      }
    }
    if (focusSelector) {
      const target=sidebar.querySelector(focusSelector);
      if (target) {target.focus({preventScroll:true}); target.scrollIntoView({block:"nearest"});}
    }
  }

  const summaryOptions={type:"tldr",format:"plain-text",length:"short",expectedInputLanguages:["en"],outputLanguage:"en"};
  async function summarize(button) {
    const current=button.dataset.summarize;
    const fund=byId[current];
    generation?.abort();
    const operation=new AbortController();
    generation=operation;
    const body=geo.sourceBrief(fund).filter(line=>line.kind==="strategy" || line.kind==="risk").map(line=>line.sentence).join(" ");
    const result=sidebar.querySelector("#ai-office-text");
    const progress=sidebar.querySelector("#ai-office-status");
    button.disabled=true;
    progress.textContent="Summarizing the disclosed facts…";
    const timeout=setTimeout(()=>{
      operation.abort();
      if (generation===operation && progress.isConnected) {
        progress.textContent="AI summary timed out. The sourced brief is above.";
        button.disabled=false;
      }
    },25000);
    let summarizer;
    try {
      summarizer=await globalThis.Summarizer.create({...summaryOptions,signal:operation.signal,
        monitor(observer) {
          observer.addEventListener("downloadprogress",event=>{
            if (!operation.signal.aborted && progress.isConnected) progress.textContent="Preparing the browser model · "+Math.round(event.loaded*100)+"%";
          });
        },
        sharedContext:"Summarize only the disclosed investment strategy and risks. Keep qualifications. Do not add fees, ticket sizes, historical returns, eligibility, forecasts or recommendations."});
      const summary=(await summarizer.summarize(body,{signal:operation.signal})).trim();
      const numbers=text=>text.match(/\\d+(?:[,.]\\d+)*/g) || [];
      if (!summary || /\b(?:TER|expense ratio|fees?|minimum (?:investment|ticket)|eligible|guarantee)\b/i.test(summary)
          || numbers(summary).some(number=>!numbers(body).includes(number))) throw new Error("Unverified terms");
      if (result.isConnected && !operation.signal.aborted) {
        summaries.set(fund.id,summary);
        progress.textContent="On-device AI summary";
        result.textContent=summary;
        button.hidden=true;
      }
    } catch {
      if (!operation.signal.aborted && progress.isConnected) progress.textContent="AI summary unavailable. The sourced brief is above.";
    } finally {
      clearTimeout(timeout);
      summarizer?.destroy();
      if (generation===operation) {
        generation=null;
        if (button.isConnected) button.disabled=false;
      }
    }
  }

  function chooseDistrict(id,fromMap) {
    generation?.abort();
    districtId=id;
    fundId="";
    drawMap();
    showPanel(fromMap?"[data-fund]":"[data-back]");
    if (fromMap && matchMedia("(max-width: 850px)").matches) sidebar.scrollIntoView({block:"nearest"});
  }

  function changeZoom(by) {
    const fit=geo.fit(box.clientWidth,box.clientHeight);
    zoom=Math.max(fit,Math.min(18,zoom+by));
    changedViewport=zoom>fit;
    const location=filtered().locations.find(item=>item.id===districtId);
    if (by>0 && location) center=[location.lat,location.lon];
    drawMap();
  }

  controls.innerHTML=`<button class="btn secondary" data-map="in" type="button" aria-label="Zoom in">+</button>
    <button class="btn secondary" data-map="out" type="button" aria-label="Zoom out">−</button>
    <button class="btn secondary" data-map="reset" type="button" aria-label="Recenter map">⌖</button>
    ${provider.available?'<button class="btn secondary" data-map="tiles" type="button" aria-pressed="false">Live tiles</button>':""}`;
  box.addEventListener("click",event=>{
    const clicked=event.target.closest("button");
    if (!clicked) return;
    if (clicked.dataset.building) chooseDistrict(clicked.dataset.building,true);
    const action=clicked.dataset.map;
    if (action==="in") changeZoom(.6);
    if (action==="out") changeZoom(-.6);
    if (action==="reset") { changedViewport=false; drawMap(); }
    if (action==="tiles") { live=!live; status.textContent=""; drawMap(); }
  });
  sidebar.addEventListener("click",event=>{
    const button=event.target.closest("button");
    if (!button) return;
    if (button.dataset.building) chooseDistrict(button.dataset.building,false);
    if (button.hasAttribute("data-back")) {
      const previous=districtId;
      generation?.abort();
      districtId=fundId="";
      drawMap();
      showPanel(`[data-building="${previous}"]`);
    }
    if (button.dataset.fund) {
      generation?.abort();
      fundId=button.dataset.fund;
      showPanel("#district-fund-detail");
    }
    if (button.dataset.summarize) summarize(button);
  });
  box.addEventListener("pointerdown",event=>{
    if (!event.target.closest("button,a") && event.pointerType!=="touch") {
      dragStart=[event.clientX,event.clientY];
      box.setPointerCapture(event.pointerId);
    }
  });
  function pan(dx,dy) {
    changedViewport=true;
    const [x,y]=geo.project(...center,zoom);
    center=geo.unproject(x+dx,y+dy,zoom);
    drawMap();
  }
  box.addEventListener("pointerup",event=>{
    if (!dragStart) return;
    pan(dragStart[0]-event.clientX,dragStart[1]-event.clientY);
    dragStart=null;
  });
  box.addEventListener("pointercancel",()=>{dragStart=null;});
  box.addEventListener("keydown",event=>{
    if (event.target!==box) return;
    const offsets={ArrowLeft:[-48,0],ArrowRight:[48,0],ArrowUp:[0,-48],ArrowDown:[0,48]};
    if (offsets[event.key]) {event.preventDefault();pan(...offsets[event.key]);}
  });
  toggle.addEventListener("click",()=>{
    list=!list;
    toggle.setAttribute("aria-pressed",String(list));
    toggle.textContent=list?"Map view":"List view";
    drawMap();
  });
  function filterChanged() {
    generation?.abort();
    showPanel();
    drawMap();
  }
  search.addEventListener("input",filterChanged);
  category.addEventListener("change",filterChanged);
  window.addEventListener("resize",drawMap);
  cleanup=()=>{
    generation?.abort();
    raster.clear();
    window.removeEventListener("resize",drawMap);
  };
  showPanel();
  drawMap();
}

