"use strict";

const { writeFileSync } = require("node:fs");
const { resolve } = require("node:path");

const provider = process.env.GIFT_BASEMAP_PROVIDER?.trim() || "carto-positron";
if (!["carto-positron","grid"].includes(provider)) throw new Error("GIFT_BASEMAP_PROVIDER must be carto-positron or grid.");
const cartoKey = provider === "carto-positron" ? process.env.CARTO_BASEMAP_KEY?.trim() || "" : "";
const config = JSON.stringify({provider,cartoKey}).replaceAll("<","\\u003c");
writeFileSync(resolve(__dirname,"../app/basemap-config.js"),"globalThis.GIFT_BASEMAP_CONFIG = "+config+";\n");
console.log("Basemap configuration written. " + (cartoKey ? "CARTO Positron enabled." : "Grid available."));
