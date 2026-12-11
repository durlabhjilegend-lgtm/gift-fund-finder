
"use strict";

const data = globalThis.GIFT_DATA;
const e = globalThis.GiftEngine;
const main = document.querySelector("#main");
const byId = Object.fromEntries(data.funds.map(fund => [fund.id, fund]));
const pageTitles = {
  overview:"Market overview", map:"Fund map", screener:"Fund screener", compare:"Compare funds",
  suitability:"Investor suitability", research:"Research assistant", memo:"Investment memo",
  method:"Methodology", fund:"Fund profile"
};
let selected = ["hdfc-dev","sp500","jio-world","dsp-global"];
let profile = { ...e.defaultProfile };
let chosenWeights = { ...e.weights };
let cleanup = () => {};
const pct = (value, decimals=2) => `${Number(value).toFixed(decimals)}%`;
const money = (value, code="USD") => value == null ? "—" : Number(value).toLocaleString("en-US", {
  style:"currency",currency:code,maximumFractionDigits:0
});
const esc = value => String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" })[char]);
const blank = '<span class="missing">Undisclosed in snapshot</span>';
const attr = (left,right) => left === right ? " selected" : "";
const options = (entries,current) => entries.map(([id,label]) => `<option value="${esc(id)}"${attr(id,current)}>${esc(label)}</option>`).join("");
const badge = (text, warn=false) => `<span class="badge${warn ? " warn":""}">${esc(text)}</span>`;
const fundLink = fund => `<a href="#fund/${fund.id}">${esc(fund.fields.name)}</a>`;
const pageHead = (title,description,action="") => `<div class="page-head"><div><h1>${title}</h1><p>${description}</p></div>${action}</div>`;
const panel = (title,content,extra="") => `<section class="card ${extra}"><div class="card-head"><h2>${title}</h2></div>${content}</section>`;
const empty = message => `<p class="empty">${message}</p>`;
const sourceLink = (id,label,section) => {
  const item = data.sources[id];
  return item ? `<a class="citation" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer"${section ? ` title="${esc(section)}"` : ""}>${esc(label || item.title)} ↗</a>` : "";
};
const evidence = (fund,key) => fund.evidence[key] ? `<div class="citations">${sourceLink(fund.evidence[key][0],"Source",fund.evidence[key][1])}</div>` : "";

function value(fund, key) {
  const val = fund.fields[key];
  if (val == null) return blank;
  if (key === "minimum") return money(val, fund.fields.currency || "USD");
  if (["ter","management_fee","performance_fee"].includes(key)) return pct(val);
  if (key === "lock_months") return val === 0 ? "None" : `${val} months`;
  if (key === "track_years") return `${val} years reported`;
  if (["resident","nri"].includes(key)) return val ? "Issuer describes access" : "Issuer excludes access";
  if (key === "performance") return `<strong class="num">${pct(val.value)}</strong> <small>${esc(val.period)} · ${esc(val.as_of)}<br>${esc(val.basis)}${val.benchmark == null ? "" : `<br>Benchmark ${pct(val.benchmark)}`}</small>`;
  if (key === "nav") return `<strong class="num">${Number(val.value).toFixed(4)}</strong> <small>${esc(val.as_of)} · ${esc(val.basis)}</small>`;
  return esc(val);
}

function overview() {
  const funds = data.funds;
  const verified = funds.filter(f => f.fields.category !== "Announced product");
  const groups = ["Broad international","US-led","Emerging markets","Greater China","India inbound"];
  const display = ["hdfc-dev","sp500","jio-world","dsp-global"].map(id => byId[id]);
  const cards = groups.map(group => {
    const count = verified.filter(f => f.fields.exposure === group).length;
    return `<div class="bar-line"><span>${group}</span><progress value="${count}" max="${verified.length}" aria-label="${group} schemes"></progress><strong>${count}</strong></div>`;
  }).join("");
  return `<section class="hero">
    <div><div class="eyebrow">Discover. Compare. Invest with Evidence.</div>
    <h1>Find your GIFT City fund.</h1>
    <p>Screen IFSC schemes, compare actual disclosures and see which funds fit a resident Indian investor.</p>
    <div class="actions"><a class="btn" href="#screener">Explore funds <span aria-hidden="true">→</span></a><a class="btn ghost" href="#suitability">Check investor fit</a></div></div>
    <div class="hero-side">
      <div class="eyebrow">Public research coverage</div>
      <div class="metric"><strong>${funds.length}</strong><span>scheme and product records</span></div>
      <div class="metric"><strong>${Object.keys(data.entities).length}</strong><span>fund management entities</span></div>
      <div class="metric"><strong>${funds.filter(f=>f.fields.detailed).length}</strong><span>terms profiles</span></div>
      ${sourceLink(data.market.source,"IFSCA benchmark · 425 schemes and 246 FMEs")}
    </div>
  </section>
  <div class="grid overview-grid">
    ${panel("Core comparison",`<p class="small">Direct plans · ticket in USD · expense scope varies by fund</p>
    <div class="table-wrap"><table><thead><tr><th>Fund</th><th>Exposure</th><th>Entry</th><th>Fees</th></tr></thead><tbody>
      ${display.map(f => `<tr><td>${fundLink(f)}</td><td>${value(f,"exposure")}</td><td class="num">${value(f,"minimum")}</td><td>${value(f,"ter")} <small>${value(f,"fee_basis")}</small></td></tr>`).join("")}
    </tbody></table></div><div class="actions"><a class="btn secondary" href="#compare">Open comparison →</a></div>`)}
    <div class="stack">
      ${panel("Provisional research pick",`${badge("Resident Indian · USD 10,000 · 7 years")}<h3>${fundLink(byId["hdfc-dev"])}</h3>
      <p>Broad developed-market equity, daily dealing and a disclosed direct cost of about 0.56% including the cited ETF. The short record limits the conviction.</p>
      <div class="citations">${sourceLink("hd-dev","Class A factsheet")} · <a class="citation" href="#memo">Read the one-page memo →</a></div>`,"recommendation")}
      ${panel("Coverage by investment exposure",`<p class="small">Products advertised as coming soon are omitted.</p><div class="coverage-list">${cards}</div>`)}
    </div>
  </div>`;
}

function screener() {
  const categories = [...new Set(data.funds.map(f=>f.fields.category))].sort();
  const exposure = [...new Set(data.funds.map(f=>f.fields.exposure))].sort();
  return pageHead("Fund screener","Filter the documented snapshot by category, strategy, ticket and evidence.",
    `<a class="btn secondary" href="data/funds.csv" download>Export CSV ↓</a>`)
    + panel("Search schemes",`<form id="filters" class="toolbar">
    <label class="search">Search name, FME or strategy<input name="query" placeholder="e.g. MSCI World" maxlength="100"></label>
    <label>Category<select name="category">${options([["","All"],...categories.map(x=>[x,x])],"")}</select></label>
    <label>Exposure<select name="exposure">${options([["","All"],...exposure.map(x=>[x,x])],"")}</select></label>
    <label>Currency<select name="currency">${options([["","All"],["USD","USD"],["unknown","Undisclosed"]],"")}</select></label>
    <label>Max ticket (USD)<input name="maximum" type="number" min="0" placeholder="Any"></label>
    <label>Resident access<select name="eligible">${options([["","Any"],["yes","Evidence-based eligible"],["confirm","Requires confirmation"]],"")}</select></label>
    <label>Evidence<select name="coverage">${options([["","Any"],[".65","65% or more"],[".8","80% or more"]],"")}</select></label>
    <label>Fee ceiling (%)<input name="fees" type="number" min="0" step=".01" placeholder="Any"></label>
    <label>Liquidity<select name="liquidity">${options([["","Any"],["daily","Disclosed daily"],["none","No lock-in"]],"")}</select></label>
    <label>Sort by<select name="sort">${options([["name","Fund name"],["minimum","Minimum ticket"],["coverage","Evidence coverage"]],"coverage")}</select></label>
    <button class="btn secondary" type="reset">Clear</button></form>
    <div id="screen-results" aria-live="polite"></div>`);
}
function initScreener() {
  const form = document.querySelector("#filters");
  const display = () => {
    const params = Object.fromEntries(new FormData(form));
    const needle = params.query.trim().toLowerCase();
    const current = {...profile,residency:"resident"};
    const funds = data.funds.filter(f=>{
      const x = f.fields;
      const eligibility = e.checkEligibility(f,current).state;
      return (!needle || [x.name,x.strategy,x.manager,x.benchmark,data.entities[f.fme].name].some(v=>v?.toLowerCase().includes(needle)))
        && (!params.category || x.category === params.category) && (!params.exposure || x.exposure === params.exposure)
        && (!params.currency || (x.currency ?? "unknown") === params.currency)
        && (!params.maximum || x.minimum != null && x.currency === "USD" && x.minimum <= Number(params.maximum))
        && (!params.eligible || eligibility === (params.eligible === "yes" ? e.allowed : e.pending))
        && (!params.coverage || e.coverage(f) >= Number(params.coverage))
        && (!params.fees || e.fundCost(f) != null && e.fundCost(f) <= Number(params.fees))
        && (!params.liquidity || (params.liquidity === "none" ? x.lock_months === 0 : /daily|every business day/i.test(x.redemption || "")));
    }).sort((a,b)=>params.sort === "coverage" ? e.coverage(b)-e.coverage(a)
      : params.sort === "minimum" ? (a.fields.minimum ?? Infinity)-(b.fields.minimum ?? Infinity)
      : a.fields.name.localeCompare(b.fields.name));
    document.querySelector("#screen-results").innerHTML = `<p class="small">${funds.length} of ${data.funds.length} records</p>`
      + (funds.length ? `<div class="table-wrap"><table><thead><tr><th scope="col">Fund / manager</th><th scope="col">Category / exposure</th>
      <th scope="col">Minimum</th><th scope="col">Direct TER</th><th scope="col">Evidence</th></tr></thead><tbody>
      ${funds.map(f=>`<tr><td>${fundLink(f)}<small>${esc(f.fields.manager || data.entities[f.fme].name)}</small></td><td>${value(f,"category")}<small>${value(f,"exposure")}</small></td>
        <td class="num">${value(f,"minimum")}</td><td>${f.fields.ter == null ? "—" : value(f,"ter")}</td><td class="num">${pct(e.coverage(f)*100,0)}</td></tr>`).join("")}</tbody></table></div>` : empty("No matching funds."));
  };
  form.addEventListener("input",display);
  form.addEventListener("reset",()=>setTimeout(display,0));
  form.addEventListener("submit",event=>event.preventDefault());
  display();
}

function fundView(fund) {
  if (!fund) return pageHead("Fund unavailable","This fund ID is absent from the research snapshot.") + `<a class="btn" href="#screener">Back to screener</a>`;
  const f = fund.fields;
  const manager = data.entities[fund.fme];
  const fields = Object.entries(e.fields).map(([key,label])=>`<dt>${label}</dt><dd>${value(fund,key)}${evidence(fund,key)}</dd>`).join("");
  return pageHead(esc(f.name),esc(manager.name),`<button class="btn" id="compare-this" data-id="${fund.id}">${selected.includes(fund.id) ? "Open comparison" : "Add to comparison"}</button>`)
    + `<div class="grid two">${panel("Scheme evidence",`<dl class="details-grid">${fields}</dl>`)}
    <div class="stack">
    ${panel("Investor access",eligibilityText(e.checkEligibility(fund,profile)))}
    ${panel("Fund management entity",`<p>${esc(manager.name)}</p><p>${manager.address ? esc(manager.address) : blank}</p>
    <p class="small">Registration number ${manager.registration ? esc(manager.registration) : "undisclosed in snapshot"}</p>
    ${sourceLink(manager.source,"FME source")} · <a class="citation" href="#map">Find in fund map →</a>`)}
    ${panel("Disclosure reconciliation",fund.conflicts.length ? fund.conflicts.map(c=>`<p>${esc(c.note)}</p><div class="citations">
      ${c.sources.map(id=>sourceLink(id)).join(" ")}</div>`).join("") : empty("No conflicts were recorded for the reviewed fields."))}
    </div></div>`;
}

function compare() {
  const opt = Object.values(byId).map(f=>[f.id,f.fields.name]);
  return pageHead("Compare funds","Compare up to four schemes. Each return includes its own period, date and tax basis.")
    + panel("Comparison set",`<form class="form-grid" id="compare-select">${Array.from({length:4},(_,i)=>`<label>Fund ${i+1}<select name="fund${i}">
    ${options([["","No fund"],...opt],selected[i] || "")}</select></label>`).join("")}</form><div id="comp-results" aria-live="polite"></div>`);
}
function initCompare() {
  const form = document.querySelector("#compare-select");
  const display = () => {
    selected = [...new Set([...new FormData(form).values()].filter(Boolean))];
    const funds = selected.map(id=>byId[id]);
    const site = document.querySelector("#comp-results");
    if (!funds.length) { site.innerHTML = empty("Choose at least one fund."); return; }
    const rows = ["category","strategy","currency","minimum","manager","benchmark","ter","fee_basis","management_fee","lock_months",
      "redemption","exit_load","performance","risk","tax","status"];
    const rankings = e.rank(data.funds,profile,chosenWeights);
    const row = (name,rowCells) => `<tr><th scope="row">${name}</th>${rowCells.map(cell=>`<td>${cell}</td>`).join("")}</tr>`;
    site.innerHTML = `<div class="callout">Compare returns only when dates, duration, benchmark and tax basis align.</div>
      <div class="table-wrap"><table class="comp-table"><thead><tr><th>Disclosure</th>${funds.map(f=>`<th scope="col">${fundLink(f)}</th>`).join("")}</tr></thead><tbody>
      ${rows.map(key=>row(e.fields[key],funds.map(f=>value(f,key)+evidence(f,key)))).join("")}
      ${row("Profile eligibility",funds.map(f=>badge(e.checkEligibility(f,profile).state,e.checkEligibility(f,profile).state!==e.allowed)))}
      ${row("Ranking score",funds.map(f=>{
        const rank=rankings.find(r=>r.fund.id===f.id);
        return rank.score == null ? esc(rank.missing[0] || rank.eligibility.state) : `${rank.score.toFixed(1)} / 100`;
      }))}
      ${row("Evidence coverage",funds.map(f=>pct(e.coverage(f)*100,0)))}</tbody></table></div>`;
  };
  form.addEventListener("change",display);
  display();
}

function eligibilityText(record) {
  return badge(record.state,record.state!==e.allowed) + `<ul>${record.reasons.map(reason=>`<li>${esc(reason.message)} ${sourceLink(reason.ref,"Evidence")}</li>`).join("")}</ul>`;
}

function suitability() {
  const p=profile;
  const numeric=(id,label,min,max,step)=>`<label>${label}<input name="${id}" type="number" min="${min}" max="${max}" step="${step}" value="${p[id]}" required></label>`;
  const select=(id,label,list)=>`<label>${label}<select name="${id}">${options(list,p[id])}</select></label>`;
  return pageHead("Investor suitability","Run eligibility checks first, then score the qualifying schemes for the selected investment objective.")
    + `<div class="stack">${panel("Investor profile",`<form id="investor">
    <div class="form-grid">
    ${select("residency","FEMA residency",[["resident","Resident Indian individual"],["nri","Non-resident Indian"]])}
    ${select("objective","Portfolio objective",[["broad","Broad international equity"],["us","US equity"],["regional","Regional / emerging equity"],["india","India equity"]])}
    ${select("currency","Budget currency",[["USD","USD"],["INR","INR"]])} ${numeric("amount","Proposed investment",1,1000000000,1)}
    ${numeric("remitted","LRS already used (USD)",0,250000,1)} ${numeric("fx","Budget FX (INR per USD)",1,1000,.01)}
    ${numeric("horizon","Investment horizon (years)",.1,50,.1)}
    ${select("risk","Equity loss tolerance",[["high","High"],["medium","Medium"],["low","Low"]])}
    ${select("liquidity","Liquidity requirement",[["business","Verified daily access"],["flexible","Flexible"]])}
    <label class="inline"><input type="checkbox" name="accredited"${p.accredited?" checked":""}> Accredited investor</label>
    </div>
    <details style="margin-top:15px"><summary>Adjust scoring weights</summary><div class="form-grid">
      ${Object.entries(e.criteria).map(([key,label])=>`<label>${label}<input type="number" min="0" max="100" step="1" name="w-${key}" value="${chosenWeights[key]}" required></label>`).join("")}
    </div></details>
    <div class="actions"><button class="btn" type="submit">Run suitability</button><button class="btn secondary" id="reset-profile" type="button">Reset default</button></div>
    </form>`)}<div id="rankings" aria-live="polite"></div>${panel("Currency and fee scenario",`<form id="scenario" class="form-grid">
      ${[["rate","Annual gross USD return (%)",7,-100,100,0.1],["fee","Annual fund cost (%)",.56,0,99,.01],["fx","Annual INR depreciation (%)",2,-99,99,.1],
      ["years","Duration (years)",7,.1,50,.1],["tax","Hypothetical tax on USD gain (%)",0,0,100,.1]].map(([name,label,val,min,max,step])=>
      `<label>${label}<input name="${name}" type="number" value="${val}" min="${min}" max="${max}" step="${step}" required></label>`).join("")}
    </form><p id="scenario-out" class="callout" aria-live="polite"></p><p class="small">Hypothetical constant rates. Negative FX input models INR appreciation. Bank spreads, TCS timing and scheme-specific tax mechanics are outside the model.</p>`)}</div>`;
}

function initSuitability() {
  const form=document.querySelector("#investor");
  function showRanking() {
    const rows=e.rank(data.funds,profile,chosenWeights);
    const scored=rows.filter(r=>r.score!=null);
    const sensitivity=e.sensitivity(data.funds,profile,chosenWeights);
    const breakdown = r => Object.entries(r.breakdown).map(([key,v])=>`<dt>${e.criteria[key]}</dt><dd>${v==null?"Undisclosed":v.toFixed(0)}</dd>`).join("");
    const render = r => `<details><summary>${esc(r.fund.fields.name)} · ${r.score==null ? "Outside scored set" : r.score.toFixed(1)+"/100"}</summary>
      <p>${fundLink(r.fund)} · ${pct(r.confidence*100,0)} of selected criterion weight available.</p>
      ${r.missing.length ? `<ul>${r.missing.map(msg=>`<li>${esc(msg)}</li>`).join("")}</ul>` : ""}
      <dl class="compact">${breakdown(r)}</dl>${eligibilityText(r.eligibility)}</details>`;
    document.querySelector("#rankings").innerHTML = panel("Ranking decision",
      `${scored.length ? `<div class="callout"><strong>Provisional leader · ${fundLink(scored[0].fund)}</strong><br>
      ${scored[0].score.toFixed(1)} / 100 using ${pct(scored[0].confidence*100,0)} of configured weight.
      ${scored.length===1 ? "One fund met every profile and evidence gate." : "Open the score breakdown to compare criteria."}</div>` : empty("No fund met the profile and evidence gates. Open the decisions below to see what is missing.")}
      <p class="small">Sensitivity to one weight at a time, ±25% · ${Object.entries(sensitivity).map(([id,n])=>esc(byId[id]?.fields.name || id)+" "+n+"/14").join(" · ")}</p>
      ${scored.map(render).join("")}<details><summary>Exclusions and checks (${rows.length-scored.length})</summary>${rows.filter(r=>r.score==null).map(render).join("")}</details>`);
  }
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const values=new FormData(form);
    profile={...profile,...Object.fromEntries([...values].filter(([key])=>key in profile)),accredited:values.has("accredited")};
    for (const key of ["amount","remitted","fx","horizon"]) profile[key]=Number(profile[key]);
    chosenWeights=Object.fromEntries(Object.keys(e.weights).map(k=>[k,Number(values.get("w-"+k))]));
    showRanking();
  });
  document.querySelector("#reset-profile").addEventListener("click",()=>{profile={...e.defaultProfile};chosenWeights={...e.weights};renderRoute(false);});
  const model=document.querySelector("#scenario");
  const show=()=>{
    const assumed=Object.fromEntries([...new FormData(model)].map(([k,v])=>[k,v===""?NaN:Number(v)]));
    const result=model.checkValidity()?e.scenario(assumed):null;
    document.querySelector("#scenario-out").textContent=result
      ? `USD total return ${pct(result.usd*100)} · INR total return ${pct(result.inr*100)}`
      : "Enter valid assumptions to calculate the scenario.";
  };
  model.addEventListener("input",show);
  model.addEventListener("submit",event=>event.preventDefault());
  showRanking(); show();
}


function research() {
  const examples=["Compare HDFC Developed Markets and S&P 500 fees","Can a resident invest in DSP?","What are LRS and TCS?","What is the JioBlackRock NAV?"];
  return pageHead("Research assistant","Retrieve cited facts from the reviewed snapshot and locate gaps for fund-manager diligence.")
    + panel("Evidence retrieval",`<p>${badge("Deterministic retrieval mode")}</p><div class="actions" style="margin-top:10px">
    ${examples.map(q=>`<button class="btn secondary" type="button" data-question="${esc(q)}">${esc(q)}</button>`).join("")}</div>
    <form id="ask" class="toolbar" style="margin-top:14px"><label class="search">Ask about a named fund or rule
    <input name="question" maxlength="500" required placeholder="e.g. What is the DSP minimum?"></label><button class="btn" type="submit">Find evidence</button></form>
    <div id="answer" aria-live="polite"><p class="small">Results are quoted as normalized fields with a link to the underlying disclosure.</p></div>`);
}
function initResearch() {
  const form=document.querySelector("#ask");
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const q=form.elements.question.value;
    const results=e.retrieve(data,q);
    document.querySelector("#answer").innerHTML=results.length ? results.map(result=>{
      const isFund=result.type==="fund";
      return `<article class="office-group"><div><strong>${isFund ? fundLink(byId[result.fund])+" · "+esc(e.fields[result.field]) : esc(result.field)}</strong></div>
      <p>${isFund ? value(byId[result.fund],result.field) : esc(result.value)}</p>
      ${sourceLink(result.source,data.sources[result.source]?.title,result.section)}<small>${esc(result.section)}</small></article>`;
    }).join("") : empty("The snapshot has no verified answer. Try a named fund and one documented field, or consult the latest offer document.");
  });
  document.querySelectorAll("[data-question]").forEach(button=>button.addEventListener("click",()=>{
    form.elements.question.value=button.dataset.question;form.requestSubmit();
  }));
}

function methodology() {
  const costs="Expense scores use the smaller-is-better comparison on a peer scale of at least 2% annually. Dated actual rates, published caps and estimated fee layering keep their labels in comparison. A fee with an unknown underlying layer is unscored.";
  return pageHead("Methodology and sources","Review the rules, evidence coverage and provenance behind each screen.")
    + `<div class="stack">${panel("Ranking and coverage",`<p>Eligibility checks the observed scheme terms, residency, minimum and standard LRS headroom. Ranking then checks the investor objective, holding period, documented liquidity and a 65% core-field coverage threshold.</p>
    <p>Available criteria are reweighted to 100, with a minimum 50% usable original weight. The engine holds back risk-adjusted performance pending aligned comparable NAV histories. Published manager experience is capped at 20 years in the rubric. Tax scores reward disclosure of the basis. Currency is a consistent USD fit score for this model.</p>
    <p>${costs}</p><p>The model is exploratory. The one-at-a-time weight perturbation is neither statistical confidence nor a return forecast.</p>`)}
    ${panel("Regulatory and tax references",data.regulatory.map(([title,summary,doc,section])=>`<article class="office-group"><h3>${esc(title)}</h3><p>${esc(summary)}</p>${sourceLink(doc,undefined,section)}</article>`).join(""))}
    ${panel("Source catalog",`<p class="small">Scheme documents and filings are tier 1. Issuer product pages and institutional disclosure are tier 2. Marketplace coverage is the 11 December curated snapshot.</p><div class="actions" style="margin:10px 0">
    <a class="btn secondary" href="data/snapshot.json" download>Download JSON ↓</a><a class="btn secondary" href="data/funds.csv" download>Download CSV ↓</a></div>
    <div class="source-list">${Object.entries(data.sources).map(([id,item])=>`<article><h3>${esc(item.title)}</h3>
    <p class="small">${esc(item.publisher)} · Tier ${item.tier} · ${esc(item.published || "Publication date unavailable")}</p>${sourceLink(id,"Open source")}</article>`).join("")}</div>`)}</div>`;
}

function memo() {
  const record=globalThis.GIFT_MEMO;
  return pageHead("Investment memo","Decision brief for the defined resident Indian investor.",
    `<a class="btn" href="investment-memo.pdf" download="INVESTMENT_MEMO.pdf">Download one-page PDF ↓</a>`)
    + panel("Investment committee note",record?.map(section=>`<h3>${esc(section.title)}</h3>${section.body.map(line=>`<p>${esc(line)}</p>`).join("")}`).join("")
      + `<div class="citations">${["hd-dev","hd-tax","pp","jio","dsp-perf","rbi","bulletin"].map(id=>sourceLink(id)).join(" · ")}</div>`,"memo-body");
}

function renderRoute(scroll=true) {
  let [page,detail]=location.hash.slice(1).split("/");
  if (page==="main") { main.focus(); return; }
  cleanup();cleanup=()=>{};
  if (!Object.hasOwn(pageTitles,page)) page="overview";
  const views={overview,map:fundMap,screener,compare,suitability,research,memo,method:methodology,fund:()=>fundView(byId[detail])};
  document.querySelector("#crumb").textContent=pageTitles[page];
  document.title=pageTitles[page]+" | GIFT Fund Finder";
  document.querySelectorAll("nav a").forEach(a=>{
    if(a.hash==="#"+page || page==="fund" && a.hash==="#screener") a.setAttribute("aria-current","page");
    else a.removeAttribute("aria-current");
  });
  main.innerHTML=views[page]();
  const initialize={map:initMap,screener:initScreener,compare:initCompare,suitability:initSuitability,research:initResearch};
  initialize[page]?.();
  document.querySelector("#compare-this")?.addEventListener("click",event=>{
    const id=event.currentTarget.dataset.id;
    if (!selected.includes(id)) selected=[id,...selected].slice(0,4);
    location.hash="#compare";
  });
  if(scroll) { window.scrollTo(0,0);main.focus({preventScroll:true}); }
}

window.addEventListener("hashchange",()=>renderRoute());
renderRoute(false);

