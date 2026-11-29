// TingaLens - home page: current-conditions cards. Every number comes from the published layer files.
(function () {
  const load = k => getJSON(`data/${k}.json`).catch(() => null);
  const n = o => Object.values(o).reduce((a, b) => a + b, 0);
  const card = (kicker, title, href, body, status) => `<div class="stat">
      <h3><a href="${ROOT + href}">${esc(kicker)}</a></h3>${body}</div>`;
  const tag = (cls, label, text) => `<div class="sub lab"><span class="badge ${cls}">${esc(label)}</span> ${esc(text)}</div>`;
  const line = (fig, text) => `<div><span class="fig">${esc(fig)}</span><div class="sub" style="margin:0">${esc(text)}</div></div>`;

  Promise.all(["drought", "soil", "fires", "firerisk", "vegetation", "forest", "urban", "flood", "biodiversity", "pressure", "floodprone", "minerals"].map(load)).then(([dr, so, fi, fr, ve, fo, ur, fl, bi, hp, fp, mn]) => {
    const out = [];

    // Drought: rainfall and soil moisture, districts drier than normal
    let body = "";
    if (dr) body += line(`${(dr.counts.dry || 0) + (dr.counts.very_dry || 0)} of ${n(dr.counts)}`, `districts drier than normal for rainfall, ${dr.subtitle}`);
    if (so) body += line(`${(so.counts.dry || 0) + (so.counts.very_dry || 0)} of ${n(so.counts)}`, `districts drier than normal for soil moisture, ${so.subtitle.split(",")[0]}`);
    out.push(card("Drought", "Rainfall and soil moisture", "pages/drought.html", body || line("–", "No data yet"), ["condition"]));

    // Fire: detections (observed) and the experimental estimate (modeled), kept apart
    body = "";
    if (fi) {
      const total = Object.values(fi.districts).reduce((a, x) => a + (num(x.big) || 0), 0);
      body += tag("observed", "Observed", "Satellite fire detections");
      body += line(total.toLocaleString(), `fire detections, ${fi.subtitle.split(",")[0]}`);
      body += `<div class="sub" style="margin:0">${(fi.counts.more || 0) + (fi.counts.far_more || 0)} districts above normal for the same dates in earlier years</div>`;
    }
    if (fr) body += tag("model", "Modeled risk", "Experimental estimate") + `<div class="sub" style="margin:0">${(fr.counts.p4 || 0) + (fr.counts.p5 || 0)} districts with a high estimated chance of a fire detection, ${esc(fr.subtitle)} (experimental)</div>`;
    out.push(card("Fire", "Active fires and fire probability", "pages/fire.html", body || line("–", "No data yet"), fr ? ["observed", "model"] : ["observed"]));

    // Vegetation and forest
    body = "";
    if (ve) {
      const unrated = (ve.counts.cloud || 0) + (ve.counts.few || 0), rated = n(ve.counts) - unrated, per = ve.subtitle.split(",")[0];
      body += tag("condition", "Environmental condition", per);
      body += line(`${(ve.counts.dry || 0) + (ve.counts.very_dry || 0)} of ${rated}`, "districts with below-normal greenness");
      body += `<div class="sub" style="margin:0">${rated} districts assessed. ${unrated} not rated (too cloudy, or too few earlier years).</div>`;
    }
    if (fo) {
      const years = fo.chart.x, last = years[years.length - 1];
      const ha = Object.values(fo.districts).reduce((a, x) => a + (x.v[x.v.length - 1] || 0), 0);
      const ys = fo.districts ? Object.values(fo.districts) : [], tot = j => ys.reduce((a, x) => a + (x.v[j] || 0), 0);
      const k = Math.min(3, years.length), avg = Array.from({ length: k }, (_, q) => tot(years.length - 1 - q)).reduce((a, b) => a + b, 0) / k;
      body += line(Math.round(ha).toLocaleString() + " ha", `tree cover lost across Ghana in ${last}; the average of the last ${k} years is ${Math.round(avg).toLocaleString()} ha a year`);
    }
    out.push(card("Vegetation", "Vegetation and forest change", "pages/vegetation.html", body || line("–", "No data yet"), ["condition", "observed"]));

    // planned modules: no numbers until there is real data
    const soon = () => "";   // unpublished topics are left off the home page until they have data
    if (fl) {
      const hit = Object.values(fl.districts).filter(x => !["out", "f0"].includes(x.cat)), km = hit.reduce((a, x) => a + (num(x.big) || 0), 0);
      out.push(card("Flood", "Observed flooding", "pages/flood.html", tag("observed", "Historical event", fl.subtitle)
        + line(Math.round(km).toLocaleString() + " km²", `of land seen flooded in ${hit.length} districts in this one event`)
        + (fp ? line(Math.round(Object.values(fp.districts).reduce((a, x) => a + (x.cat === "out" ? 0 : (num(x.big) || 0)), 0)).toLocaleString() + " km²", `of land flood-prone, seen under water in at least 2 years (derived by TingaLens): a different measure from the single event`) : "")
        + `<div class="sub" style="margin:0">Not a live flood map.</div>`, ["observed"]));
    } else out.push(soon("Flood", "Flooding and susceptibility", "pages/flood.html", "Satellite-observed flooding and flood-prone landscapes. No data is published yet."));
    if (hp) {
      const v = Object.values(hp.districts), xs = hp.chart.x, weighted = v.every(x => x.km2 > 0);
      const mean = j => weighted ? v.reduce((a, x) => a + x.v[j] * x.km2, 0) / v.reduce((a, x) => a + x.km2, 0) : v.reduce((a, x) => a + x.v[j], 0) / v.length;
      let b = line(mean(xs.length - 1).toFixed(2), `${weighted ? "average human modification over Ghana's land, weighted by area" : "simple average of the districts (each district counts the same, so it is higher than the area-weighted figure)"} in ${xs[xs.length - 1]} (0 to 1), up from ${mean(0).toFixed(2)} in ${xs[0]}`);
      if (ur) { const us = ur.chart.x, sum = j => Object.values(ur.districts).reduce((a, x) => a + (x.v[j] || 0), 0);
        b += line(Math.round(sum(us.length - 1)).toLocaleString() + " km²", `built-up area in ${us[us.length - 1]}, up ${Math.round((sum(us.length - 1) / sum(0) - 1) * 100)}% since ${us[0]}`); }
      out.push(card("Human pressure", "Human pressure", "pages/pressure.html", b, ["index"]));
    } else if (ur) {
      const xs = ur.chart.x, sum = j => Object.values(ur.districts).reduce((a, x) => a + (x.v[j] || 0), 0), a0 = sum(0), a1 = sum(xs.length - 1);
      out.push(card("Urban", "Urban growth", "pages/pressure.html", line(Math.round(a1).toLocaleString() + " km²", `built-up area across Ghana in ${xs[xs.length - 1]}, up ${Math.round((a1 / a0 - 1) * 100)}% since ${xs[0]}`)
        + `<div class="sub" style="margin:0">Exposure to flooding is not published yet.</div>`, ["observed"]));
    } else out.push(soon("Urban", "Urban exposure", "pages/pressure.html", "Where people and new development meet environmental hazards. No data is published yet."));
    if (bi && bi.coverage) out.push(card("Biodiversity", "Recorded species", "pages/biodiversity.html",
      line(bi.coverage.species.toLocaleString(), `species recorded in Ghana, from ${bi.coverage.records.toLocaleString()} records`), ["observed"]));
    if (mn && mn.counts) out.push(card("Minerals & Energy", "Minerals and energy resources", "pages/minerals.html",
      line(String(mn.counts.facility), "documented mines, plants and oil and gas fields")
      + line(String(mn.counts.deposit), "documented mineral deposits")
      + line(String(mn.counts.exploration), `exploration projects, from the U.S. Geological Survey (${mn.release.slice(0, 4)}). A record of documented sites, not a complete list.`), ["observed"]));
    // Discover Your Ghana: each item points to a page that exists and quotes only a published number
    const items = [];
    if (mn && mn.counts) items.push(["Natural resources", "Where are Ghana's mineral resources?", `${mn.counts.facility} documented mines, plants and oil and gas fields, ${mn.counts.deposit} documented deposits and ${mn.counts.exploration} exploration projects, from the U.S. Geological Survey. A record of documented sites, not a complete list.`, "pages/minerals.html", "Open the Minerals & Energy map"]);
    items.push(["District spotlight", "Discover your district", "Look up any of Ghana's 260 districts to see its rainfall, soil moisture, vegetation, fires and other published figures in one place.", "pages/districts.html", "Find your district"]);
    if (fo) {
      const yrs = fo.chart.x, lastY = yrs[yrs.length - 1], haL = Object.values(fo.districts).reduce((a, x) => a + (x.v[x.v.length - 1] || 0), 0);
      items.push(["Environmental insights", "Ghana's changing forests", `${Math.round(haL).toLocaleString()} hectares of tree cover were lost across Ghana in ${lastY}, measured from satellite records. See which districts lost the most.`, "pages/vegetation.html#forest", "Open the forest map"]);
    }
    if (items.length) {
      $("discover-list").innerHTML = items.map(([k, t, p, href, link]) => `<article><p class="k">${esc(k)}</p><h3>${esc(t)}</h3><p>${esc(p)}</p><a href="${ROOT + href}">${esc(link)} →</a></article>`).join("");
      $("discover").hidden = false;
    }
    $("cards").innerHTML = out.filter(Boolean).join("");
  });

  getJSON("data/site.json").then(s => {
    if (s.signup_url) { $("signup").href = s.signup_url; $("signup").hidden = false; }
  }).catch(() => {});
})();

// Under the home map: a pointer to the topic's own page, which has the tools the home map leaves out.
(function () {
  const extra = {
    biodiversity: "The species list for each district, the species explorer and the species downloads are on the",
  };
  document.addEventListener("tl:layer", e => {
    const p = TL.products[e.detail.key], el = document.getElementById("more");
    if (!p || !el) return;
    el.innerHTML = `${extra[e.detail.key] || "More detail and the notes for this map are on the"} <a href="${ROOT + p.page}#${e.detail.key}">${esc(p.module)} page</a>.`;
    el.hidden = false;
  });
})();

// "This month in Ghana": the first sentence of each section of the brief
(function () {
  if (!window.TLbrief || !document.getElementById("teaser")) return;
  TLbrief.load().then(b => {
    if (!b.sections.length) return;
    $("teaser-list").innerHTML = b.sections.slice(0, 3).map(s => `<li><strong>${esc(s.title)}, ${esc(s.when.split(",")[0])}:</strong> ${esc(s.paras[s.paras.length > 2 && /could be rated/.test(s.paras[0]) ? 1 : 0])}</li>`).join("");
    $("teaser-date").textContent = "Data as of " + TLbrief.niceDate(b.updated) + ".";
    $("teaser").hidden = false;
  }).catch(() => {});
})();

// Hero: a small live map of the latest rainfall comparison, drawn from the published drought layer (never a stored picture).
(function () {
  Promise.all([getJSON("data/districts.geojson"), getJSON("data/drought.json")]).then(([geo, d]) => {
    const col = Object.fromEntries(d.categories.map(c => [c.key, c.color]));
    let w = 180, e = -180, s = 90, n = -90;
    const polys = f => f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
    geo.features.forEach(f => polys(f).forEach(p => p[0].forEach(([lo, la]) => { w = Math.min(w, lo); e = Math.max(e, lo); s = Math.min(s, la); n = Math.max(n, la); })));
    const k = Math.cos((n + s) / 2 * Math.PI / 180), sc = Math.min(300 / ((e - w) * k), 380 / (n - s));
    const ox = (300 - (e - w) * k * sc) / 2, oy = (380 - (n - s) * sc) / 2;
    const X = lo => (ox + (lo - w) * k * sc).toFixed(1), Y = la => (oy + (n - la) * sc).toFixed(1);
    $("hero-map").innerHTML = geo.features.map(f => {
      const x = d.districts[f.properties.shapeID], path = polys(f).map(p => p.map(r => "M" + r.map(([lo, la]) => X(lo) + " " + Y(la)).join("L") + "Z").join("")).join("");
      return `<path d="${path}" fill="${x ? col[x.cat] || "#ddd" : "#ddd"}" fill-rule="evenodd"/>`;
    }).join("");
    $("hero-cap").textContent = `${d.title}, ${d.subtitle}. Open the maps.`;
    $("hero-link").hidden = false;
  }).catch(() => {});
})();
