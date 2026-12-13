var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker.js
var __defProp2 = Object.defineProperty;
var __name2 = /* @__PURE__ */ __name((target, value) => __defProp2(target, "name", { value, configurable: true }), "__name");
var __defProp22 = Object.defineProperty;
var __name22 = /* @__PURE__ */ __name2((target, value) => __defProp22(target, "name", { value, configurable: true }), "__name");
var ITEMS_KEY = "flipboard:items";
var SEEN_KEY = "flipboard:seen";
var EXCLUDE_KEY = "flipboard:exclude";
var VITOLA_KEY = "flipboard:vitolaWords";
var MAX_ITEMS = 15;
var worker_default = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname.replace(/\/+$/, "");
    if (p.endsWith("/api/rebaseline")) return handleRebaseline(request, env);
    if (p.endsWith("/api/backfill")) return handleBackfill(request, env, url);
    if (p.endsWith("/api/refresh-blend")) return handleRefreshBlend(request, env, url);
    if (p.endsWith("/api/debug-blend")) return handleDebugBlend(request, env, url);
    if (p.endsWith("/api/exclude")) return handleExclude(request, env);
    if (p.endsWith("/api/vitola-words")) return handleVitolaWords(request, env);
    if (p.endsWith("/api/items")) return handleApi(request, env, url);
    if (p.endsWith("/admin")) return html(ADMIN_HTML);
    return html(DISPLAY_HTML);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(cloverSync(env));
  }
};
function html(body) {
  return new Response(body, {
    headers: { "content-type": "text/html;charset=utf-8", "cache-control": "no-store" }
  });
}
__name(html, "html");
__name2(html, "html");
__name22(html, "html");
function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" }
  });
}
__name(json, "json");
__name2(json, "json");
__name22(json, "json");
function clean(v) {
  const s = String(v || "").trim().toUpperCase();
  return s || void 0;
}
__name(clean, "clean");
__name2(clean, "clean");
__name22(clean, "clean");
function authed(request, env) {
  const want = `Bearer ${env.AUTH_TOKEN || "6116"}`;
  return (request.headers.get("authorization") || "") === want;
}
__name(authed, "authed");
__name2(authed, "authed");
__name22(authed, "authed");
async function getItems(env) {
  return await env.TTC_KV.get(ITEMS_KEY, "json") || [];
}
__name(getItems, "getItems");
__name2(getItems, "getItems");
__name22(getItems, "getItems");
async function putItems(env, items) {
  await env.TTC_KV.put(ITEMS_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
}
__name(putItems, "putItems");
__name2(putItems, "putItems");
__name22(putItems, "putItems");
async function handleApi(request, env, url) {
  if (request.method === "GET") {
    return json(await getItems(env));
  }
  if (!authed(request, env)) return json({ error: "unauthorized" }, 401);
  if (request.method === "POST") {
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "bad json" }, 400);
    }
    const name = String(body.name || "").trim();
    if (!name) return json({ error: "name required" }, 400);
    const items = await getItems(env);
    const item = {
      id: crypto.randomUUID().slice(0, 8),
      name: name.toUpperCase(),
      wrapper: clean(body.wrapper),
      binder: clean(body.binder),
      filler: clean(body.filler),
      origin: clean(body.origin),
      ts: body.ts || Date.now()
    };
    items.unshift(item);
    await putItems(env, items);
    return json({ ok: true, item });
  }
  if (request.method === "PATCH") {
    const id = url.searchParams.get("id");
    if (!id) return json({ error: "id required" }, 400);
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "bad json" }, 400);
    }
    const items = await getItems(env);
    const item = items.find((i) => i.id === id);
    if (!item) return json({ error: "not found" }, 404);
    if (body.name !== void 0 && String(body.name).trim()) item.name = String(body.name).trim().toUpperCase();
    for (const f of ["wrapper", "binder", "filler", "origin"]) {
      if (body[f] !== void 0) item[f] = clean(body[f]);
    }
    await putItems(env, items);
    if (item.cloverId && (item.wrapper || item.binder || item.filler)) {
      const meta = { wrapper: item.wrapper, binder: item.binder, filler: item.filler };
      await env.TTC_KV.put("meta_" + item.cloverId, JSON.stringify(meta)).catch(() => {});
    }
    return json({ ok: true, item });
  }
  if (request.method === "DELETE") {
    const id = url.searchParams.get("id");
    if (!id) return json({ error: "id required" }, 400);
    const items = (await getItems(env)).filter((i) => i.id !== id);
    await putItems(env, items);
    return json({ ok: true });
  }
  return json({ error: "method not allowed" }, 405);
}
__name(handleApi, "handleApi");
__name2(handleApi, "handleApi");
__name22(handleApi, "handleApi");
async function getExcludeList(env) {
  return await env.TTC_KV.get(EXCLUDE_KEY, "json") || [];
}
__name(getExcludeList, "getExcludeList");
__name2(getExcludeList, "getExcludeList");
__name22(getExcludeList, "getExcludeList");
async function handleExclude(request, env) {
  if (request.method === "GET") {
    return json(await getExcludeList(env));
  }
  if (!authed(request, env)) return json({ error: "unauthorized" }, 401);
  const list = await getExcludeList(env);
  if (request.method === "POST") {
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "bad json, expected { name: '...' }" }, 400);
    }
    const name = String(body.name || "").trim().toUpperCase();
    if (!name) return json({ error: "name required" }, 400);
    if (!list.includes(name)) list.push(name);
    await env.TTC_KV.put(EXCLUDE_KEY, JSON.stringify(list));
    return json({ ok: true, excludeList: list });
  }
  if (request.method === "DELETE") {
    const url = new URL(request.url);
    const name = String(url.searchParams.get("name") || "").trim().toUpperCase();
    if (!name) return json({ error: "name required as ?name=" }, 400);
    const next = list.filter((n) => n !== name);
    await env.TTC_KV.put(EXCLUDE_KEY, JSON.stringify(next));
    return json({ ok: true, excludeList: next });
  }
  return json({ error: "method not allowed" }, 405);
}
__name(handleExclude, "handleExclude");
__name2(handleExclude, "handleExclude");
__name22(handleExclude, "handleExclude");
var BUILTIN_VITOLA_WORDS = [
  "corona gorda",
  "double corona",
  "doble corona",
  "gran corona",
  "petit corona",
  "petit robusto",
  "short robusto",
  "robusto grande",
  "gran toro",
  "toro grande",
  "half corona",
  "corona extra",
  "toro",
  "robusto",
  "corona",
  "churchill",
  "torpedo",
  "belicoso",
  "perfecto",
  "lancero",
  "panetela",
  "presidente",
  "rothschild",
  "lonsdale",
  "figurado",
  "piramide",
  "pyramid",
  "gordo",
  "sixty",
  "magnum"
];
async function getVitolaWords(env) {
  const custom = await env.TTC_KV.get(VITOLA_KEY, "json") || [];
  return [.../* @__PURE__ */ new Set([...BUILTIN_VITOLA_WORDS, ...custom.map((w) => String(w).toLowerCase())])];
}
__name(getVitolaWords, "getVitolaWords");
__name2(getVitolaWords, "getVitolaWords");
__name22(getVitolaWords, "getVitolaWords");
async function getCustomVitolaWords(env) {
  return await env.TTC_KV.get(VITOLA_KEY, "json") || [];
}
__name(getCustomVitolaWords, "getCustomVitolaWords");
__name2(getCustomVitolaWords, "getCustomVitolaWords");
__name22(getCustomVitolaWords, "getCustomVitolaWords");
async function handleVitolaWords(request, env) {
  if (request.method === "GET") {
    const custom2 = await getCustomVitolaWords(env);
    return json({ builtin: BUILTIN_VITOLA_WORDS, custom: custom2 });
  }
  if (!authed(request, env)) return json({ error: "unauthorized" }, 401);
  const custom = await getCustomVitolaWords(env);
  if (request.method === "POST") {
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "bad json, expected { word: '...' }" }, 400);
    }
    const word = String(body.word || "").trim().toLowerCase();
    if (!word) return json({ error: "word required" }, 400);
    if (!custom.includes(word)) custom.push(word);
    await env.TTC_KV.put(VITOLA_KEY, JSON.stringify(custom));
    return json({ ok: true, custom });
  }
  if (request.method === "DELETE") {
    const url = new URL(request.url);
    const word = String(url.searchParams.get("word") || "").trim().toLowerCase();
    if (!word) return json({ error: "word required as ?word=" }, 400);
    const next = custom.filter((w) => w !== word);
    await env.TTC_KV.put(VITOLA_KEY, JSON.stringify(next));
    return json({ ok: true, custom: next });
  }
  return json({ error: "method not allowed" }, 405);
}
__name(handleVitolaWords, "handleVitolaWords");
__name2(handleVitolaWords, "handleVitolaWords");
__name22(handleVitolaWords, "handleVitolaWords");
async function handleDebugBlend(request, env, url) {
  if (!authed(request, env)) return json({ error: "unauthorized" }, 401);
  const name = url.searchParams.get("name");
  if (!name) return json({ error: "pass a name, e.g. ?name=JOYA DE NICARAGUA ANTANO" }, 400);
  let status, results, rawPreview, source, searchedFor;
  try {
    const r = await searchSnippets(name);
    status = r.status;
    results = r.results;
    rawPreview = r.rawPreview;
    source = r.source;
    searchedFor = r.searchedFor;
  } catch (e) {
    return json({ error: "fetch to duckduckgo failed", detail: String(e.message || e) }, 500);
  }
  const parsed = extractBlendFromResults(results);
  return json({
    searchedFor,
    searchStatus: status,
    source,
    resultCount: results.length,
    results,
    rawPreview,
    parsed
  });
}
__name(handleDebugBlend, "handleDebugBlend");
__name2(handleDebugBlend, "handleDebugBlend");
__name22(handleDebugBlend, "handleDebugBlend");
async function handleRefreshBlend(request, env, url) {
  if (!authed(request, env)) return json({ error: "unauthorized" }, 401);
  if (request.method !== "POST") return json({ error: "use POST" }, 405);
  const force = url && url.searchParams.get("force") === "1";
  const limitParam = url && Number(url.searchParams.get("limit"));
  const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 5) : 5;
  const offsetParam = url && Number(url.searchParams.get("offset"));
  const startOffset = Number.isFinite(offsetParam) && offsetParam >= 0 ? offsetParam : 0;
  const items = await getItems(env);
  const targetId = url && url.searchParams.get("id");
  const candidateIdx = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (targetId) {
      if (it.id === targetId) candidateIdx.push(i);
      continue;
    }
    if (force || !it.wrapper && !it.binder && !it.filler) candidateIdx.push(i);
  }
  const toProcess = candidateIdx.slice(startOffset, startOffset + limit);
  let updated = 0;
  let searched = 0;
  let noMatchFound = 0;
  for (const idx of toProcess) {
    if (searched > 0) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
    const it = items[idx];
    searched++;
    let found;
    try {
      found = await blendSearch(it.name);
    } catch (e) {
      found = {};
    }
    if (found.wrapper || found.binder || found.filler) {
      Object.assign(it, found);
      updated++;
    } else {
      noMatchFound++;
    }
  }
  await putItems(env, items);
  const nextOffset = startOffset + toProcess.length;
  const remaining = Math.max(0, candidateIdx.length - nextOffset);
  return json({
    ok: true,
    forced: force,
    candidateCount: candidateIdx.length,
    searched,
    updated,
    noMatchFound,
    total: items.length,
    nextOffset: remaining > 0 ? nextOffset : void 0,
    remaining,
    note: remaining > 0 ? `Processed ${searched} items (offset ${startOffset}). ${remaining} left \u2014 run again with ?offset=${nextOffset}${force ? "&force=1" : ""}&limit=${limit} to continue. Existing data is never cleared; items where no match was found keep whatever they already had.` : "All candidates processed. Existing data is never cleared \u2014 items with no match keep whatever they already had."
  });
}
__name(handleRefreshBlend, "handleRefreshBlend");
__name2(handleRefreshBlend, "handleRefreshBlend");
__name22(handleRefreshBlend, "handleRefreshBlend");
async function handleBackfill(request, env, url) {
  if (!authed(request, env)) return json({ error: "unauthorized" }, 401);
  if (request.method !== "POST") return json({ error: "use POST" }, 405);
  const sinceParam = url.searchParams.get("since");
  const sinceMs = sinceParam ? Number(sinceParam) : Date.now() - 24 * 60 * 60 * 1e3;
  if (!Number.isFinite(sinceMs)) return json({ error: "since must be epoch ms" }, 400);
  const result = await cloverBackfill(env, sinceMs);
  return json(result, result.ok ? 200 : 400);
}
__name(handleBackfill, "handleBackfill");
__name2(handleBackfill, "handleBackfill");
__name22(handleBackfill, "handleBackfill");
async function handleRebaseline(request, env) {
  if (!authed(request, env)) return json({ error: "unauthorized" }, 401);
  if (request.method !== "POST") return json({ error: "use POST" }, 405);
  if (!env.CLOVER_MID || !env.CLOVER_TOKEN) {
    return json({ ok: false, error: "Clover not configured" }, 400);
  }
  let cloverItems;
  try {
    cloverItems = await fetchCloverItems(env);
  } catch (e) {
    return json({ ok: false, error: String(e.message || e) }, 400);
  }
  const seenRaw = await env.TTC_KV.get(SEEN_KEY, "json");
  const seen = normalizeSeen(seenRaw, cloverItems);
  let added = 0;
  for (const c of cloverItems) {
    if (!(c.id in seen)) {
      seen[c.id] = { stock: currentStock(c) };
      added++;
    }
  }
  await env.TTC_KV.put(SEEN_KEY, JSON.stringify(seen));
  return json({ ok: true, cloverCatalogSize: cloverItems.length, newlyBaselined: added, seenTotal: Object.keys(seen).length });
}
__name(handleRebaseline, "handleRebaseline");
__name2(handleRebaseline, "handleRebaseline");
__name22(handleRebaseline, "handleRebaseline");
async function fetchCloverItems(env) {
  const resp = await fetch(
    `https://api.clover.com/v3/merchants/${env.CLOVER_MID}/items?limit=1000&expand=itemStock,categories`,
    { headers: { authorization: `Bearer ${env.CLOVER_TOKEN}` } }
  );
  if (!resp.ok) {
    const body = await resp.text().catch(() => "");
    throw new Error(`clover fetch failed: ${resp.status}${body ? " \u2014 " + body.slice(0, 300) : ""}`);
  }
  const data = await resp.json();
  const all = data.elements || [];
  const excludeList = await getExcludeList(env);
  return all.filter((item) => !isExcluded(item, excludeList)).map((item) => {
    item._category = classifyCategory(item);
    return item;
  }).filter((item) => item._category);
}
__name(fetchCloverItems, "fetchCloverItems");
__name2(fetchCloverItems, "fetchCloverItems");
__name22(fetchCloverItems, "fetchCloverItems");
function isExcluded(item, excludeList) {
  const name = String(item.name || "").toUpperCase();
  return excludeList.some((ex) => name.includes(ex));
}
__name(isExcluded, "isExcluded");
__name2(isExcluded, "isExcluded");
__name22(isExcluded, "isExcluded");
function classifyCategory(item) {
  const cats = (item.categories?.elements || []).map((c) => (c.name || "").trim().toLowerCase());
  if (cats.includes("cigar") || cats.includes("cigars")) return "cigar";
  if (cats.some((c) => c.indexOf("tobacco") !== -1)) return "pipe-tobacco";
  return null;
}
__name(classifyCategory, "classifyCategory");
__name2(classifyCategory, "classifyCategory");
__name22(classifyCategory, "classifyCategory");
function lastTouched(cloverItem) {
  return Math.max(cloverItem.modifiedTime || 0, cloverItem.itemStock?.modifiedTime || 0);
}
__name(lastTouched, "lastTouched");
__name2(lastTouched, "lastTouched");
__name22(lastTouched, "lastTouched");
function currentStock(cloverItem) {
  return cloverItem.itemStock?.stockCount ?? cloverItem.stockCount ?? 0;
}
__name(currentStock, "currentStock");
__name2(currentStock, "currentStock");
__name22(currentStock, "currentStock");
function wasRestock(prevStock, curStock) {
  return prevStock <= 0 && curStock > 0;
}
__name(wasRestock, "wasRestock");
__name2(wasRestock, "wasRestock");
__name22(wasRestock, "wasRestock");
function normalizeSeen(seenRaw, cloverItems) {
  const byId = new Map(cloverItems.map((c) => [c.id, c]));
  if (Array.isArray(seenRaw)) {
    const map2 = {};
    for (const id of seenRaw) {
      const item = byId.get(id);
      map2[id] = { stock: item ? currentStock(item) : 0 };
    }
    return map2;
  }
  const map = {};
  for (const [id, val] of Object.entries(seenRaw || {})) {
    if (typeof val === "number") {
      const item = byId.get(id);
      map[id] = { stock: item ? currentStock(item) : 0 };
    } else {
      map[id] = val;
    }
  }
  return map;
}
__name(normalizeSeen, "normalizeSeen");
__name2(normalizeSeen, "normalizeSeen");
__name22(normalizeSeen, "normalizeSeen");
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
function stripTags(s) {
  return s.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
}
__name(stripTags, "stripTags");
__name2(stripTags, "stripTags");
__name22(stripTags, "stripTags");
var SEARCH_TIMEOUT_MS = 5000;
function fetchWithTimeout(url, opts, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...opts, signal: controller.signal }).finally(() => clearTimeout(timer));
}
__name(fetchWithTimeout, "fetchWithTimeout");
__name2(fetchWithTimeout, "fetchWithTimeout");
__name22(fetchWithTimeout, "fetchWithTimeout");
async function ddgHtmlPost(q) {
  const r = await fetchWithTimeout("https://html.duckduckgo.com/html/", {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "user-agent": UA
    },
    body: "q=" + encodeURIComponent(q)
  }, SEARCH_TIMEOUT_MS);
  const text = await r.text().catch(() => "");
  const results = [];
  const blockRe = /<a[^>]*class="result__a"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<a[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;
  let m;
  while ((m = blockRe.exec(text)) && results.length < 6) {
    results.push({ title: stripTags(m[1]), snippet: stripTags(m[2]) });
  }
  return { status: r.status, results, rawText: text };
}
__name(ddgHtmlPost, "ddgHtmlPost");
__name2(ddgHtmlPost, "ddgHtmlPost");
__name22(ddgHtmlPost, "ddgHtmlPost");
async function ddgLiteGet(q) {
  const r = await fetchWithTimeout("https://lite.duckduckgo.com/lite/?q=" + encodeURIComponent(q), {
    headers: { "user-agent": UA }
  }, SEARCH_TIMEOUT_MS);
  const text = await r.text().catch(() => "");
  const results = [];
  const rowRe = /<a[^>]*class="result-link"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<td[^>]*class="result-snippet"[^>]*>([\s\S]*?)<\/td>/g;
  let m;
  while ((m = rowRe.exec(text)) && results.length < 6) {
    results.push({ title: stripTags(m[1]), snippet: stripTags(m[2]) });
  }
  return { status: r.status, results, rawText: text };
}
__name(ddgLiteGet, "ddgLiteGet");
__name2(ddgLiteGet, "ddgLiteGet");
__name22(ddgLiteGet, "ddgLiteGet");
function stripSize(name) {
  return String(name).replace(/\b\d+(?:\.\d+)?(?:\s+\d+\/\d+)?\s*[xX]\s*\d+(?:\.\d+)?\b/g, " ").replace(/\s{2,}/g, " ").trim();
}
__name(stripSize, "stripSize");
__name2(stripSize, "stripSize");
__name22(stripSize, "stripSize");
function stripSizeForSearch(name) {
  return stripSize(name);
}
__name(stripSizeForSearch, "stripSizeForSearch");
__name2(stripSizeForSearch, "stripSizeForSearch");
__name22(stripSizeForSearch, "stripSizeForSearch");
function stripVitolaWord(name, vitolaWords) {
  let s = name;
  const sorted = [...vitolaWords].sort((a, b) => b.split(" ").length - a.split(" ").length || b.length - a.length);
  for (const v of sorted) {
    const re = new RegExp("\\s+" + v.replace(/\s+/g, "\\s+") + "$", "i");
    if (re.test(s)) {
      s = s.replace(re, "").trim();
      break;
    }
  }
  return s;
}
__name(stripVitolaWord, "stripVitolaWord");
__name2(stripVitolaWord, "stripVitolaWord");
__name22(stripVitolaWord, "stripVitolaWord");
function dedupeItemsByLine(items, vitolaWords) {
  const seenKeys = /* @__PURE__ */ new Set();
  const result = [];
  for (const it of items) {
    const key = stripVitolaWord(stripSize(it.name), vitolaWords || []).toUpperCase();
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    result.push(it);
  }
  return result;
}
__name(dedupeItemsByLine, "dedupeItemsByLine");
__name2(dedupeItemsByLine, "dedupeItemsByLine");
__name22(dedupeItemsByLine, "dedupeItemsByLine");
function findResultMarkupPreview(text) {
  if (!text) return "";
  const idx = text.search(/class="result/);
  if (idx === -1) return text.slice(0, 1500);
  const start = Math.max(0, idx - 200);
  return text.slice(start, start + 2e3);
}
__name(findResultMarkupPreview, "findResultMarkupPreview");
__name2(findResultMarkupPreview, "findResultMarkupPreview");
__name22(findResultMarkupPreview, "findResultMarkupPreview");
async function searchSnippets(name) {
  const cleanName = stripSizeForSearch(name);
  const halfwheelQ = cleanName + " wrapper binder filler site:halfwheel.com";
  const hwFirst = await ddgHtmlPost(halfwheelQ).catch(() => ({ status: 0, results: [], rawText: "" }));
  if (hwFirst.results.length > 0) {
    return { status: hwFirst.status, results: hwFirst.results, source: "html-post-halfwheel", searchedFor: cleanName };
  }
  const hwSecond = await ddgLiteGet(halfwheelQ).catch(() => ({ status: 0, results: [], rawText: "" }));
  if (hwSecond.results.length > 0) {
    return { status: hwSecond.status, results: hwSecond.results, source: "lite-halfwheel", searchedFor: cleanName };
  }
  const q = cleanName + " cigar wrapper binder filler tasting notes";
  const first = await ddgHtmlPost(q).catch(() => ({ status: 0, results: [], rawText: "" }));
  if (first.results.length > 0) {
    return { status: first.status, results: first.results, source: "html-post", searchedFor: cleanName };
  }
  const second = await ddgLiteGet(q).catch(() => ({ status: 0, results: [], rawText: "" }));
  if (second.results.length > 0) {
    return { status: second.status, results: second.results, source: "lite", searchedFor: cleanName };
  }
  return {
    status: second.status || first.status,
    results: [],
    source: "none",
    searchedFor: cleanName,
    rawPreview: findResultMarkupPreview(second.rawText || first.rawText || "")
  };
}
__name(searchSnippets, "searchSnippets");
__name2(searchSnippets, "searchSnippets");
__name22(searchSnippets, "searchSnippets");
var FIELD_PATTERNS = {
  wrapper: [
    /[Ww]rapper[:\s]+(?:is\s+)?(?:an?\s+)?([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,3})/,
    /[Ww]rapped\s+(?:in|with)\s+(?:an?\s+)?([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,3})/,
    /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,2})\s+[Ww]rapper\b/
  ],
  binder: [
    /[Bb]inder[:\s]+(?:is\s+)?(?:an?\s+)?([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,3})/,
    /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,2})\s+[Bb]inder\b/
  ],
  filler: [
    /[Ff]iller[:\s]+(?:is\s+)?(?:an?\s+)?([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,3})/,
    /[Ff]illed\s+with\s+(?:an?\s+)?([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,3})/,
    /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,2})\s+[Ff]iller\b/
  ]
};
var FIELD_STOPWORDS = /* @__PURE__ */ new Set([
  "The",
  "A",
  "An",
  "Its",
  "This",
  "That",
  "Some",
  "With",
  "And",
  "Made",
  "Premium",
  "From",
  "Using",
  "Has",
  "For",
  "Dark",
  "Full",
  "Rich",
  "Bold",
  "Buy",
  "Shop",
  "Free",
  "Shipping",
  "Online",
  "Prices",
  "Best",
  "Fast",
  "Fresh",
  "Delivers",
  "Expect",
  "Offering",
  "Crafted",
  "Enjoy",
  "Experience",
  "Notes",
  "Tasting",
  "Smoking",
  "Smooth",
  "Steady",
  "Balanced",
  "Classic",
  "Strong",
  "Choice",
  "Customers",
  "Looking",
  "Reliable",
  "Great",
  "New",
  "Aged",
  "Long",
  "Short",
  "Medium",
  "Strength",
  "Character",
  "Construction",
  "Draw",
  "Finish",
  "Woven",
  "Through",
  "Delivering",
  "Providing",
  "Featuring",
  "Unique",
  "Texture",
  "Satisfying",
  "Every",
  "All",
  "Lounge",
  "Leaf",
  "Cibao",
  "Wrapper",
  "Binder",
  "Filler",
  "Wrapped",
  "Bound",
  "Filled"
]);
var TOBACCO_VOCAB = /* @__PURE__ */ new Set([
  "nicaraguan", "nicaragua", "dominican", "honduran", "honduras", "cuban", "cuba",
  "mexican", "mexico", "ecuadorian", "ecuador", "brazilian", "brazil", "cameroon",
  "connecticut", "pennsylvania", "indonesian", "indonesia", "sumatra", "sumatran",
  "jalapa", "esteli", "condega", "ometepe", "jamastran", "olancho", "andres", "piloto",
  "corojo", "criollo", "habano", "oscuro", "maduro", "natural", "claro", "candela",
  "colorado", "shade", "rosado", "broadleaf", "cubano", "nacional", "negro", "viso",
  "ligero", "seco", "volado", "fernandez", "aj"
]);
function looksLikeTobaccoTerm(words) {
  return words.some((w) => TOBACCO_VOCAB.has(w.toLowerCase()));
}
__name(looksLikeTobaccoTerm, "looksLikeTobaccoTerm");
__name2(looksLikeTobaccoTerm, "looksLikeTobaccoTerm");
__name22(looksLikeTobaccoTerm, "looksLikeTobaccoTerm");
function extractField(text, field) {
  for (const re of FIELD_PATTERNS[field]) {
    const m = text.match(re);
    if (m && m[1]) {
      let words = m[1].trim().split(/\s+/);
      while (words.length > 1 && FIELD_STOPWORDS.has(words[0])) words.shift();
      while (words.length > 1 && FIELD_STOPWORDS.has(words[words.length - 1])) words.pop();
      if (words.length >= 1 && !words.every((w) => FIELD_STOPWORDS.has(w)) && looksLikeTobaccoTerm(words)) {
        return words.join(" ").toUpperCase();
      }
    }
  }
  return void 0;
}
__name(extractField, "extractField");
__name2(extractField, "extractField");
__name22(extractField, "extractField");
function extractBlendFromResults(results) {
  const out = {};
  for (const item of results) {
    const text = ((item.title || "") + " " + (item.snippet || "")).trim();
    if (!out.wrapper) {
      const w = extractField(text, "wrapper");
      if (w) out.wrapper = w;
    }
    if (!out.binder) {
      const b = extractField(text, "binder");
      if (b) out.binder = b;
    }
    if (!out.filler) {
      const f = extractField(text, "filler");
      if (f) out.filler = f;
    }
    if (out.wrapper && out.binder && out.filler) break;
  }
  return out;
}
__name(extractBlendFromResults, "extractBlendFromResults");
__name2(extractBlendFromResults, "extractBlendFromResults");
__name22(extractBlendFromResults, "extractBlendFromResults");
async function blendSearch(name) {
  let found;
  try {
    const { results } = await searchSnippets(name);
    found = extractBlendFromResults(results);
  } catch (e) {
    found = {};
  }
  const nameHint = wrapperHintFromName(name);
  if (nameHint) found.wrapper = nameHint;
  return found;
}
__name(blendSearch, "blendSearch");
__name2(blendSearch, "blendSearch");
__name22(blendSearch, "blendSearch");
var WRAPPER_NAME_HINTS = [
  [/\bCONNECTICUT\b|\bCONN\b/i, "Connecticut"],
  [/\bHABANO\b/i, "Habano"],
  [/\bMADURO\b/i, "Maduro"],
  [/\bCANDELA\b/i, "Candela"],
  [/\bNATURAL\b/i, "Natural"],
  [/\bSUMATRA\b/i, "Sumatra"],
  [/\bCRIOLLO\b/i, "Criollo"],
  [/\bCOROJO\b/i, "Corojo"],
  [/\bBROADLEAF\b/i, "Broadleaf"],
  [/\bCAMEROON\b/i, "Cameroon"],
  [/\bOSCURO\b/i, "Oscuro"]
];
function wrapperHintFromName(name) {
  if (!name) return void 0;
  for (const [re, label] of WRAPPER_NAME_HINTS) {
    if (re.test(name)) return label.toUpperCase();
  }
  return void 0;
}
__name(wrapperHintFromName, "wrapperHintFromName");
__name2(wrapperHintFromName, "wrapperHintFromName");
async function lookupBlend(env, cloverId, name) {
  const meta = await env.TTC_KV.get("meta_" + cloverId, "json").catch(() => null);
  const out = {};
  if (meta) {
    if (meta.wrapper) out.wrapper = String(meta.wrapper).toUpperCase();
    if (meta.binder) out.binder = String(meta.binder).toUpperCase();
    if (meta.filler) out.filler = String(meta.filler).toUpperCase();
  }
  const nameHint = wrapperHintFromName(name);
  if (nameHint && out.wrapper !== nameHint) {
    out.wrapper = nameHint;
    if (!meta || meta.wrapper !== nameHint) {
      const toSave = Object.assign({}, meta || {}, { wrapper: nameHint });
      await env.TTC_KV.put("meta_" + cloverId, JSON.stringify(toSave)).catch(() => {
      });
      meta && (meta.wrapper = nameHint);
    }
  }
  if (!out.binder && !out.filler && name) {
    const found = await blendSearch(name);
    const merged = {};
    if (!out.wrapper && found.wrapper) merged.wrapper = found.wrapper;
    if (found.binder) merged.binder = found.binder;
    if (found.filler) merged.filler = found.filler;
    if (merged.wrapper || merged.binder || merged.filler) {
      Object.assign(out, merged);
      const toSave = Object.assign({}, meta || {}, out.wrapper ? { wrapper: out.wrapper } : {}, merged);
      await env.TTC_KV.put("meta_" + cloverId, JSON.stringify(toSave)).catch(() => {
      });
    }
  }
  return out;
}
__name(lookupBlend, "lookupBlend");
__name2(lookupBlend, "lookupBlend");
__name22(lookupBlend, "lookupBlend");
async function searchPipeTobaccoSnippets(name) {
  const cleanName = stripSizeForSearch(name);
  const q = cleanName + " site:tobaccoreviews.com room note";
  const first = await ddgHtmlPost(q).catch(() => ({ status: 0, results: [], rawText: "" }));
  if (first.results.length > 0) return { results: first.results, source: "html-post-tobaccoreviews" };
  const second = await ddgLiteGet(q).catch(() => ({ status: 0, results: [], rawText: "" }));
  if (second.results.length > 0) return { results: second.results, source: "lite-tobaccoreviews" };
  return { results: [], source: "none" };
}
__name(searchPipeTobaccoSnippets, "searchPipeTobaccoSnippets");
__name2(searchPipeTobaccoSnippets, "searchPipeTobaccoSnippets");
__name22(searchPipeTobaccoSnippets, "searchPipeTobaccoSnippets");
var ROOM_NOTE_PATTERN = /room[\s-]?note[:\s]+([A-Za-z][A-Za-z0-9 \/\.\-]{1,28})/i;
function extractRoomNote(results) {
  for (const item of results) {
    const text = ((item.title || "") + " " + (item.snippet || "")).trim();
    const m = text.match(ROOM_NOTE_PATTERN);
    if (m && m[1]) {
      const val = m[1].trim().replace(/[.,;]+$/, "");
      if (val.length >= 2) return val.toUpperCase();
    }
  }
  return void 0;
}
__name(extractRoomNote, "extractRoomNote");
__name2(extractRoomNote, "extractRoomNote");
__name22(extractRoomNote, "extractRoomNote");
async function roomNoteSearch(name) {
  try {
    const { results } = await searchPipeTobaccoSnippets(name);
    return extractRoomNote(results);
  } catch (e) {
    return void 0;
  }
}
__name(roomNoteSearch, "roomNoteSearch");
__name2(roomNoteSearch, "roomNoteSearch");
__name22(roomNoteSearch, "roomNoteSearch");
async function lookupPipeTobaccoMeta(env, cloverId, name) {
  const meta = await env.TTC_KV.get("meta_" + cloverId, "json").catch(() => null);
  const out = {};
  if (meta) {
    if (meta.type) out.type = String(meta.type).toUpperCase();
    if (meta.strength) out.strength = meta.strength;
    if (meta.roomNote) out.roomNote = String(meta.roomNote).toUpperCase();
  }
  if (!out.roomNote && name) {
    const found = await roomNoteSearch(name);
    if (found) {
      out.roomNote = found;
      const toSave = Object.assign({}, meta || {}, { roomNote: found });
      await env.TTC_KV.put("meta_" + cloverId, JSON.stringify(toSave)).catch(() => {
      });
    }
  }
  return out;
}
__name(lookupPipeTobaccoMeta, "lookupPipeTobaccoMeta");
__name2(lookupPipeTobaccoMeta, "lookupPipeTobaccoMeta");
__name22(lookupPipeTobaccoMeta, "lookupPipeTobaccoMeta");
async function cloverSync(env) {
  if (!env.CLOVER_MID || !env.CLOVER_TOKEN) return;
  const cloverItems = await fetchCloverItems(env).catch(() => null);
  if (!cloverItems) return;
  const seenRaw = await env.TTC_KV.get(SEEN_KEY, "json");
  if (seenRaw === null) {
    const map = {};
    for (const c of cloverItems) map[c.id] = { stock: currentStock(c) };
    await env.TTC_KV.put(SEEN_KEY, JSON.stringify(map));
    return;
  }
  const seen = normalizeSeen(seenRaw, cloverItems);
  const changed = cloverItems.filter((c) => {
    const prev = seen[c.id];
    if (!prev) return true;
    return wasRestock(prev.stock, currentStock(c));
  });
  let items = await getItems(env);
  let itemsChanged = false;
  if (changed.length > 0) {
    for (const c of changed) {
      const extra = c._category === "pipe-tobacco" ? await lookupPipeTobaccoMeta(env, c.id, c.name) : await lookupBlend(env, c.id, c.name);
      items.unshift({
        id: c.id.slice(0, 8),
        cloverId: c.id,
        category: c._category,
        name: String(c.name || "").toUpperCase(),
        ts: Date.now(),
        ...extra
      });
    }
    itemsChanged = true;
  }
  const stockById = new Map(cloverItems.map((c) => [c.id.slice(0, 8), currentStock(c)]));
  const beforeCount = items.length;
  items = items.filter((it) => {
    const stock = stockById.get(it.id);
    if (stock === void 0) return true;
    return stock > 0;
  });
  if (items.length !== beforeCount) itemsChanged = true;
  const beforeDedupeCount = items.length;
  const vitolaWords = await getVitolaWords(env);
  items = dedupeItemsByLine(items, vitolaWords);
  if (items.length !== beforeDedupeCount) itemsChanged = true;
  const RETRY_CAP = 3;
  let retried = 0;
  for (const it of items) {
    if (retried >= RETRY_CAP) break;
    if (it.category === "pipe-tobacco") {
      if (it.roomNote) continue;
      retried++;
      if (retried > 1) await new Promise((resolve) => setTimeout(resolve, 1500));
      const found = await roomNoteSearch(it.name).catch(() => void 0);
      if (found) {
        it.roomNote = found;
        itemsChanged = true;
      }
      continue;
    }
    if (it.wrapper || it.binder || it.filler) continue;
    retried++;
    if (retried > 1) await new Promise((resolve) => setTimeout(resolve, 1500));
    const found = await blendSearch(it.name).catch(() => ({}));
    if (found.wrapper || found.binder || found.filler) {
      Object.assign(it, found);
      itemsChanged = true;
    }
  }
  if (itemsChanged) {
    await putItems(env, items);
  }
  for (const c of cloverItems) seen[c.id] = { stock: currentStock(c) };
  await env.TTC_KV.put(SEEN_KEY, JSON.stringify(seen));
}
__name(cloverSync, "cloverSync");
__name2(cloverSync, "cloverSync");
__name22(cloverSync, "cloverSync");
async function cloverBackfill(env, sinceMs) {
  if (!env.CLOVER_MID || !env.CLOVER_TOKEN) {
    return { ok: false, error: "Clover not configured (missing CLOVER_MID/CLOVER_TOKEN secrets)" };
  }
  let cloverItems;
  try {
    cloverItems = await fetchCloverItems(env);
  } catch (e) {
    return { ok: false, error: String(e.message || e) };
  }
  let items = await getItems(env);
  const existingIds = new Set(items.map((i) => i.id));
  const seenRaw = await env.TTC_KV.get(SEEN_KEY, "json");
  const seenNeverExisted = seenRaw === null;
  const seen = normalizeSeen(seenRaw, cloverItems);
  const candidates = cloverItems.filter((i) => lastTouched(i) >= sinceMs);
  const notOnBoard = candidates.filter((i) => !existingIds.has(i.id.slice(0, 8)));
  const toAdd = notOnBoard.filter((i) => {
    const prev = seen[i.id];
    if (!prev) return true;
    return wasRestock(prev.stock, currentStock(i));
  });
  let matchedBlend = 0;
  for (const f of toAdd) {
    const blend = f._category === "pipe-tobacco" ? await lookupPipeTobaccoMeta(env, f.id, f.name) : await lookupBlend(env, f.id, f.name);
    if (Object.keys(blend).length > 0) matchedBlend++;
    items.unshift({
      id: f.id.slice(0, 8),
      cloverId: f.id,
      category: f._category,
      name: String(f.name || "").toUpperCase(),
      ts: lastTouched(f) || Date.now(),
      ...blend
    });
  }
  for (const c of candidates) seen[c.id] = { stock: currentStock(c) };
  let baselinedRest = 0;
  if (seenNeverExisted) {
    for (const c of cloverItems) {
      if (!(c.id in seen)) {
        seen[c.id] = { stock: currentStock(c) };
        baselinedRest++;
      }
    }
  }
  const dedupedCount0 = items.length;
  const vitolaWords = await getVitolaWords(env);
  items = dedupeItemsByLine(items, vitolaWords);
  const dedupedRemoved = dedupedCount0 - items.length;
  await putItems(env, items);
  await env.TTC_KV.put(SEEN_KEY, JSON.stringify(seen));
  return {
    ok: true,
    cloverModifiedSinceCutoff: candidates.length,
    added: toAdd.length,
    matchedBlendData: matchedBlend,
    skippedAlreadyOnBoard: candidates.length - notOnBoard.length,
    skippedNotARestock: notOnBoard.length - toAdd.length,
    dedupedRemoved,
    baselinedRestOfCatalog: seenNeverExisted ? baselinedRest : void 0,
    names: toAdd.map((i) => String(i.name || "").toUpperCase()),
    note: toAdd.length > MAX_ITEMS ? `Board only rotates the most recent ${MAX_ITEMS} arrivals \u2014 the oldest ${toAdd.length - MAX_ITEMS} of these won't display, though they were still recorded.` : void 0
  };
}
__name(cloverBackfill, "cloverBackfill");
__name2(cloverBackfill, "cloverBackfill");
__name22(cloverBackfill, "cloverBackfill");
var DISPLAY_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>TTC \u2014 New Arrivals</title>
<style>
  :root{
    --bg:#0a0a0a; --tile:#161616; --tile-edge:#000;
    --ink:#e8e4d8; --gold:#c9a84c; --teal:#259f8a;
  }
  *{margin:0;padding:0;box-sizing:border-box}
  html,body{height:100%}
  body{
    background:var(--bg); color:var(--ink);
    font-family:'JetBrains Mono','Roboto Mono',Consolas,monospace;
    display:flex; flex-direction:row; align-items:stretch; justify-content:center;
    padding-top:1.6vh;
    padding-bottom:5vh;
    overflow:hidden; cursor:none;
  }
  #board-col{display:flex; flex-direction:column; align-items:center; flex:1; min-width:0; order:2}
  #img-panel{ order:1; align-self:stretch; margin-top:0; }
  #brand{
    letter-spacing:.45em; font-size:clamp(10px,1.4vw,18px); color:var(--gold);
    margin-bottom:2.2vh; opacity:.85; text-transform:uppercase;
  }
  #legend{
    align-self:flex-start; margin-left:1.6vh; margin-bottom:1.4vh; text-align:left;
    font-size:clamp(8px,1vw,13px); color:var(--gold); opacity:.8;
    line-height:1.6; letter-spacing:.05em; text-transform:uppercase;
  }
  #board{display:flex; flex-direction:column; gap:.55vh}
  .row{display:flex; gap:.35vw; justify-content:center}
  .tile{
    position:relative;
    width:var(--tw); height:var(--th);
    background:var(--tile);
    border-radius:.35vw;
    border:1px solid rgba(255,255,255,.5);
    box-shadow:0 .25vh .6vh rgba(0,0,0,.7), inset 0 0 0 1px #000;
    overflow:hidden;
    perspective:200px;
  }
  .tile::after{ /* split line */
    content:""; position:absolute; left:0; right:0; top:50%;
    height:2px; background:var(--tile-edge); transform:translateY(-1px); z-index:5;
  }
  .half{
    position:absolute; left:0; width:100%; height:50%; overflow:hidden;
  }
  .half.top{top:0;
    background:linear-gradient(180deg,#1d1d1d 0%,#141414 100%)}
  .half.bottom{bottom:0;
    background:linear-gradient(180deg,#121212 0%,#0d0d0d 100%)}
  .half span{
    position:absolute; left:0; width:100%; height:200%;
    display:flex; align-items:center; justify-content:center;
    font-size:calc(var(--th) * .78); font-weight:700;
  }
  .half.top span{top:0}
  .half.bottom span{bottom:0}
  .flap{
    position:absolute; left:0; top:0; width:100%; height:50%; overflow:hidden;
    background:linear-gradient(180deg,#222 0%,#161616 100%);
    transform-origin:bottom; z-index:6; backface-visibility:hidden;
    transform:rotateX(0); display:none;
  }
  .flap span{
    position:absolute; left:0; top:0; width:100%; height:200%;
    display:flex; align-items:center; justify-content:center;
    font-size:calc(var(--th) * .78); font-weight:700;
  }
  .tile.flip .flap, .tile.flipB .flap{display:flex; animation:fold var(--step) linear forwards}
  @keyframes fold{from{transform:rotateX(0)}to{transform:rotateX(-88deg)}}
  .r-gold .half, .r-gold .flap{color:var(--gold)}
  .r-teal .half, .r-teal .flap{color:var(--teal)}
  #ticker-bar{
    position:fixed; left:0; right:0; bottom:0; height:4.2vh;
    background:#000; border-top:1px solid #1e1e1e;
    display:flex; align-items:center; overflow:hidden; z-index:50;
  }
  #ticker-track{
    display:inline-flex; align-items:center; white-space:nowrap;
    font-family:'JetBrains Mono','Roboto Mono',Consolas,monospace;
    font-size:clamp(11px,1.6vh,20px); letter-spacing:.12em;
    color:var(--teal); padding-left:100%;
    animation:ticker-scroll linear infinite;
  }
  #ticker-track .tk-label{color:var(--gold); font-weight:700; margin-right:.6em}
  #ticker-track .tk-sep{color:#333; margin:0 2.5em}
  @keyframes ticker-scroll{
    from{transform:translateX(0)}
    to{transform:translateX(-100%)}
  }
  #img-panel{
    width:15vw; max-width:200px; min-width:100px;
    height:100%;
    background:#0a0a0a; border:1px solid rgba(255,255,255,.25);
    border-radius:.6vw; overflow:hidden;
    display:none; align-items:center; justify-content:center;
    box-shadow:0 .3vh .8vh rgba(0,0,0,.6);
    margin-right:1.5vw; flex-shrink:0;
  }
  #board-col{display:flex; flex-direction:column; align-items:center; flex:1; min-width:0}
  #img-panel.show{ display:flex; }
  #img-panel img{ width:100%; height:100%; object-fit:cover; display:block; }
  #img-panel .img-fallback{
    color:var(--gold); font-family:'JetBrains Mono','Roboto Mono',Consolas,monospace;
    font-size:.9vw; letter-spacing:.1em; text-align:center; padding:0 .5em;
  }
</style>
</head>
<body>
<div id="img-panel"><img id="img-panel-img" alt=""><img id="img-panel-fallback" src="data:image/jpeg;base64,/9j/4AAQSkZJRgABAgAAAQABAAD/wAARCAREBEQDACIAAREBAhEB/9sAQwAIBgYHBgUIBwcHCQkICgwUDQwLCwwZEhMPFB0aHx4dGhwcICQuJyAiLCMcHCg3KSwwMTQ0NB8nOT04MjwuMzQy/9sAQwEJCQkMCwwYDQ0YMiEcITIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIy/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMAAAERAhEAPwD3+iiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigApMUtFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUVW1C+t9M0+e+u5PLt4EMkj/3VHU0AWaKbG6yRq6MGVhkEdxTqACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAryz46a6bDwjFpMTkTalLtYA8mNeSPxO0fnXqROK8O1G4/wCE0+OKIAJNO0QYPGVJQ8/nIQPoKTGj0H4X60dc+H2lzu+6WFDbyH3Tgfpg12NeOfCuZ/DXjfxB4PuHxEW+1WgJ6j2+qlT/AMBNex0ITCiiimAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFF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mXKGUadFIjDduQbT7cCo5PBGiT7fLmnhySG5OAfxFVzE2PdbHx/4T1HAttfsSScBXlEZP4Ng10Ecsc0YkikWRD0ZTkH8a+Xp/hrI2Ws9Rhdd207+35VVi0Hxh4dmU6bcXMZGSDaXBH/jvFPmCx9XZor5jt/iv490YhLu4EwH8N3bDP5gA/rXWaT+0EvCazopHHMlpJ/7K3+NO4rHuFFcVpHxW8IawECaqttI38F2pjP5n5f1rsopop41khkSRGGQyMCD+IpgPooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKinuIbWBpp5UiiQZZ5GCqB7k1514i+NfhrR90WnmTVbgHGIPljH/Az1/AGgD0qsnWfE+ieH49+q6nbWvoruNx+ijk/lXz5q/xZ8ZeJpTbaZmyjbjy7FSXI93PP5YrLsPh/rOrzm41O4WDzPmZ5n3u3156/U0rjsem638ftItS0ej6dPev0Ekp8tPy5J/SuctfjP4v1S4ZLHTIHOeEihLY/HJp2m+BdBsVDNC95cAfx/MP++Rx+ea6m3sXEIhhhhgjXhRgZHvgVLkNRMeXW/H2twqLy6tNNi9Vxux9B/U1mv4UtJ5PO1O9vNSkJGOdi++e/wCtd0mh7yGmMjADrKQq/gKti0tIMkkOx67F3H8T0H6VLkx2OSsfD9tZkJYaRbR4bPmbRn/vo81pjSbyVR5sgVs4JPIx9P8AGt9TvJ8uLLDuOf1NI1vKy5+QA9c5c/j2pDMX/hH4toVpJJCM/cQY/PpU50u1j2iQxYPI3uvH0Aq/JagY82RQuO+3A/DNZN1q2g2Y2yajCuzph1LH8AKAK+rCygiAWeADG3lCfy9TXD+J9Zs9LtprRn33U8TBEiXYFyMZNbOqeNtBDERSSzY6joPfGe3eud8FtaeIfi351yC8aRvLbrIM4ZQNvHtyfwpoTZ3nwqtHsPAMXmRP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PuKlt/A+nLKLjUZrnUp1/iuXJX/vn/8AXXEah8Z7i5ZotC0RmJPyy3Lf+yr/APFVyl/rni7xG0kV/qrwRY5ggOxT7YXr+JNUkxXPY9S8X+GPDEJhnvbaJl6W1sAzf98r0/HFcBqvxj1C/kaHw7pJQYx59wNzfXaOB+JNcdDoVrZhJWYTNnOW4X/69OutU02yG1ZBMRkFI+Fp8qC4t6msa/cK+uanNcEn5YwflU/QfKv4CpI4tP0YbnCLjrk7nb2qxpuleLfEzKunae9tankTSDy15/2j1/AGu00b4R6bbDztcvZL6UfM0aEpGPqfvH8x9KeiFY4BL7UtbuzZ6Fp807jABVd2Pck8L9TXY6L8IpriRLzxRfFtxz9mgbP5t/8AEj8a9HtBY6fbra6TZxRRJ0SJABn1wP5mnTMR81zOu/8A55xH5iPek2UkR6dbaZo1v9h0mySFE5KQryfdj6+5OakndSh86TeSeI4z/M9TVCbUVEckY2pGMjYg5/E9qw77WIbNPMkmSGJM7mLAY9snk59qQGxdX4CiOTCxovEajOPr6Vzmp+IrWyi828uFgjYYGDkt7D1P0rhdc8fjLxaYmQy7TJKPlH+6O/1NHhj4b+J/HE6Xt15lrZtybu6B+Yf7C9T+g96dhNlHWvGd9rV19l0mGSJJD5YCDMkme3H8hXZeC/ghd3xjv/FDvbQk7hZof3jf7x/h+nX6V6t4S+H+heEIAbK3828Iw93MAZD9P7o9hXVdKtRJuU9N0ux0ewjstPtYra2j+7HGMAe/uferlFFUIKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACuW8U/D7w74tjY6hZBbrHy3UHySj8e/wCOa6migD5s8R/CPxP4VlN9os8moWkfzBoMrMg91HX8M/Ss7SfiHcW7rDq0LSFWGZUAWQH3HQ/pX1JXK+KPh54e8WKXvrQRXePluoMJIPr2b8c1LiO5wmleILHWAXs7xJDjmMABh9VPT6itmC7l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ef3qqSfqK8b1DwtqWlbftYt0ZjhVWTLH6Ac1Xl0TWYrc3L2E0cQXcWb5QPfmlZDue5LeQMAIrqPcOWAm/LnOKcLiJz5jXK46cS4APr97pXgpsdVS1F0bOZYSC28jjA789qi33wthcGKQQFtm/JCk4zjPrT5Q5j6A+0xEFpLiLYT0M4HPr97pio/tdopEhvrdg3Q/aMfTHzV4Cx1EMilZlMgBQc5YHpjNSQx6tds6wx3TvHywXJ29unajlDmPeW1PTlBV9QtldvW43D6dary63oURAk1G0A/iG8H8c/0rxCHT9QupDCsMhmHVC+GH4Grh8La2APN06VR6ucc/jS5Q5mesP4t8NxvvXUIWA4OEJI9R0qq/xA8OQ5IkdxngLHwcdM15uvgrXSnmiwbb/e8xW/rVyx8FG5kWK71RbOQnBjeBgQf0Bp2Qrs6yb4n2EQKx2Uzj/dAA7nFZNx8UboL/AKPYRI3Ys39Bir9v8KrMpiXU7mQrkYjjUZ+mSc1e1D4U6TB4Wvbq0ku3voojLH5jjB28kYAHYEUtB6nFz/ETX5QVE0KKc4UJ/jmqP9r+JtbkEMD31yWOfLhDH8MLXtXwa0zQdW8HR3E+jWEmoWkz28szwKzt/EpJPswH4V6rDbwWyBIIY4kAwFRQoH5VXKTc+V7D4XeN9bIkbTJo1YZ33bhM/gTn9K7XS/2fLh1D6trkcZ4/d2sRb68nH8q93wPSlxVWFc4HSPg54O0pQX0976QHO+7kLfoMD9K7azsbXT4BBZ20NvEvRIkCqPwFWKKLAFFFFMAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACikYkKSKWgAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAMbxc6x+DdaZmCgWU3J/wBw15j8Ko/L8GMx48y5kOe/RR/Stn40+Jl0vwymjwuputRYBl7iIHJP4nA/OpfCukDS/CdlZRTxyuqbpCjZVnY7mGR25x+FRMqJXunu9Qu2t4Cy2235pY+r47KdvA9+vpSW+iwWqPI4RJHPYEn8Wb5mPvmt5oLgRlEAGOMZxgVALG5bBzGrNwTnJArIszJgBGscZEYwcMw+Y+9c/qV88dymnaVA8+oyAtlukY/vN6CujvLmKOaSG1lhutTxjyEIYp2BfuoHqaXTtIj0i3kkkkD3Ezb7m5fgse4H+yOwqhHPxaHb6FbSX9/MtzfEZmnmORGPRR29u9U00qXVFXUdUjaKzUg2tm2csf4Xcdz6Ct6Cy/ty6W7mU/2ZbndBEwx5z5++fVfT16+lT3AN9fKFdtinavGMAdT+PSgDgPGbFdLhhY5uLyQfKD91QemO/JFZV9YeR8MVd0/fJqXOF6fKRXVLbRa14lvdQYA2WnAwQ46Fh94j9fzFZ2uIx+G0m5dpOphuvr0H61VxWM/xvpZtbiwlt2BEFpCx259wD+db9vptvrdlaanaSLaX4TKyx9mHVWHdfbr9a0dZtln1lVljVlFpGrLkYI3HI/I1l6JBPoOvzaOz5inxNaOx4bHY+/Y/Si4F2C0svEEh0vWrT7Lq8AyskXBcdnjbuvt0pUuNR8LSpFq587TmIWO/VchfQSL2PvW/Pp1vq9vFFLuimjbdbzpxJC47A/5BFT2EzyFtL1OGMzkHcuP3dyndlB/Ve35GpHYIrYMgnttiCQA5T7jimyWNtdoyXcAeBuCNoyh+tUobA+FrhzAzTaFJkNGcsbU55I7lfbtXRQQKY/NjOY3wQy4IYdjQBz6aXdaYVe1zdWoYfu3ILJ/uk849q39NkguoHjHMLqVwe2eCD6VOtmrEMAy54PBOafHaR28hlB2sR8xzgY9/f3oA4j4FTPb33iPSnY4jkSRR7gsp/kK9nr5+8La1ZeHfjdeRxXMUlhqjGLzI3DKHfDDJHHD/AC/jX0ADmtY7EMWiiimIKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAOB1X4SaDrmqXGo6ne6pcXM7ZLGdQFHZVG3gDtXO3XwUubCXzfDXiS6sz3SbI/8AHkx/KvYKKVkB4pL4b+LliQkGo2t4o6PvQ/nvUGox4M+KetM0OpaxFZW78OUmA49hGMn6ZFe30UuVDueA+DdI/wCER+LGp6C0xnH2UhZWGC/COCQOnevQdQha+n+zEkQAZmI43Dsn49/b61xutfuP2iYDGvMsK7uev7kjP6CvRWTG4oByevf3rOW5cSjdnZbqkJCZXYoXoqisDWrptK0l/JQfa7gi3tU/i3Hgf1NP8U+L9H8NRbrqUT3xA2WcTfN7bv7o9z+ANc74E1C+8V6vqPiDVArC2xDaxJ/q4i3Jx6nGBk880AbVrpS6R4YWzjYGR4ysj+pJ+Y/r/Kub8RqW8E3KFSqnVsgccDOAP0ruboqkUk78pDznsQvJ/XH5VyHiGIp4DmRhl4riNpAP75ILZ/OmBt3tt5+qSoAQ/lxqB3B55HtTPEekSalosdzag/2hZHz4NvBbH3l/H+eKuS7k18xE4E0KPCSMjcv3l/EHP4Gtq2ALCRRz1Kn3pAYul38Oq6Tbara/MJVAlTPIYcYPuDWs0MOpWgSTqG3RyrwyN7ehrzq412P4f+Pb6xuFJ0TUts5Qc+SW6kD0zkEemMdK9DsJILmJbvTp4rqylXKujbuR7+v60MDQs1d12zhGcffYDAb0Psa8at7LxHqXxE1/TvDGovaTRTSzeUZiiMA4BA6rnkdRXtMMgcb09s56ivOfhw2fjZ4k3AFik+D6fvVojqwkMXTPjI5MGY1wP9cTAM/jUq/Cfxnr7qPEviYC34JjR2l/8d4WvbqK05URc4XQvhL4U0Ro5jZte3KEMJbps4I7hRgDn2ruqKKqwgooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigApGOFJwTgdB3paKAPCtYh8ZSfEqfxNa+DLiQIht7eORxjG3aHJB9Cfz61ebQfip4jl23U1podq33vKkG4D6qS36ivZ6KnlHc850H4R6L4fjkvJHk1LVAjFJ7kDar4PzBPXPc5rlPhDx4a1CMKGlS9bep7fIv+Br3AjNeF+EFHhv4leIfDk5CpO5lgyeuCWH/jjZ/ClJaAtzrtUKxaakZ3bP9ZIB1KryR+LECsTxBavH4JlikwZ2ZJJMc5bduauhmgNzqUUT5aNT5sh9Av3F/Fvm/wCA1S12LzfDl5wMbQfXp0NQWSanA80iGHatwqLcW5Ycbl4x+I4/GtDTpUuo4poV4kjzjoUbPII9QcikMXmLCVJDKo/AkU/TrV47l2jysUnzsO6v0b8DwfqDQM4DxLaW2q/GvQ7CeKOe3khVJopOVZSJM8fQ1pah8Ita0G8kvfBGtvArHJtJ3x+GeQ3/AAIfjVPwVGfFPxo1LWlO6004MEb1wPLT8/mNe41aV0Q2eGf8JF8SdGkEep+FDe448yGE8/imV/SsnwlrtzpPxUl1m+0O+srXUi0MgeJj5RYrls7Rkbh6dDX0TRTUbCuFFFFUIKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAK8i+MOh3VhdWHjTS1xcWTKlxgfw5+Vj7clT7EV67UF5aQX9nLaXUSzW8ylJI2GQwPakwOG0XU7PW9Eh1Wy2jz1+bPJV+hU+4P8APPejXIlfRLwKchoyeB0AHT864Bo7v4S+L3tLjzJ/Dt+2UcjOPf8A3l6Edx+FekzIl9YsEkWWCVN8Tqc7gR2PesmrGidwjysELAZJjTkdM471i+PNei8N+Fp5IpNt7dBorZQeVJHzN+A5+uK2XmtrDTDe3kwjtreMO7N2UDv7/wBa4Hwtpd18TfGr6/qULLolk+IYm6MRyqe/qx/ChK4N2O5+E/hU+G/B8Tzptvb4i4mB6qCPlU/Qc/Umu8pAMClraxmFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAY3ifw3ZeKtDn0u+X5ZBlJAPmifsw+lePeEtTv/CPiGbwRr/3C5FnIemT0AP8Adbt6HjvXvVea/GLwkdc8Of2vZqRqOlgyqV6vGOWH1GNw+h9amSuNOxyWuzX3xA8VQ+EdHcrp1mwN7On3crwSfXb0A7t9K9q0rSrPRtMt9PsYVit4F2oo/mfUnqTXF/CLwr/wj/hOO9uY/wDiYali4lY9Qh+4v5HP1Neg0RVgbuFFFFUIKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKR0WRGR1DKwwQRkEUtFACKoRAqgBQMADsKWiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAphY+YF7Yp9Rn/AFw+lAElFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAf/9k=" style="display:none;width:100%;height:100%;object-fit:contain;padding:12%;background:#0a0a0a" alt="The Tobacco Center"></div>
<div id="board-col">
<div id="brand">The Tobacco Center &nbsp;&middot;&nbsp; Est. 1977</div>
<div id="legend">W = Wrapper<br>B = Binder<br>F = Filler</div>
<div id="board"></div>
</div>
<div id="ticker-bar"><div id="ticker-track"></div></div>
<script>
(() => {
  const COLS = 22, ROWS = 9, STEP_MS = 42, MSG_MS = 9000, POLL_MS = 60000, PAGE_REFRESH_MS = 60 * 60 * 1000;
  const CHARSET = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.'-:/&!,#";
  const MONTHS = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
  const DAYS = ["SUNDAY","MONDAY","TUESDAY","WEDNESDAY","THURSDAY","FRIDAY","SATURDAY"];
  const board = document.getElementById("board");
  const apiBase = location.pathname.endsWith("/") ? location.pathname : location.pathname + "/";

  // size tiles to fit viewport
  function sizeTiles(){
    const boardEl = document.getElementById("board");
    const boardCol = document.getElementById("board-col");
    const headerBottom = boardEl.getBoundingClientRect().top;
    const reserved = headerBottom + 24; // + bottom margin (no progress bar anymore)
    const rowGapPx = innerWidth * 0.0035; // matches .row{gap:.35vw} in CSS
    const totalRowGaps = (COLS - 1) * rowGapPx;
    const availWidth = boardCol.getBoundingClientRect().width || innerWidth;
    const widthBudget = availWidth * 0.94 - totalRowGaps;
    const heightBudget = innerHeight * 0.9 - reserved;
    let tw = Math.floor(widthBudget / COLS) - 4;
    let th = Math.floor(tw * 1.38);
    const totalH = th * ROWS + (ROWS - 1) * (innerHeight * 0.0055);
    if(totalH > heightBudget){
      const scale = heightBudget / totalH;
      tw = Math.floor(tw * scale);
      th = Math.floor(tw * 1.38);
    }
    document.documentElement.style.setProperty("--tw", Math.max(tw,10)+"px");
    document.documentElement.style.setProperty("--th", Math.max(th,14)+"px");
    document.documentElement.style.setProperty("--step", STEP_MS+"ms");
  }
  addEventListener("resize", sizeTiles); sizeTiles();

  // build grid
  const tiles = [];
  for(let r=0;r<ROWS;r++){
    const row = document.createElement("div"); row.className="row";
    const rowTiles=[];
    for(let c=0;c<COLS;c++){
      const t=document.createElement("div"); t.className="tile";
      t.innerHTML='<div class="half top"><span> </span></div><div class="half bottom"><span> </span></div><div class="flap"><span> </span></div>';
      row.appendChild(t);
      rowTiles.push({el:t, cur:" ", top:t.querySelector(".top span"), bot:t.querySelector(".bottom span"), flap:t.querySelector(".flap span")});
    }
    board.appendChild(row); tiles.push(rowTiles);
  }

  let messageGen = 0;
  let pendingTimeouts = [];
  function clearPending(){
    for(const id of pendingTimeouts) clearTimeout(id);
    pendingTimeouts = [];
  }

  function stepTile(t, target, gen){
    if(t.cur === target) return;
    let i = CHARSET.indexOf(t.cur); if(i<0) i=0;
    const goal = CHARSET.indexOf(target)>=0 ? target : " ";
    const dist = ((CHARSET.indexOf(goal) - i) + CHARSET.length) % CHARSET.length || CHARSET.length;
    const hop = Math.max(1, Math.ceil(dist / 8));
    const tick = () => {
      if(gen !== messageGen) return;
      if(t.cur === goal) { t.el.classList.remove("flip","flipB"); return; }
      i = (i+hop) % CHARSET.length;
      let next = CHARSET[i];
      const remaining = ((CHARSET.indexOf(goal) - i) + CHARSET.length) % CHARSET.length;
      if(remaining < hop) { i = CHARSET.indexOf(goal); next = goal; }
      t.flap.textContent = t.cur;
      t.top.textContent = next;
      t.flipOn = !t.flipOn;
      t.el.classList.toggle("flip", t.flipOn);
      t.el.classList.toggle("flipB", !t.flipOn);
      const id = setTimeout(()=>{
        if(gen !== messageGen) return;
        t.bot.textContent = next; t.cur = next; tick();
      }, STEP_MS);
      pendingTimeouts.push(id);
    };
    tick();
  }

  function stripDiacritics(s){
    // Split-flap tiles only have plain A-Z, same as a real mechanical board \u2014
    // decompose accented letters (\xD1 -> N, \xC9 -> E, etc.) and drop the
    // combining marks rather than blanking the tile out entirely.
    return String(s).normalize("NFD").replace(/[\\u0300-\\u036f]/g, "");
  }

  function showMessage(rows, colors, aligns){
    messageGen++;
    const gen = messageGen;
    clearPending();
    for(let r=0;r<ROWS;r++){
      const text = stripDiacritics(rows[r]||"").toUpperCase();
      const align = (aligns && aligns[r]) || "center";
      let line;
      if(align === "left"){
        line = text.padEnd(COLS," ").slice(0,COLS);
      } else {
        const pad = Math.max(0, Math.floor((COLS-text.length)/2));
        line = (" ".repeat(pad)+text).padEnd(COLS," ").slice(0,COLS);
      }
      for(let c=0;c<COLS;c++){
        const t = tiles[r][c];
        t.el.className = "tile" + (colors && colors[r] ? " r-"+colors[r] : "");
        const id = setTimeout(()=>stepTile(t, line[c], gen), c*14 + r*50);
        pendingTimeouts.push(id);
      }
    }
  }

  function stripTrailingSize(name){
    // Drop a trailing vitola size like "6 X 52", "4 3/4 X 60", or "7X54" \u2014
    // it doesn't change the blend and just eats space in the tight name budget.
    return String(name).replace(/\\s+\\d+(?:\\.\\d+)?(?:\\s+\\d+\\/\\d+)?\\s*[xX]\\s*\\d+(?:\\.\\d+)?\\s*$/, "").trim();
  }

  function wrapLines(text, maxLines){
    const words = String(text).split(" ").filter(Boolean); const lines=[]; let cur="";
    for(const w of words){
      if((cur+" "+w).trim().length<=COLS){ cur=(cur+" "+w).trim(); }
      else{ if(cur) lines.push(cur); cur=w.slice(0,COLS); }
    }
    if(cur) lines.push(cur);
    return lines.slice(0,maxLines);
  }

  function wrap(name){
    return wrapLines(stripTrailingSize(name), 2); // fixed 2-line allocation for the name
  }

  // Word-wraps a labeled blend value ("W:ECUADORIAN CONNECTICUT SHADE") across
  // as many lines as it needs, instead of cutting it off mid-word.
  function wrapField(label, value){
    if(!value) return [];
    const words = String(value).split(" ").filter(Boolean);
    const lines = [];
    let cur = label+":";
    for(const w of words){
      const candidate = cur.endsWith(":") ? cur+w : cur+" "+w;
      if(candidate.length <= COLS){ cur = candidate; }
      else{ lines.push(cur); cur = w.slice(0,COLS); }
    }
    lines.push(cur);
    return lines;
  }

  function fmtDate(ts){
    const d = new Date(ts);
    return MONTHS[d.getMonth()]+" "+d.getDate();
  }

  let items = [], msgs = [], idx = 0, humidor = null;
async function pollHumidor(){
  try{
    const r = await fetch("https://ttc-inv-api.williamsportcigars.workers.dev/humidor-log",{cache:"no-store"});
    if(r.ok){
      const d = await r.json();
      const readings = d.readings || [];
      const latest = readings.length ? readings[readings.length-1] : null;
      if(latest) humidor = latest; // keep last known reading even if it goes stale
    }
  }catch(e){}
  renderTicker();
}
let lastTickerMinute = null;
function renderTicker(){
  const track = document.getElementById("ticker-track");
  if(!track) return;
  const now = new Date();
  const curMinute = now.getHours()+":"+now.getMinutes();
  if(curMinute === lastTickerMinute && track.innerHTML !== "") return; // avoid restarting scroll needlessly
  lastTickerMinute = curMinute;
  const dateStr = DAYS[now.getDay()] + ", " + MONTHS[now.getMonth()] + " " + now.getDate() + " " + now.getFullYear();
  const timeStr = now.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}).toUpperCase();
  let text = '<span class="tk-label">' + dateStr + '</span>' + timeStr + '<span class="tk-sep">\u2022</span>';
  if(humidor){
    const t = Math.round(humidor.temp), h = Math.round(humidor.humidity);
    text += '<span class="tk-label">HUMIDOR CONDITIONS</span>' + t + '\xB0F &nbsp;/&nbsp; ' + h + '% RH<span class="tk-sep">\u2022</span>';
  }
  // Repeat enough times to fill wide screens seamlessly
  track.innerHTML = text.repeat(8);
  const speed = 90; // px/sec approx, adjust via duration below
  const dur = Math.max(20, track.scrollWidth / speed);
  track.style.animationDuration = dur + "s";
}

  function buildMessages(){
    const now = new Date();
    msgs = [];
    msgs.push({rows:["","","THE TOBACCO CENTER","EST. 1977","LYCOMING CIGAR","AUTHORITY","TABACARIUS QUI CURAT","",""], colors:[null,null,"gold","gold","gold","gold","teal",null,null]});
    if(items.length===0){
      msgs.push({rows:["","","NEW ARRIVALS","","COMING SOON","","","",""], colors:[null,null,"gold",null,null,null,null,null,null]});
    }

    const farmRolledRe = /FARM[s-]?ROLLED/i;
    const farmRolledItems = items.filter((it) => farmRolledRe.test(it.name));
    const normalItems = items.filter((it) => !farmRolledRe.test(it.name));

    if(farmRolledItems.length > 0){
      const typeSet = new Set();
      for(const it of farmRolledItems){
        const m = it.name.match(/FARM[s-]?ROLLEDs+([A-Za-z]+)/i);
        if(m) typeSet.add(m[1].toUpperCase());
      }
      const types = Array.from(typeSet);
      const bannerText = types.length > 0
        ? "FARM ROLLED (" + types.join(", ") + ") ARE BACK IN!"
        : "FARM ROLLED CIGARS ARE BACK IN!";
      const bannerLines = wrapLines(bannerText, ROWS - 1);
      while(bannerLines.length < ROWS - 1) bannerLines.push("");
      const rows = ["", ...bannerLines];
      const colors = rows.map((_, i) => i === 0 ? null : "gold");
      const aligns = rows.map(() => "center");
      msgs.push({ rows, colors, aligns });
    }

    for(const it of normalItems.slice(0,15)){
      // Fixed layout, always exactly ROWS(9) rows: header(1) + name(2, blank-
      // padded if shorter) + wrapper/binder/filler sharing a fixed 6-line
      // budget. Each field wraps onto extra lines if it needs them, in
      // priority order (wrapper, then binder, then filler) \u2014 if everything
      // truly doesn't fit, a whole field is dropped rather than any text
      // being cut off mid-value.
      const nameLines = wrap(it.name);
      while(nameLines.length < 2) nameLines.push("");

      const BLEND_BUDGET = 6;
      let blendLines = [];
      const blendFields = it.category === "pipe-tobacco"
        ? [["TYPE",it.type],["STR",it.strength?it.strength+"/5":null],["NOTE",it.roomNote]]
        : [["W",it.wrapper],["B",it.binder],["F",it.filler]];
      for(const [label, value] of blendFields){
        if(!value) continue;
        const fieldLines = wrapField(label, value);
        if(blendLines.length + fieldLines.length <= BLEND_BUDGET){
          blendLines = blendLines.concat(fieldLines);
        }
        // else: this field doesn't fit in the remaining budget \u2014 dropped
        // whole, never partially shown.
      }
      while(blendLines.length < BLEND_BUDGET) blendLines.push("");

      const rows = ["NEW ARRIVAL", ...nameLines, ...blendLines];
      const colors = ["gold", null,null, "teal","teal","teal","teal","teal","teal"];
      const aligns = ["center","center","center", "left","left","left","left"];

      msgs.push({ rows, colors, aligns, cigarName: it.name });
    }
  }

  async function poll(){
    try{
      const r = await fetch(apiBase+"api/items",{cache:"no-store"});
      if(r.ok){ items = await r.json(); }
    }catch(e){}
    await pollHumidor();
    await loadHumidorImages();
    buildMessages();
  }

  let humidorImages = null; // name -> image URL map, built lazily
  async function loadHumidorImages(){
    try{
      const r = await fetch("https://ttc-inv-api.williamsportcigars.workers.dev/",{cache:"no-store"});
      if(r.ok){
        const data = await r.json();
        const map = {};
        for(const it of data){
          if(it.name && it.details && it.details.image){
            map[it.name.trim().toUpperCase()] = it.details.image;
          }
        }
        humidorImages = map;
      }
    }catch(e){ humidorImages = humidorImages || {}; }
  }
  function findCigarImage(name){
    if(!humidorImages || !name) return null;
    const key = name.trim().toUpperCase();
    if(humidorImages[key]) return humidorImages[key];
    // fuzzy: try matching if the flipboard name is a substring/superstring of a humidor name
    for(const k in humidorImages){
      if(k.indexOf(key) !== -1 || key.indexOf(k) !== -1) return humidorImages[k];
    }
    return null;
  }
  function updateImagePanel(cigarName){
    const panel = document.getElementById("img-panel");
    const imgEl = document.getElementById("img-panel-img");
    const fallbackEl = document.getElementById("img-panel-fallback");
    if(!panel) return;
    const wasShown = panel.classList.contains("show");
    const url = cigarName ? findCigarImage(cigarName) : null;
    if(url){
      imgEl.onerror = function(){
        imgEl.style.display = "none";
        fallbackEl.style.display = "block";
        imgEl.onerror = null;
      };
      imgEl.src = url;
      imgEl.style.display = "block";
      fallbackEl.style.display = "none";
      panel.classList.add("show");
    } else if(cigarName){
      imgEl.style.display = "none";
      fallbackEl.style.display = "block";
      panel.classList.add("show");
    } else {
      panel.classList.remove("show");
    }
    const isShown = panel.classList.contains("show");
    if(wasShown !== isShown) sizeTiles();
  }

  function rotate(){
    if(msgs.length===0) return;
    idx = idx % msgs.length;
    const m = msgs[idx];
    showMessage(m.rows, m.colors, m.aligns);
    updateImagePanel(m.cigarName || null);
    idx++;
  }

  addEventListener("keydown",(e)=>{
    if(e.key==="f"||e.key==="F"){ document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen(); }
    if(e.key==="ArrowRight"||e.key==="Enter"||e.key===" ") rotate();
  });
  document.addEventListener("click",()=>{ document.documentElement.requestFullscreen().catch(()=>{}); });

  poll().then(()=>{ rotate(); setInterval(rotate, MSG_MS); setInterval(poll, POLL_MS); setInterval(renderTicker, 15000); });
  setTimeout(()=>location.reload(), PAGE_REFRESH_MS);
})();
<\/script>
</body>
</html>`;
var ADMIN_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Flipboard Admin \u2014 TTC</title>
<style>
  :root{--bg:#001b16; --card:#04261f; --gold:#c9a84c; --teal:#259f8a; --ink:#f9f5ec}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:var(--bg); color:var(--ink); font-family:'JetBrains Mono',Consolas,monospace; padding:20px; max-width:520px; margin:0 auto}
  h1{font-size:16px; letter-spacing:.25em; color:var(--gold); text-transform:uppercase; margin-bottom:18px}
  input,button{font-family:inherit; font-size:15px}
  input{width:100%; padding:12px; background:#00110d; border:1px solid var(--teal); color:var(--ink); border-radius:8px; margin-bottom:10px}
  button{padding:12px 16px; border:none; border-radius:8px; background:var(--gold); color:#001b16; font-weight:700; cursor:pointer}
  button.del{background:transparent; color:#e07a5f; border:1px solid #e07a5f; padding:6px 10px; font-size:12px}
  .item{display:flex; justify-content:space-between; align-items:center; background:var(--card); padding:12px; border-radius:8px; margin-bottom:8px; gap:10px}
  .item b{font-size:14px}
  .item small{display:block; color:var(--teal); font-size:11px; margin-top:3px}
  #status{margin:10px 0; font-size:12px; color:var(--teal); min-height:16px}
  .row{display:flex; gap:8px}
  .row input{margin-bottom:0}
</style>
</head>
<body>
<h1>Flipboard &middot; New Arrivals</h1>
<input id="token" type="password" placeholder="Auth token" autocomplete="off">
<input id="name" placeholder="Cigar name (e.g. KB HALFTIME MADURO)">
<input id="wrapper" placeholder="Wrapper (e.g. CAMEROON)">
<input id="binder" placeholder="Binder (e.g. NICARAGUAN OSCURO)">
<input id="filler" placeholder="Filler (e.g. DOUBLE LIGERO ESTELI)">
<div class="row">
  <input id="origin" placeholder="Country (e.g. NICARAGUA)">
  <button id="save" onclick="save()">Add</button>
</div>
<div id="status"></div>
<div id="list"></div>
<script>
const apiBase = location.pathname.replace(/admin\\/?$/, "");
const $ = (id)=>document.getElementById(id);
const FIELDS = ["name","wrapper","binder","filler","origin"];
let editId = null, cache = [];
$("token").value = localStorage.getItem("ttc_flip_token") || "";
$("token").addEventListener("change", ()=>localStorage.setItem("ttc_flip_token", $("token").value));

function hdrs(){ return {"content-type":"application/json","authorization":"Bearer "+$("token").value}; }
function fmt(ts){ return new Date(ts).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}); }
function payload(){ const o={}; for(const f of FIELDS) o[f]=$(f).value.trim(); return o; }
function clearForm(){ for(const f of FIELDS) $(f).value=""; editId=null; $("save").textContent="Add"; }

async function load(){
  const r = await fetch(apiBase+"api/items",{cache:"no-store"});
  cache = await r.json();
  $("list").innerHTML = cache.map(i=>{
    const blend = [i.wrapper&&("W: "+i.wrapper), i.binder&&("B: "+i.binder), i.filler&&("F: "+i.filler)]
      .filter(Boolean).join(" &middot; ");
    return '<div class="item"><div><b>'+i.name+'</b>'+
      (blend?'<small>'+blend+'</small>':'<small style="color:#e07a5f">Blend info missing</small>')+
      '<small>'+(i.origin?i.origin+" &middot; ":"")+fmt(i.ts)+'</small></div>'+
      '<div><button class="del" onclick="edit(\\''+i.id+'\\')" style="color:#c9a84c;border-color:#c9a84c;margin-right:6px">Edit</button>'+
      '<button class="del" onclick="del(\\''+i.id+'\\')">Remove</button></div></div>';
  }).join("") || '<div id="status">Board is empty \u2014 add the first arrival above.</div>';
}
function edit(id){
  const i = cache.find(x=>x.id===id); if(!i) return;
  for(const f of FIELDS) $(f).value = i[f]||"";
  editId = id; $("save").textContent="Save";
  $("status").textContent="Editing "+i.name+" \u2014 Save updates the board.";
  scrollTo({top:0,behavior:"smooth"});
}
async function save(){
  const p = payload();
  if(!p.name){ $("status").textContent="Enter a cigar name first."; return; }
  const r = editId
    ? await fetch(apiBase+"api/items?id="+editId,{method:"PATCH",headers:hdrs(),body:JSON.stringify(p)})
    : await fetch(apiBase+"api/items",{method:"POST",headers:hdrs(),body:JSON.stringify(p)});
  if(r.status===401){ $("status").textContent="Wrong token."; return; }
  $("status").textContent = (editId?"Updated":"Added")+" \u2014 board refreshes within 60 seconds.";
  clearForm(); load();
}
async function del(id){
  const r = await fetch(apiBase+"api/items?id="+id,{method:"DELETE",headers:hdrs()});
  if(r.status===401){ $("status").textContent="Wrong token."; return; }
  if(editId===id) clearForm();
  load();
}
load();
<\/script>
</body>
</html>`;
export {
  worker_default as default
};
//# sourceMappingURL=worker.js.map