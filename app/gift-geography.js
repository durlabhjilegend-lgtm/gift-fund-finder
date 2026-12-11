"use strict";

(function (root) {
  const plotPlan="https://api.giftgujarat.in/public/Tenders/EOI%20-%20Retail%20cum%20Entertainment%20Development.pdf#page=29";
  const buildings = [
    { id:"flexone", key:"FLEXONE · 15C2", title:"FLEXONE", block:"15C2", lon:72.6846, lat:23.1619,
      precision:"Approximate plot position", source:plotPlan, labelSide:"right", placeId:"ChIJr1NpYdSBXjkR0KGC4jy3jQ8" },
    { id:"pragya", key:"Pragya II · 15C1", title:"Pragya II", block:"15C1", lon:72.684143, lat:23.16213,
      precision:"Filed building coordinates", source:"filing", labelSide:"below", placeId:"ChIJw5ZvGwCBXjkRSN1CAPNUhx4" },
    { id:"signature", key:"Hiranandani Signature · 13B", title:"Hiranandani Signature", block:"13B", lon:72.67906, lat:23.16328,
      precision:"Mapped building footprint", source:"https://www.openstreetmap.org/way/922160513", labelSide:"right", placeId:"ChIJN3H9dIiBXjkR6tuuoQMjF7k" },
    { id:"accelerator", key:"Pragya Accelerator II · 15B", title:"Pragya Accelerator II", block:"15B", lon:72.68345, lat:23.16242,
      precision:"Approximate plot position", source:plotPlan, labelSide:"left" }
  ];
  const initial = {center:[23.16295,72.68215], zoom:16.35};
  const focusBounds = {west:72.67855,east:72.68525,south:23.16138,north:23.16518};
  const cap = (value,min,max) => Math.min(max,Math.max(min,value));

  function project(lat,lon,zoom) {
    const width=256*2**zoom;
    const rad=lat*Math.PI/180;
    return [(lon+180)/360*width,(1-Math.asinh(Math.tan(rad))/Math.PI)/2*width];
  }

  function unproject(x,y,zoom) {
    const width=256*2**zoom;
    return [Math.atan(Math.sinh(Math.PI*(1-2*y/width)))*180/Math.PI,x/width*360-180];
  }

  function districts(dataset, filters = {}) {
    const category=filters.category || "";
    const q=(filters.query || "").toLowerCase().trim();
    const offices=dataset.entities;
    const matches=dataset.funds.filter(fund=>{
      const office=offices[fund.fme];
      return (!category || fund.fields.category===category)
        && (!q || [fund.fields.name,office.name,office.building,office.address]
          .some(value=>value?.toLowerCase().includes(q)));
    });
    const locations=buildings.map(building=>{
      const funds=matches.filter(fund=>offices[fund.fme].building===building.key);
      return {...building, funds, officeCount:new Set(funds.map(fund=>fund.fme)).size};
    }).filter(building=>building.funds.length);
    const mapped=new Set(locations.flatMap(building=>building.funds.map(fund=>fund.id)));
    return {locations, unlocated:matches.filter(fund=>!mapped.has(fund.id)), total:matches.length};
  }

  function mapsURL(location, office) {
    const url=new URL("https://www.google.com/maps/search/");
    url.searchParams.set("api","1");
    url.searchParams.set("query",location ? location.title+" "+location.block+" GIFT City Gandhinagar" : [office?.name,office?.address || "GIFT City Gandhinagar"].join(", "));
    if (location?.placeId) url.searchParams.set("query_place_id",location.placeId);
    return url.href;
  }

  function fit(width,height) {
    const [left,top]=project(focusBounds.north,focusBounds.west,0);
    const [right,bottom]=project(focusBounds.south,focusBounds.east,0);
    return Math.min(initial.zoom,Math.log2(Math.max(1,width-74)/(right-left)),Math.log2(Math.max(1,height-145)/(bottom-top)));
  }

  function constrain(center,zoom,width,height,bounds) {
    const [west,south,east,north]=bounds;
    const [left,top]=project(north,west,zoom);
    const [right,bottom]=project(south,east,zoom);
    const [cx,cy]=project(...center,zoom);
    const range=(v,a,b,span)=>b-a<=span ? (a+b)/2 : cap(v,a+span/2,b-span/2);
    return unproject(range(cx,left,right,width),range(cy,top,bottom,height),zoom);
  }

  function sourceBrief(fund) {
    const fields=fund.fields;
    const lines=[];
    const has=key=>fields[key]!=null && Boolean(fund.evidence[key]);
    function add(kind, keys, sentence) {
      const sources=[...new Set(keys.filter(has).map(key=>fund.evidence[key][0]))];
      if (sources.length) lines.push({kind,sentence,sources});
    }
    const sentence=text=>String(text).trim().replace(/[.!?]+$/,"")+".";
    if (has("strategy")) add("strategy",["strategy"],sentence(fields.strategy));
    if (has("minimum") && has("currency")) {
      const minimum=new Intl.NumberFormat("en-US",{maximumFractionDigits:2}).format(fields.minimum);
      const cost=has("ter") && has("fee_basis") ? " Disclosed TER is "+fields.ter.toFixed(2)+"% ("+fields.fee_basis+")." : "";
      add("terms",["minimum","currency",...(cost?["ter","fee_basis"]:[])],fields.currency+" "+minimum+" minimum ticket."+cost);
    }
    if (fields.status==="Coming soon" && has("status")) add("status",["status"],"The issuer lists this fund as coming soon.");
    else if (has("risk")) add("risk",["risk"],sentence(fields.risk));
    else if (has("status")) add("status",["status"],"Subscription evidence is limited to the dated snapshot ("+fields.status.toLowerCase()+").");
    return lines;
  }

  function renderStreetMap(canvas, streets, viewport) {
    const scale=Math.min(root.devicePixelRatio || 1,2);
    const width=Math.round(viewport.width*scale), height=Math.round(viewport.height*scale);
    if (canvas.width!==width || canvas.height!==height) {
      canvas.width=width;
      canvas.height=height;
    }
    const ctx=canvas.getContext("2d");
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.fillStyle="#eff2eb";
    ctx.fillRect(0,0,viewport.width,viewport.height);
    ctx.lineCap=ctx.lineJoin="round";
    const palette={
      green:["#deead8",1],water:["#bcdee2",1],path:["#d4dcd2",1],
      street:["#fcfdfb",3.1],main:["#fffef8",6.2],building:["#d9dfd7",1]
    };
    const displayScale=2**(viewport.zoom-16);
    const at=(lon,lat)=>{
      const [x,y]=project(lat,lon,viewport.zoom);
      return [x-viewport.left,y-viewport.top];
    };
    for (const [name,style] of Object.entries(palette)) {
      const paths=streets.layers[name];
      ctx.fillStyle=ctx.strokeStyle=style[0];
      ctx.lineWidth=style[1]*cap(displayScale,.7,2);
      for (const path of paths) {
        ctx.beginPath();
        path.forEach(([lon,lat],i)=>{
          const [x,y]=at(lon,lat);
          if (i===0) ctx.moveTo(x,y);
          else ctx.lineTo(x,y);
        });
        if (["green","water","building"].includes(name)) {
          ctx.fill();
          if (name==="building") {
            ctx.strokeStyle="#c8d1c7";
            ctx.lineWidth=.85;
            ctx.stroke();
          }
        } else {
          if (name==="main") {
            ctx.strokeStyle="#dce1d7";
            ctx.lineWidth=(style[1]+1.8)*cap(displayScale,.7,2);
            ctx.stroke();
            ctx.strokeStyle=style[0];
            ctx.lineWidth=style[1]*cap(displayScale,.7,2);
          }
          ctx.stroke();
        }
      }
    }
    ctx.font="600 10px system-ui, sans-serif";
    ctx.textAlign="center";
    ctx.fillStyle="#4e685f";
    ctx.strokeStyle="#f4f6f1";
    ctx.lineWidth=3;
    streets.labels.forEach(([name,lon,lat])=>{
      const [x,y]=at(lon,lat);
      ctx.strokeText(name,x,y-9);
      ctx.fillText(name,x,y-9);
    });
  }

  const api = {initial,districts,mapsURL,project,unproject,fit,constrain,sourceBrief,renderStreetMap};
  root.GiftGeography=api;
  if (typeof module !== "undefined") module.exports=api;
})(globalThis);
