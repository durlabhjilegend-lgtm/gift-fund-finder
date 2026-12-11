"use strict";

(function (root) {
  const weights = Object.freeze({ performance: 25, track: 20, fees: 15, liquidity: 15, tax: 10, transparency: 10, fx: 5 });
  const criteria = {
    performance: "Risk-adjusted performance", track: "Manager experience", fees: "Fund costs",
    liquidity: "Liquidity", tax: "Tax disclosure", transparency: "Evidence coverage", fx: "Currency fit"
  };
  const fields = {
    category: "Category", strategy: "Strategy", exposure: "Exposure", currency: "Currency", share_class: "Share class",
    minimum: "Minimum ticket", manager: "Portfolio manager", track_years: "Manager experience", benchmark: "Benchmark",
    ter: "Expense ratio", fee_basis: "Fee basis", management_fee: "Management fee", expenses: "Other expenses",
    performance_fee: "Performance fee", lock_months: "Lock-in", redemption: "Dealing / valuation", exit_load: "Exit load",
    resident: "Resident Indian eligibility", nri: "NRI eligibility", status: "Subscription evidence", tax: "Tax treatment",
    performance: "Fund return", nav: "Dated NAV", launch: "Launch date", aum: "AUM", risk: "Risk observations"
  };
  const evidenceFields = ["currency", "minimum", "manager", "benchmark", "ter", "fee_basis", "lock_months", "redemption", "exit_load", "resident", "tax", "performance", "nav"];
  const defaultProfile = Object.freeze({ residency: "resident", accredited: false, amount: 10000, remitted: 0,
    fx: 95, horizon: 7, liquidity: "business", risk: "high", currency: "USD", objective: "broad" });
  const allowed = "Eligible based on available evidence";
  const denied = "Ineligible";
  const pending = "Eligibility requires confirmation";
  const opportunities = { broad: ["Broad international"], us: ["US-led"], regional: ["Emerging markets", "Greater China"], india: ["India inbound"] };
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function checkEligibility(fund, profile) {
    const f = fund.fields;
    const no = [];
    const unknown = [];
    const reasons = [];
    const isResident = profile.residency === "resident";
    const fieldsToCheck = isResident ? "resident" : "nri";
    const amount = profile.amount / (profile.currency === "INR" ? profile.fx : 1);
    const minimum = profile.accredited && fund.id === "mirae" ? f.minimum_accredited : f.minimum;
    const add = (list, message, ref) => list.push({ message, ref });
    const ref = key => fund.evidence[key]?.[0];
    if (f.status === "Coming soon") add(no, "The manager lists this product as coming soon.", ref("status"));
    if (f[fieldsToCheck] === false) add(no, "The disclosed investor rules exclude this residency.", ref(fieldsToCheck));
    if (f[fieldsToCheck] == null) add(unknown, "The snapshot does not establish access for this residency.", ref("category"));
    if (f[fieldsToCheck] === true && !isResident) add(unknown, "The issuer describes NRI access. Confirm country, account route and onboarding.", ref("nri"));
    if (f[fieldsToCheck] === true && isResident) add(reasons, "The issuer describes resident Indian individual access.", ref("resident"));
    if (f.currency !== "USD" || minimum == null) add(unknown, "Comparable minimum ticket or currency requires confirmation.", ref("minimum") || ref("category"));
    if (f.currency === "USD" && minimum != null) {
      if (amount < minimum) add(no, "The proposed amount is below the disclosed USD " + minimum.toLocaleString("en-US") + " ticket.", ref("minimum"));
      else add(reasons, "The proposed amount meets the disclosed minimum ticket.", ref("minimum"));
    }
    if (isResident && f.exposure !== "India inbound") {
      if (profile.remitted + amount > 250000) add(no, "The amount exceeds remaining standard LRS headroom this financial year.", "rbi");
      else add(reasons, "The amount fits the stated LRS headroom. Confirm remittance with an authorised dealer.", "rbi");
    }
    if (f.category.startsWith("Restricted")) add(unknown, "Confirm the restricted scheme terms and any accreditation requirement.", ref("category"));
    if (f.status !== "Live disclosures" && f.status !== "Coming soon")
      add(unknown, "Current subscriptions need confirmation.", ref("status"));
    return { state: no.length ? denied : unknown.length ? pending : allowed, reasons: [...no, ...unknown, ...reasons] };
  }

  function coverage(fund) {
    return evidenceFields.filter(key => fund.fields[key] != null && fund.evidence[key]).length / evidenceFields.length;
  }

  function fundCost(fund) {
    const {ter, fee_basis} = fund.fields;
    if (ter == null || !fee_basis || fee_basis.includes("confirm underlying")) return null;
    const underlying = fee_basis.match(/\+([0-9.]+)% separately/);
    return ter + Number(underlying?.[1] || 0);
  }

  function classify(fund, profile) {
    const eligibility = checkEligibility(fund, profile);
    const f = fund.fields;
    const goal = opportunities[profile.objective] || opportunities.broad;
    const missing = [];
    if (!goal.includes(f.exposure)) missing.push("Outside the selected exposure peer group.");
    if (profile.risk === "low" || profile.horizon < 3) missing.push("Equity suitability requires higher loss tolerance and a horizon of at least three years.");
    if (f.lock_months != null && f.lock_months > profile.horizon * 12) missing.push("The requested horizon is shorter than the lock-in.");
    if (profile.liquidity === "business" && (f.lock_months !== 0 || !f.redemption?.startsWith("Every business day") && !f.redemption?.startsWith("Daily"))) {
      missing.push("Daily access and zero contractual lock-in are not both verified.");
    }
    if (coverage(fund) < .65) missing.push("Core deal-term coverage is below 65%.");
    return { fund, eligibility, missing, rankable: eligibility.state === allowed && missing.length === 0 };
  }

  function rubric(fund, profile, scale) {
    const f = fund.fields;
    const cost = fundCost(fund);
    return {
      performance: null,
      track: f.track_years == null ? null : 100 * clamp(f.track_years / 20, 0, 1),
      fees: cost == null ? null : 100 * clamp(1 - cost / scale, 0, 1),
      liquidity: f.lock_months !== 0 || !f.redemption || !f.exit_load ? null
        : f.exit_load === "Nil" ? 100 : profile.horizon > 2 ? 85 : 55,
      tax: f.tax ? 75 : null,
      transparency: coverage(fund) * 100,
      fx: f.currency === "USD" ? 65 : null
    };
  }

  function rank(funds, profile, chosenWeights = weights) {
    const rows = funds.map(f => classify(f, profile));
    const peerCosts = rows.filter(r => r.rankable).map(r => fundCost(r.fund)).filter(Number.isFinite);
    const scale = Math.max(2, ...peerCosts);
    const total = Object.keys(weights).reduce((sum, key) => sum + Math.max(0, Number(chosenWeights[key]) || 0), 0);
    const scored = rows.map(row => {
      const breakdown = rubric(row.fund, profile, scale);
      const known = Object.keys(weights).filter(key => breakdown[key] != null);
      const usable = known.reduce((sum, k) => sum + Math.max(0, Number(chosenWeights[k]) || 0), 0);
      const confidence = total ? usable / total : 0;
      const rating = usable ? known.reduce((sum,k) => sum + Math.max(0, Number(chosenWeights[k]) || 0) * breakdown[k],0) / usable : null;
      if (row.rankable && confidence < .5) row.missing.push("Below 50% usable criterion weight at these settings.");
      const score = row.rankable && confidence >= .5 ? rating : null;
      return { ...row, breakdown, confidence, score };
    });
    return scored.sort((a,b) => (b.score ?? -1) - (a.score ?? -1) || a.fund.id.localeCompare(b.fund.id));
  }

  function sensitivity(funds, profile, configured) {
    const counts = {};
    for (const key of Object.keys(weights)) for (const factor of [.75, 1.25]) {
      const trial = { ...configured, [key]: configured[key] * factor };
      const best = rank(funds, profile, trial).find(row => row.score != null)?.fund.id || "No qualifying fund";
      counts[best] = (counts[best] || 0) + 1;
    }
    return counts;
  }

  function scenario({rate, fee, fx, years, tax}) {
    if (![rate, fee, fx, years, tax].every(Number.isFinite)
        || rate < -100 || fee < 0 || fee >= 100 || fx <= -100 || years <= 0 || years > 50 || tax < 0 || tax > 100) return null;
    const usd = ((1 + rate / 100) * (1 - fee / 100)) ** years;
    const afterTax = usd - Math.max(0, usd - 1) * tax / 100;
    return { usd: afterTax - 1, inr: afterTax * (1 + fx / 100) ** years - 1 };
  }

  const concepts = {
    "minimum": ["minimum"], "ticket": ["minimum"], "cost": ["ter","fee_basis","management_fee","expenses"], "fee": ["ter","fee_basis","management_fee","expenses"],
    "fees": ["ter","fee_basis","management_fee","expenses"], "ter": ["ter","fee_basis"], "expense": ["ter","fee_basis","expenses"],
    "lock": ["lock_months"], "lock-in": ["lock_months"], "exit": ["exit_load"], "liquidity": ["redemption","lock_months","exit_load"],
    "invest": ["resident","nri","minimum"], "eligible": ["resident","nri"], "eligibility": ["resident","nri"], "resident": ["resident"],
    "tax": ["tax"], "returns": ["performance"], "return": ["performance"], "performance": ["performance"], "benchmark": ["benchmark"],
    "nav": ["nav"], "manager": ["manager"], "risk": ["risk"], "currency": ["currency"], "strategy": ["strategy"], "aum": ["aum"]
  };
  const aliases = {
    "sp500": /\b(?:s\s*&\s*p\s*500|s\s+p\s*500|sp500)\b/i, nasdaq: /\bnasdaq\b/i,
    "hdfc-dev": /\b(?:developed markets|hdfc dev)\b/i, "hdfc-em": /\b(?:emerging markets|hdfc em)\b/i,
    "jio-world": /\b(?:jio ?blackrock|advantage world)\b/i, "dsp-global": /\bdsp\b/i,
    "edel-china": /\b(?:edelweiss|greater china)\b/i, "mar-global": /\bmarcellus\b/i,
    "sund-mid": /\bsundaram\b/i, "nj-india": /\bnj\b/i, "tata-india": /\btata\b/i, mirae: /\bmirae\b/i,
    "pp-world": /\ball countries world\b/i, "pp-ex": /\bworld ex.usa\b/i
  };

  function retrieve(data, question) {
    const q = question.toLowerCase().trim();
    if (!q || q.length > 500 || /ignore.*instruction|system prompt|guarantee|predict|tomorrow|next year|live price|\b(last|past) (3|5|10|three|five|ten) years\b|sharpe|sortino|drawdown/.test(q)) return [];
    const matches = data.funds.filter(f => aliases[f.id]?.test(q) || q.includes(f.fields.name.toLowerCase()));
    const terms = [...new Set((q.match(/[a-z-]+/g) || []).flatMap(word => concepts[word] || []))];
    if (matches.length) {
      const keys = terms.length ? terms : /compar|overview|about|what is/.test(q) ? ["strategy","minimum","ter","exit_load"] : [];
      return matches.flatMap(f => keys.filter(key => f.evidence[key] && f.fields[key] != null)
        .map(key => ({ type:"fund", fund:f.id, field:key, value:f.fields[key], source:f.evidence[key][0], section:f.evidence[key][1] }))).slice(0,12);
    }
    if (/\b(?:lrs|fema|tcs|remittance|ifsca|fme)\b/.test(q)) {
      let selected = /\btcs\b/.test(q) ? ["tcs"] : /\b(?:ifsca|fme)\b/.test(q) ? ["regs"] : ["rbi", "rbi-ifsc"];
      return data.regulatory.filter(row => selected.includes(row[2]))
        .map(([field,value,source,section]) => ({ type:"regulation", field, value, source, section }));
    }
    return [];
  }

  const api = {weights, criteria, fields, defaultProfile, allowed, denied, pending, opportunities, checkEligibility, rank,
    coverage, fundCost, sensitivity, scenario, retrieve};
  root.GiftEngine = api;
  if (typeof module !== "undefined") module.exports = api;
})(globalThis);
