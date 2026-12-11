
"use strict";

(function (root) {
  const tileSize = 256;
  const tileLimit = 20;
  const parallelLimit = 4;
  const imageLimit = 48;
  const loadTimeout = 8000;
  const settleDelay = 140;
  const providerName = "carto-positron";

  function selectProvider({provider = providerName, cartoKey = ""} = {}) {
    const key = typeof cartoKey === "string" ? cartoKey.trim() : "";
    if (provider === "grid") return { label: "Grid", available: false };
    if (provider !== providerName) return { label: "Grid", available: false, message: "Unknown basemap provider. Using the grid." };
    if (!key) return { label: "CARTO Positron", available: false, message: "CARTO basemap needs a configured API key." };
    return {
      label: "CARTO Positron",
      available: true,
      tileURL({x,y,z}) {
        const url = new URL(`https://basemaps.cartocdn.com/light_all/${z}/${x}/${y}.png`);
        url.searchParams.set("key", key);
        return url.href;
      }
    };
  }

  function visibleTiles({left,top,width,height,zoom}) {
    if (width <= 0 || height <= 0) return [];
    const limit = 2 ** zoom;
    const startX = Math.max(0, Math.floor(left / tileSize));
    const endX = Math.min(limit, Math.ceil((left + width) / tileSize));
    const startY = Math.max(0, Math.floor(top / tileSize));
    const endY = Math.min(limit, Math.ceil((top + height) / tileSize));
    const centerX = (left + width / 2) / tileSize;
    const centerY = (top + height / 2) / tileSize;
    const tiles = [];
    for (let x = startX; x < endX; x++) {
      for (let y = startY; y < endY; y++) {
        tiles.push({x,y,z:zoom,id:`${zoom}/${x}/${y}`,distance:(x + .5 - centerX) ** 2 + (y + .5 - centerY) ** 2});
      }
    }
    return tiles.sort((a,b) => a.distance - b.distance).slice(0,tileLimit);
  }

  class RasterLayer {
    constructor(container, provider, onFailure) {
      this.container = container;
      this.provider = provider;
      this.onFailure = onFailure;
      this.images = new Map();
      this.active = 0;
      this.pending = false;
      this.view = null;
      this.wanted = new Map();
    }

    update(view) {
      if (this.view && Object.keys(view).every(key => view[key] === this.view[key])) return;
      this.view = view;
      this.wanted = new Map(visibleTiles(view).map(tile => [tile.id,tile]));
      for (const [id, entry] of this.images) this.place(id,entry);
      this.pending = true;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => {
        this.pending = false;
        this.fill();
      }, settleDelay);
    }

    place(id, entry) {
      const tile = this.wanted.get(id);
      entry.image.hidden = !tile || !entry.ready;
      if (!tile) return;
      entry.image.style.left = (tile.x * tileSize - this.view.left) + "px";
      entry.image.style.top = (tile.y * tileSize - this.view.top) + "px";
    }

    fill() {
      if (this.pending || !this.view) return;
      for (const [id,tile] of this.wanted) {
        if (this.active >= parallelLimit) break;
        if (!this.images.has(id)) this.load(tile);
      }
      for (const [id,entry] of this.images) {
        if (this.images.size <= imageLimit) break;
        if (entry.ready && !this.wanted.has(id)) {
          entry.image.remove();
          this.images.delete(id);
        }
      }
    }

    load(tile) {
      const image = this.container.ownerDocument.createElement("img");
      image.alt = "";
      image.width = tileSize;
      image.height = tileSize;
      image.decoding = "async";
      image.referrerPolicy = "strict-origin-when-cross-origin";
      image.hidden = true;
      const entry = {image,ready:false,timer:null};
      this.images.set(tile.id,entry);
      this.active++;
      const fail = () => {
        if (!this.wanted.has(tile.id)) {
          clearTimeout(entry.timer);
          image.onload = image.onerror = null;
          if (!image.complete) image.removeAttribute("src");
          image.remove();
          this.images.delete(tile.id);
          this.active--;
          this.fill();
          return;
        }
        this.clear();
        this.onFailure();
      };
      image.onerror = fail;
      image.onload = () => {
        clearTimeout(entry.timer);
        image.onload = image.onerror = null;
        entry.ready = true;
        this.active--;
        this.place(tile.id,entry);
        this.fill();
      };
      entry.timer = setTimeout(fail, loadTimeout);
      this.container.append(image);
      image.src = this.provider.tileURL(tile);
    }

    clear() {
      clearTimeout(this.timer);
      this.pending = false;
      this.view = null;
      this.wanted.clear();
      for (const {image,timer} of this.images.values()) {
        clearTimeout(timer);
        image.onload = image.onerror = null;
        if (!image.complete) image.removeAttribute("src");
        image.remove();
      }
      this.images.clear();
      this.active = 0;
    }
  }

  const api = {selectProvider, visibleTiles, RasterLayer};
  root.GiftBasemap = api;
  if (typeof module !== "undefined") module.exports = api;
})(globalThis);

