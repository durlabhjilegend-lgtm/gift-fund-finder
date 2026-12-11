"use strict";

globalThis.GIFT_BASEMAP_CONFIG = {provider:"carto-positron",cartoKey:"browser-fixture-key"};
globalThis.tileFixture = {requests:[],fail:false,active:0,peak:0};
history.replaceState(null,"","#map");

const fixtureCreate = document.createElement.bind(document);
const originalSrc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,"src");
document.createElement = function (tag,...args) {
  const element = fixtureCreate(tag,...args);
  if (tag.toLowerCase() !== "img") return element;
  Object.defineProperty(element,"src",{
    get() { return originalSrc.get.call(this); },
    set(input) {
      const url = new URL(input,location.href);
      if (url.hostname !== "basemaps.cartocdn.com") throw Error("Unexpected tile origin: "+url.origin);
      tileFixture.requests.push(url);
      tileFixture.active++;
      tileFixture.peak=Math.max(tileFixture.peak,tileFixture.active);
      for (const event of ["load","error"]) this.addEventListener(event,()=>{
        if (!this.dataset.fixtureSettled) {
          this.dataset.fixtureSettled="true";
          tileFixture.active--;
        }
      },{once:true,capture:true});
      originalSrc.set.call(this,tileFixture.fail ? "./missing-fixture-tile.png" : "./fixture-tile.svg");
    }
  });
  return element;
};

globalThis.summaryFixture = {input:"",answer:null};
globalThis.Summarizer = {
  availability:async () => "available",
  create:async () => ({
    summarize:async input => {
      summaryFixture.input=input;
      return summaryFixture.answer || input.split(". ")[0]+".";
    },
    destroy:()=>{}
  })
};
