// Converts the hand-built custom store pages into StorePage JSON documents.
// Input: harvest.json (AST harvest of app/stores/*). Output: out/<slug>.json
const fs = require("fs");
const H = require("./harvest.json");
const LUX = H.__lux.files["luxury-images.ts"].consts;
delete H.__lux;
(function prune(v){ if(Array.isArray(v)){ for(let i=v.length-1;i>=0;i--){ if(v[i]&&typeof v[i]==='object'&&'$unresolved' in v[i]) v.splice(i,1); else prune(v[i]); } } else if(v&&typeof v==='object') Object.values(v).forEach(prune); })(H);

const norm = (s) => String(s).toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, " ").trim();
const words = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const objArr = (v) => Array.isArray(v) && v.length && v.every((x) => isObj(x) && !isUnres(x));
const isUnres = (v) => isObj(v) && ("$expr" in v || "$ref" in v || "$unresolved" in v);
const str = (v) => (typeof v === "string" ? v : undefined);

// ---- source access ---------------------------------------------------------
function files(slug) { return H[slug].files; }
function allConsts(slug) {
  const o = {};
  for (const [f, r] of Object.entries(files(slug))) for (const [k, v] of Object.entries(r.consts)) o[k] = v;
  return o;
}
function allProps(slug) { return Object.values(files(slug)).flatMap((f) => f.props); }
function allEls(slug) { return Object.values(files(slug)).flatMap((f) => f.els); }
function allSrc(slug) { return Object.values(files(slug)).map((f) => f.src).join("\n"); }
function findProps(slug, tag) { return allProps(slug).filter((p) => p.tag === tag).map((p) => p.props); }

const go = (slug, src) => `/go/${encodeURIComponent(slug)}?src=${encodeURIComponent(src)}`;
let CUR={};
function cta(label, href, extra) {
  if (typeof label === 'string' && label.trim().length <= 3 && CUR.brandName) label = `Shop ${CUR.brandName}`;
  if (!label || !href) return undefined;
  const m = /^\/go\/[^?]+\?src=([^&]+)/.exec(href);
  return { label, href, ...(m ? { via: "go", src: decodeURIComponent(m[1]) } : {}), ...(extra || {}) };
}
// resolve storeGoHref("slug","src") (and a few shapes) to the exact string the site emits
function resolveHref(v) {
  if (typeof v === "string") return v;
  if (isObj(v) && typeof v.$expr === "string") {
    const m = /^storeGoHref\(\s*["']([^"']+)["']\s*,\s*["']([^"']+)["']/.exec(v.$expr);
    if (m) return go(m[1], m[2]);
  }
  return undefined;
}

function faqsFrom(consts) {
  const keys = Object.keys(consts).filter((k) => /FAQ/i.test(k));
  for (const k of keys) {
    const v = consts[k];
    if (Array.isArray(v) && v.length && v.every((x) => isObj(x) && typeof x.question === "string" && typeof x.answer === "string"))
      return v.map((x) => ({ question: x.question, answer: x.answer }));
  }
  return [];
}

function liveOf(slug){
  const p=findProps(slug,"ProductDealRouter")[0];
  const o={offers:"ledger"};
  if(p&&typeof p.title==="string") o.heading=p.title;
  if(p&&typeof p.eyebrow==="string") o.eyebrow=p.eyebrow;
  return o;
}
function perksOf(slug){
  const p=(findProps(slug,"StoreHero")[0]||{}).perks;
  if(!Array.isArray(p)) return [];
  return p.filter(isObj).map(x=>({title:String(x.label??""),body:String(x.value??"")})).filter(h=>h.title||h.body);
}
// ---- common envelope -------------------------------------------------------
function envelope(slug, family) {
  const c = allConsts(slug), src = allSrc(slug);
  CUR = { brandName: null, slug, vBrand: (/getAffiliateLink\(\s*["']([^"']+)["']/.exec(src) || [])[1], asusProgram: (/ASUS_ADMITAD_PROGRAM\s*=\s*["']([^"']+)["']/.exec(src) || [])[1] };
  const page = files(slug)["page.tsx"] || {};
  const pc = page.consts || {};
  const base = pc.baseMetadata && isObj(pc.baseMetadata) ? pc.baseMetadata : {};
  const title = str(pc.title) || str(base.title) || str(c.title) || slug;
  const description = str(pc.description) || str(base.description) || str(c.description) || title;
  const canonical = str(pc.canonical) || `/stores/${slug}`;
  const apiSlug = (/getStoreDestination\(\s*["']([^"']+)["']/.exec(src) || [])[1] || slug;
  let goSlug = (/storeGoHref\(\s*["']([^"']+)["']/.exec(src) || [])[1] || (/["'`]\/go\/([A-Za-z0-9._-]+)[?"'`]/.exec(src) || [])[1] || apiSlug;
  const website = (/website_url\s*\?\?\s*["']([^"']+)["']/.exec(src) || [])[1] || (/storeUrl\s*\?\?\s*["']([^"']+)["']/.exec(src) || [])[1] || (/FALLBACK_URL\s*=\s*["']([^"']+)["']/.exec(src) || [])[1];
  let domain; try { domain = website && new URL(website).hostname.replace(/^www\./, ""); } catch {}
  const heroP = findProps(slug, "StoreHero")[0] || {};
  const name = str(heroP.name) || str((findProps(slug, "LuxuryStoreClient")[0] || {}).storeName) || str((findProps(slug, "StoreGuidePage")[0] || {}).name) || str((findProps(slug, "ExploreStoreCta")[0] || {}).storeName) || title.split(/\s[—–|-]\s/)[0];
  CUR.brandName = name;
  return {
    schemaVersion: 1, slug, template: "showcase", status: "published", needsReview: false,
    brand: { name, apiSlug, goSlug, ...(domain ? { domain } : {}), ...(website ? { websiteUrl: website } : {}) },
    seo: { title, description, canonical },
    hero: { title: name, context: [], chips: [] },
    highlights: perksOf(slug), blocks: [], faqs: faqsFrom(c), links: [],
    live: liveOf(slug), design: {},
    ...((()=>{const e=(findProps(slug,"FaqSection")[0]||{}).eyebrow;return typeof e==="string"?{faqEyebrow:e}:{};})()),
    legacy: { family, sourceFiles: Object.keys(files(slug)).map((f) => `app/stores/${slug}/${f}`), unmapped: [], notes: [] },
  };
}

// ---- families --------------------------------------------------------------
const ICON_NAMES = ["shield", "truck", "wrench", "credit-card", "zap", "home", "badge-check", "sparkles"];

function mapGuideKit(slug, doc) {
  const p = findProps(slug, "StoreGuidePage")[0];
  const g = doc.brand.goSlug = str(p.slug) || doc.brand.goSlug;
  doc.template = "guide";
  doc.hero = { eyebrow: "Official store guide", title: p.headline, lead: p.lead, context: [], chips: [], cta: cta(`Shop ${doc.brand.name}`, go(g, "store-page")) };
  doc.highlights = p.advantages.map((a) => ({ title: a.title, body: a.desc }));
  doc.blocks.push({
    type: "matcher", heading: p.matcherHeading, intro: p.matcherDescription,
    options: p.matchers.map((m) => ({ id: m.id, label: m.label, headline: m.headline, bullets: m.bullets, cta: cta(m.cta, go(g, m.src)) })),
  });
  doc.blocks.push({
    type: "lineup", eyebrow: p.lineupEyebrow, heading: p.lineupTitle, intro: p.lineupDescription,
    items: p.lineup.map((l) => ({ title: l.title, badge: l.badge, copy: l.copy, cta: cta("View on official store", go(g, l.src)) })),
  });
  doc.faqNote = p.faqNote;
  doc.mobileCta = cta(p.mobileCtaLabel, go(g, "mobile-sticky"));
  if (Array.isArray(p.faqs) && p.faqs.length && p.faqs.every((f) => isObj(f) && typeof f.question === 'string')) doc.faqs = p.faqs;
}

// shared shapes for the 2-3 inline-JSX families, driven by element order
function textSeq(slug, file) { return (files(slug)[file] || { text: [] }).text; }

function mapMatcherFamily(slug, doc) {
  const f = files(slug)["client.tsx"], c = f.consts, g = doc.brand.goSlug;
  const T = f.text;
  const h1i = T.findIndex((t) => t.tag === "h1");
  const h2s = T.map((t, i) => (t.tag === "h2" ? i : -1)).filter((i) => i >= 0);
  const hp = findProps(slug, "StoreHero")[0] || {};
  doc.hero = {
    eyebrow: h1i > 0 ? T[h1i - 1].t : undefined, title: T[h1i].t, lead: T[h1i + 1].t, context: [], chips: [],
    cta: cta(str(hp.ctaLabel), resolveHref(hp.ctaHref) || go(doc.brand.goSlug, "store-page")),
  };
  const mIdx = h2s[0];
  for (let i = h1i + 2; i < mIdx - 1; i++) if (T[i].tag === "p") doc.hero.context.push(T[i].t);
  // matcher
  const mset = c.MATCHES;
  const options = Object.entries(mset).map(([id, m]) => optionOf(id, m, g));
  const chip = (T.slice(mIdx, mIdx + 8).find((t) => t.tag === "span") || {}).t;
  doc.blocks.push({ type: "matcher", eyebrow: T[mIdx - 1].t, heading: T[mIdx].t, intro: T[mIdx + 1].t, chip, options });
  // optional lineup (hokmakeup / wearyourwords)
  const li = allConsts(slug).LINEUP_ITEMS;
  if (Array.isArray(li) && li.length) doc.blocks.push(lineupFromItems(li, g));
  // links
  const linkH = h2s[1];
  if (linkH !== undefined) { doc.linksHeading = T[linkH].t; doc.linksEyebrow = T[linkH - 1].t; }
  doc.links = allEls(slug).filter((e) => (e.tag === "Link") && e.href && e.text && !/^#/.test(e.href)).map((e) => ({ label: e.text, href: e.href }));
  const ex = findProps(slug, "ExploreStoreCta")[0];
  if (ex) doc.exploreCta = { text: str(ex.description), cta: cta(`Explore ${ex.storeName}`, resolveHref(ex.href)) };
  const fq = findProps(slug, "FaqSection")[0];
  if (fq && str(fq.eyebrow)) doc.faqEyebrow = fq.eyebrow;
  doc.design.icon = (/function (\w+Icon)\(/.exec(f.src) || [])[1];
  const svg = extractSvg(f.src, doc.design.icon);
  if (svg) doc.design.iconShapes = svg;
}

function linkCta(label,href,sub){
  if(/^https?:\/\//.test(href)){
    if(CUR.vBrand) return cta(label,href,{via:"vcommission",brand:CUR.vBrand,sub:String(sub||"store_page")});
    return cta(label,href,{via:"direct"});
  }
  return cta(label,href);
}
const COPY_KEYS=["hook","copy","desc","description","detail","note","styling","why","body","text","blurb","summary","tagline","verdict"];
const TITLE_KEYS=["title","name","label","collection","heading","model"];
function itemOf(i,g){
  const pick=(keys)=>keys.map(k=>[k,i[k]]).find(([k,v])=>typeof v==="string"&&v);
  const t=pick(TITLE_KEYS), c=pick(COPY_KEYS);
  const used=new Set([t&&t[0],c&&c[0],"badge","image","img","alt","icon","src","cta","ctaLabel","ctaHref","href","url","link","external","sub","subId","targetUrl"].filter(Boolean));
  const out={title:t?t[1]:"Item"};
  if(typeof i.badge==="string"&&i.badge) out.badge=i.badge;
  if(c) out.copy=c[1];
  const img=typeof i.img==="string"?i.img:typeof i.image==="string"?i.image:(isObj(i.image)&&typeof i.image.src==="string"?i.image.src:undefined);
  if(img) out.image={src:img,alt:i.alt||(isObj(i.image)&&i.image.alt)||""};
  const href=[i.href,i.ctaHref,i.url,i.link].find(v=>typeof v==="string"&&v);
  const label=(typeof i.cta==="string"&&i.cta)||(typeof i.ctaLabel==="string"&&i.ctaLabel)||"View on official store";
  if(href) out.cta=linkCta(label,href,i.sub||i.subId||i.src);
  else if(typeof i.src==="string"&&g) out.cta=cta(label,go(g,i.src));
  const meta={};
  for(const [k,v] of Object.entries(i)){ if(used.has(k)) continue; if(typeof v==="string"||typeof v==="number") meta[k]=String(v); else if(Array.isArray(v)&&v.every(x=>typeof x==="string")) meta[k]=v.join(" · "); }
  if(Object.keys(meta).length) out.meta=meta;
  return out;
}
function lineupFromItems(items,g,extra={}){ return {type:"lineup",...extra,items:items.map(i=>itemOf(i,g))}; }


function money(v){ return typeof v==="number"? "\u20b9"+v.toLocaleString("en-IN") : (typeof v==="string"&&v?v:undefined); }
function dealCardsFrom(arr,g,head,intro){
  return {type:"dealCards",heading:head.heading||"Deals",...(head.eyebrow?{eyebrow:head.eyebrow}:{}),...(intro?{intro}:{}),
    items:arr.map(i=>({
      name:i.name||i.title||"Item",...(i.model?{model:String(i.model)}:{}),
      ...(typeof i.image==="string"?{image:{src:i.image,alt:i.alt||""}}:{}),
      ...(money(i.dealPrice??i.price??i.priceLabel)?{price:money(i.dealPrice??i.price??i.priceLabel)}:{}),
      ...(money(i.originalPrice??i.mrp??i.mrpLabel)?{mrp:money(i.originalPrice??i.mrp??i.mrpLabel)}:{}),
      ...(i.savings!=null?{savings:money(i.savings)}:{}),
      ...(i.code?{code:String(i.code)}:{}),
      ...(i.bestFor?{bestFor:i.bestFor}:{}),...(i.verdict?{verdict:i.verdict}:{}),
      ...(Array.isArray(i.specs)?{specs:i.specs.filter(isObj).map(s=>({label:String(s.label),value:String(s.value)}))}:{}),
      ...(i.accent?{accent:String(i.accent)}:{}),
      ...((i.targetUrl&&i.src&&CUR.asusProgram)?{cta:cta(i.cta||"View on official store",i.targetUrl,{via:"admitad-out",program:CUR.asusProgram,sub:String(i.src)})}:
          (i.href||i.ctaHref||i.targetUrl)?{cta:linkCta(i.cta||"View on official store",i.href||i.ctaHref||i.targetUrl,i.sub||i.src)}:(i.src&&g?{cta:cta(i.cta||"View on official store",go(g,i.src))}:{})),
    }))};
}
function comparisonFrom(arr,head,intro){
  const keys=[...new Set(arr.flatMap(i=>Object.keys(i)))].filter(k=>arr.some(i=>typeof i[k]==="string"||typeof i[k]==="number"));
  return {type:"comparison",...head,...(intro?{intro}:{}),columns:keys,rows:arr.map(i=>keys.map(k=>i[k]==null?"":String(i[k])))};
}

let LABELMAP=null;
function optionOf(id,m,g){
  const p=isObj(m.product)?m.product:m;
  const o={id:String(m.id||id),label:String(m.label||p.label||(LABELMAP&&LABELMAP[m.id||id])||id)};
  const headline=m.headline||m.sublabel; if(typeof headline==="string"&&headline) o.headline=headline;
  const name=p.name||m.name; if(typeof name==="string"&&name) o.name=name;
  const detail=p.detail||m.detail||p.desc||m.desc; if(typeof detail==="string"&&detail) o.detail=detail;
  let bullets=m.bullets||p.bullets;
  if(!bullets){ const k=Object.keys(m).find(k=>!["bullets","product"].includes(k)&&Array.isArray(m[k])&&m[k].length&&m[k].every(b=>typeof b==="string")); if(k){ bullets=m[k]; o._bulletKey=k; } }
  if(Array.isArray(bullets)&&bullets.every(b=>typeof b==="string")) o.bullets=bullets;
  const label=p.cta||m.cta, src=p.src||m.src, href=p.href||m.href||p.ctaHref||m.ctaHref;
  if(typeof label==="string"){ if(typeof href==="string"&&href) o.cta=cta(label,href); else if(typeof src==="string"&&g) o.cta=cta(label,go(g,src)); }
  const used=new Set(["id","label","headline","sublabel","name","detail","desc","bullets","cta","src","href","ctaHref","product",o._bulletKey]);
  delete o._bulletKey;
  const extra=Object.entries(m).filter(([k,v])=>!used.has(k)&&typeof v==="string"&&v).map(([,v])=>v);
  if(extra.length) o.note=extra.join(" \u00b7 ");
  return o;
}
function matcherFrom(arr,g,head,intro,chip){
  return {type:"matcher",...(head&&head.eyebrow?{eyebrow:head.eyebrow}:{}),heading:(head&&head.heading)||"Find your match",...(intro?{intro}:{}),...(chip?{chip}:{}),options:arr.map((m,i)=>optionOf(m.id||String(i),m,g))};
}

function extractSvg(src, fn) {
  if (!fn) return undefined;
  const m = new RegExp("function " + fn + "\\([^)]*\\)\\s*\\{[\\s\\S]*?<svg[^>]*>([\\s\\S]*?)</svg>").exec(src);
  if (!m) return undefined;
  const shapes = [];
  for (const t of m[1].matchAll(/<(path|ellipse|circle|rect|line|polyline|polygon)\b([^>]*?)\/?>/g)) {
    const attrs = {};
    for (const a of t[2].matchAll(/([\w-]+)="([^"]*)"/g)) attrs[a[1]] = a[2];
    shapes.push({ tag: t[1], attrs });
  }
  return shapes.length ? shapes : undefined;
}

function mapLuxComponent(slug,doc){
  const p=findProps(slug,"LuxuryStoreClient")[0];
  const slotsName=(p.slots&&p.slots.$ref)||(p.slots&&p.slots.$expr)||"";
  const slots=LUX[slotsName];
  doc.template="luxury";
  doc.hero={eyebrow:str(p.showcaseEyebrow),title:doc.brand.name,lead:str(p.tagline),context:[],chips:[],cta:cta(`Visit ${doc.brand.name}`,go(doc.brand.goSlug,"store-page"))};
  if(str(p.showcaseLead)) doc.hero.context.push(p.showcaseLead);
  if(Array.isArray(slots)) doc.blocks.push({type:"lineup",eyebrow:str(p.showcaseEyebrow),heading:"The edit",items:slots.map(sl=>({title:sl.collection,...(sl.kicker?{badge:sl.kicker}:{}),copy:sl.styling,...(sl.image?{image:{src:sl.image,alt:sl.alt||""}}:{}),cta:cta("Explore on official store",go(doc.brand.goSlug,"luxury"))}))});
  else doc.legacy.notes.push("slots not resolved: "+slotsName);
  if(Array.isArray(p.faqs)&&p.faqs.length&&p.faqs.every(f=>isObj(f)&&f.question)) doc.faqs=p.faqs;
}
function mapAcer(slug,doc){
  const f=files(slug)["client.tsx"],c=f.consts,g=doc.brand.goSlug,T=f.text;
  const tx=(tag,i=0)=>T.filter(t=>t.tag===tag)[i]&&T.filter(t=>t.tag===tag)[i].t;
  doc.template="guide";
  doc.hero={eyebrow:T[0].t,title:`${tx("h1")} ${tx("span")}`.trim(),lead:T.find(t=>t.tag==="p"&&words(t.t)>12).t,context:[],
    chips:(c.TRUST_BADGES||[]).map(b=>b.label),
    cta:{label:"See Current Deals & Codes",href:"#deals"},secondaryCta:cta("Visit Official Store",go(g,"official-store"))};
  const items=(c.PRODUCTS||[]).map(p=>({name:p.headline,image:{src:p.image,alt:p.alt},code:p.couponCode,offer:p.offerInfo,points:p.points,accent:p.accent,cta:cta(p.ctaLabel,go(g,`coupon-${p.id}`))}));
  const tp=T.findIndex(t=>t.t==="Tablet Offer");
  items.push({name:T[tp].t.replace(/ Offer$/,"")+"s",code:c.TABLET_COUPON.code,offer:c.TABLET_COUPON.offerInfo,verdict:T[tp+1].t,cta:cta("Check Acer Store",go(g,"coupon-tablet"))});
  const h2=T.findIndex(t=>t.tag==="h2");
  doc.blocks.push({type:"dealCards",eyebrow:T[h2-1].t,heading:T[h2].t,intro:T[h2+1].t,items});
  const h3=T.find(t=>t.tag==="h3");
  doc.blocks.push({type:"cta",heading:h3.t,text:T[T.indexOf(h3)+1].t,cta:cta("Visit Official Acer Store",go(g,"official-store"))});
  doc.disclosure=T.find(t=>/^Disclaimer/.test(t.t)).t;
  doc.legacy.notes.push("Not migrated on purpose: sticky 'Limited-Time Offer… Don't miss out!' banner (no real end date = fake urgency).");
  doc.legacy.notes.push("Original page also rendered <VerifiedResearchPanel kind=store> and <VerifiedListingsTable store=acer>: live/verified data, not static content.");
}
function mapAsusPost(slug,doc){
  const f=files(slug)["client.tsx"],T=f.text;
  const start=/PROMO_START\s*=\s*new Date\("(\d{4}-\d{2}-\d{2})/.exec(f.src),end=/PROMO_END\s*=\s*new Date\("(\d{4}-\d{2}-\d{2})/.exec(f.src);
  const checked=/SPECS_CHECKED\s*=\s*"([^"]+)"/.exec(f.src);
  doc.hero.eyebrow=T[3].t; doc.hero.lead=T[5].t; doc.template="guide"; doc.hero.cta=cta(T[7].t,go(doc.brand.goSlug,(/HERO_SRC\s*=\s*"([^"]+)"/.exec(f.src)||[])[1]||"asus-india-hero"));
  doc.hero.promo={label:T[1].t.split(" \u2022 ")[0],...(start?{start:start[1]}:{}),...(end?{end:end[1]}:{})};
  doc.highlights=[[9,10],[11,12],[13,14]].map(([a,b])=>({title:T[a].t,body:T[b].t}));
  const dc=doc.blocks.find(b=>b.type==="dealCards"&&b.items.length===4&&b.items[0].price);
  doc.blocks=doc.blocks.filter(b=>!(b.type==="dealCards"&&b!==dc));
  if(dc){ dc.heading=T[16].t; dc.intro=T[17].t+" "+T[19].t+T[18].t; dc.note=T[22].t;
    if(start&&end) dc.window={start:start[1],end:end[1],label:"18\u201330 November 2026"}; if(checked) dc.checkedLabel="Specs checked: "+checked[1]; }
  doc.blocks=doc.blocks.filter(b=>!(b.type==="dealCards"&&b!==dc));
  { // restore the dynamically-built links and the card-style "at a glance" section
    const cc=files(slug)["content.ts"].consts, g=doc.brand.goSlug;
    const matcherSrc=(/MATCHER_SRC\s*=\s*"([^"]+)"/.exec(f.src)||[])[1]||"asus-india-matcher";
    for(const b of doc.blocks){
      if(b.type==="lineup"&&b.items.length===cc.ASUS_LINEUP.length) b.items.forEach((it,i)=>{ it.cta=cta("View on ASUS India",go(g,`asus-india-lineup-${cc.ASUS_LINEUP[i].slug}`)); if(cc.ASUS_LINEUP[i].outcome&&!it.meta) it.meta={outcome:cc.ASUS_LINEUP[i].outcome}; });
      if(b.type==="matcher"){ b.options.forEach(o=>{ const m=cc.ASUS_MATCHES[o.id]; if(m){ o.note=`Recommended spec: ${m.spec} \u00b7 Indicative range: ${m.budget}`; } o.cta=cta("View Matching Models on ASUS India",go(g,matcherSrc)); }); }
    }
    const ci=doc.blocks.findIndex(b=>b.type==="comparison");
    if(ci>=0){ const old=doc.blocks[ci];
      doc.blocks[ci]={type:"lineup",eyebrow:old.eyebrow,heading:old.heading,intro:old.intro,items:cc.ASUS_COMPARISONS.map(p=>({title:p.name,meta:{"Best for":p.bestFor,"Key traits":p.keySpec,"Indicative range":p.budget},cta:cta("Check Live Price & Configs",go(g,`asus-india-compare-${p.id}`))}))}; }
    doc.blocks=doc.blocks.filter(b=>b.type!=="comparison");
  }
  const adobe=/ASUS_ADOBE_TARGET_URL\s*=\s*"([^"]+)"/.exec(f.src);
  if(adobe&&CUR.asusProgram){
    const i=doc.blocks.findIndex(b=>b.type==="dealCards");
    doc.blocks.splice(i+1,0,{type:"cta",heading:T[33].t,text:T[34].t+" "+T[35].t,cta:cta("View Adobe Bundle Offer",adobe[1],{via:"admitad-out",program:CUR.asusProgram,sub:"asus-adobe-creative-cloud"})});
  }
  { // assemble in the page's real order
    const pick=(type,hd)=>doc.blocks.find(b=>b.type===type&&(b.heading||"").startsWith(hd));
    const tips={type:"tips",heading:T[37].t,items:[[39,38],[41,40],[43,42],[45,44]].map(([a,b])=>`${T[a].t} ${T[b].t}`),note:T[46].t};
    const wait={type:"prose",heading:T[47].t,paragraphs:[`${T[48].t} ${T[50].t}${T[49].t}`,`${T[52].t}: ${T[51].t}`,`${T[54].t}: ${T[53].t}`,T[55].t]};
    const lineupB=doc.blocks.find(b=>b.type==="lineup"&&(b.heading||"").startsWith("Explore ASUS"));
    const compare=doc.blocks.find(b=>b.type==="lineup"&&(b.heading||"").startsWith("ASUS laptop families at"));
    const outcomes=pick("lineup","What the right ASUS"); if(outcomes&&!outcomes.intro) outcomes.intro=T[83].t;
    const specs=pick("lineup","Specs, explained");
    if(lineupB){ lineupB.eyebrow=T[56].t; lineupB.heading=T[57].t; lineupB.intro=T[58].t; }
    const m=doc.blocks.find(b=>b.type==="matcher"); if(m){ m.heading=T[61].t; m.intro=T[62].t; delete m.eyebrow; }
    if(compare){ compare.heading=T[67].t; compare.intro=T[68].t; }
    const dealB=doc.blocks.find(b=>b.type==="dealCards"), adobeB=doc.blocks.find(b=>b.type==="cta");
    if(dealB) dealB.eyebrow=T[15].t;
    doc.faqEyebrow=T[86].t; doc.disclosure=`${T[8].t} ${T[31].t}`;
    doc.blocks=[dealB,adobeB,tips,wait,lineupB,m,compare,outcomes,specs].filter(Boolean);
  }
  doc.legacy.notes.push("Asus: hero lead/eyebrow, promo window and deal intro were set by a dedicated step; the rest is generic conversion (needsReview).");
}
function mapLuxBespoke(slug,doc){
  const fn=Object.keys(files(slug)).find(f=>/LuxuryPage/.test(f)); const f=files(slug)[fn], c=f.consts, T=f.text, g=doc.brand.goSlug;
  const slotsKey=Object.keys(LUX).find(k=>new RegExp(slug.split("-")[0].toUpperCase().replace("BATH","BATH")).test(k)&&/SLOTS/.test(k))||Object.keys(LUX).find(k=>/SLOTS/.test(k)&&(slug==="palmonas"?/PALMONAS/:/BATH|BBW/).test(k));
  const slots=LUX[slotsKey]||[];
  const href=(k)=>c[k]&&typeof c[k]==="string"?c[k]:go(g,"store-page");
  doc.template="luxury";
  doc.hero={eyebrow:T[0].t,title:T[1].t,lead:T[2].t,context:[],chips:[],cta:cta(T[3].t.replace(/\s*\u2192\s*$/,""),href("STORE_HREF"))};
  doc.highlights=[[5,6],[7,8],[9,10]].map(([a,b])=>({title:T[a].t,body:T[b].t}));
  const items=slots.map(sl=>({title:sl.collection,...(sl.kicker?{badge:sl.kicker}:{}),copy:sl.styling,...(sl.image?{image:{src:sl.image,alt:sl.alt||""}}:{}),cta:cta("Explore on official store",href("CARD_HREF"))}));
  if(items.length) doc.blocks.push({type:"lineup",eyebrow:T[0].t,heading:"The edit",items});
  doc.blocks.push({type:"matcher",eyebrow:T[11].t,heading:T[12].t,options:c.MOODS.map(m=>({id:m.id,label:m.label,detail:m.tip,bullets:(m.matches||[]).map(i=>slots[i]&&slots[i].collection).filter(Boolean),cta:cta(T[14].t,href("CARD_HREF"))}))});
  doc.blocks.push({type:"cta",eyebrow:T[15].t,heading:T[16].t,cta:cta(T[17].t.replace(/\s*\u2192\s*$/,""),href("CURATOR_HREF")!==go(g,"store-page")?href("CURATOR_HREF"):href("MATCHER_HREF"))});
  doc.mobileCta=cta(T[19].t.replace(/\s*\u2192\s*$/,""),href("MOBILE_HREF"));
  doc.legacy.notes.push("Mood `matches` indexes were resolved to collection names (shown as bullets).");
}
function mapHeroOnly(slug, doc) {
  // StoreHero + inline sections (headings, paragraphs, inline arrays) + FAQ
  genericFallback(slug, doc, "hero-only");
}

// ---- generic fallback: ordered stream converter for bespoke pages -----------
const isShort=(t)=>words(t)<=7&&!/[.!?]$/.test(t);
function streamNodes(slug){
  const nodes=[]; const fl=files(slug); const consts=allConsts(slug);
  const order=Object.keys(fl).sort((a,b)=>(a==="page.tsx")-(b==="page.tsx"));
  let base=0;
  for(const f of order){
    const r=fl[f];
    for(const t of r.text){ if(/^(Offers refresh weekly\. Tap|to see the latest deals directly on checkout)/i.test(t.t)) continue; nodes.push({pos:base+t.pos,kind:"text",tag:t.tag,t:t.t}); }
    for(const a of r.inlineArrays||[]) nodes.push({pos:base+a.pos,kind:"arr",value:a.value});
    for(const m of r.mapRefs||[]){ const v=consts[m.ident]; if(Array.isArray(v)) nodes.push({pos:base+m.pos,kind:"arr",value:v,ident:m.ident}); }
    for(const e of r.els||[]) if((e.tag==="Link"||e.tag==="a")&&e.href&&e.text&&!(words(e.text)<=2&&/^(shop|go to|visit|view|buy|check)\b/i.test(e.text))) nodes.push({pos:base+e.pos,kind:"link",href:e.href,text:e.text});
    base+=r.src.length+10;
  }
  // sweep: top-level data constants not yet placed, positioned at first use in the JSX
  const placed=new Set(nodes.filter(n=>n.kind==="arr"&&n.ident).map(n=>n.ident));
  const skip=/^(FAQS?|.*_FAQS|ICONS|REL|TAB_ORDER|ORDER|LABEL|[A-Z_]*HREF|[A-Z_]*SRC|[A-Z_]*URL|TITLE|DESCRIPTION|PROMO_.*|SPECS_CHECKED|ASUS_ADMITAD_PROGRAM)$/;
  for(const f of order){
    const r=fl[f];
    for(const [name,v] of Object.entries(r.consts)){
      if(placed.has(name)||skip.test(name)) continue;
      let arr=null;
      if(objArr(v)) arr=v;
      else if(isObj(v)&&!isUnres(v)){ const vals=Object.entries(v); if(vals.length>=2&&vals.every(([,x])=>isObj(x)&&!isUnres(x))) arr=vals.map(([k,x])=>({id:k,...x})); }
      if(!arr||!arr.length) continue;
      const defEnd=r.src.indexOf(name)+name.length;
      const use=r.src.indexOf(name,defEnd+1);
      const jsxStart=r.src.indexOf("return (");
      const pos=Math.max(use,jsxStart>0?jsxStart:0);
      nodes.push({pos:pos<0?r.src.length:pos,kind:"arr",value:arr,ident:name,swept:true});
      placed.add(name);
    }
  }
  const seen=new Set(), out=[];
  for(const n of nodes.sort((a,b)=>a.pos-b.pos)){
    if(n.kind==="arr"){
      if(Array.isArray(n.value)&&n.value.length&&n.value.every(x=>isObj(x)&&"question" in x&&"answer" in x)) continue;
      const k=JSON.stringify(n.value); if(seen.has(k)) continue; seen.add(k);
    }
    out.push(n);
  }
  return out;
}
function genericFallback(slug,doc,family){
  LABELMAP=(isObj(allConsts(slug).LABEL)&&!isUnres(allConsts(slug).LABEL))?allConsts(slug).LABEL:null;
  const hp=findProps(slug,"StoreHero")[0]||{};
  const nodes=streamNodes(slug);
  const h1=nodes.find(n=>n.kind==="text"&&n.tag==="h1");
  doc.hero={title:(h1&&h1.t)||str(hp.heading)||doc.hero.title,lead:str(hp.subtitle),context:[],chips:[],cta:cta(str(hp.ctaLabel)||`Shop ${doc.brand.name}`,resolveHref(hp.ctaHref)||go(doc.brand.goSlug,"store-page"))};
  const sections=[]; let cur={heading:undefined,eyebrow:undefined,paras:[],tags:[],arrays:[],links:[],names:new Map(),subs:[]}; sections.push(cur);
  let lastText=null;
  for(const n of nodes){
    if(n.kind==="text"){
      if(n.tag==="h1") continue;
      if(n.tag==="h2"){
        let eyebrow;
        if(lastText&&lastText.tag==="p"&&cur.paras.length&&cur.paras[cur.paras.length-1]===lastText.t&&isShort(lastText.t)){ eyebrow=cur.paras.pop();cur.tags.pop(); }
        cur={heading:n.t,eyebrow,paras:[],tags:[],arrays:[],links:[],names:new Map(),subs:[]}; sections.push(cur); lastText=n; continue;
      }
      if((n.tag==="h3"||n.tag==="h4")&&words(n.t)>=1){ cur.subs.push({title:n.t,copy:[]}); lastText=n; continue; }
      if(cur.subs.length&&["p","span"].includes(n.tag)&&words(n.t)>=3&&!cur.subs[cur.subs.length-1].closed){ cur.subs[cur.subs.length-1].copy.push(n.t); lastText=n; continue; }
      if(["p","li","span","strong","h3","h4","td","th","dt","dd","button","summary","blockquote"].includes(n.tag)&&words(n.t)>=3){
        if(cur.paras[cur.paras.length-1]!==n.t){cur.paras.push(n.t);cur.tags.push(n.tag);}
      }
      lastText=n;
    } else if(n.kind==="arr"){ cur.arrays.push(n.value); if(n.ident) cur.names.set(n.value,n.ident); }
    else if(n.kind==="link"){ if(/^\/go\/|^https?:\/\//.test(n.href)) (cur.ctas??=[]).push(cta(n.text,n.href)); else cur.links.push({label:n.text,href:n.href}); }
  }
  const g=doc.brand.goSlug;
  if(!doc.hero.lead){
    const intro=sections[0]; const i=intro.paras.findIndex((p,ix)=>intro.tags[ix]==="p"&&words(p)>=8);
    if(i>=0){ doc.hero.lead=intro.paras[i]; intro.paras.splice(i,1); intro.tags.splice(i,1); }
  }
  for(const sec of sections){
    const blocks=[];
    const objs=sec.arrays.filter(objArr), strs=sec.arrays.filter(a=>Array.isArray(a)&&a.length&&a.every(x=>typeof x==="string"));
    let head={eyebrow:sec.eyebrow,heading:sec.heading};
    if(sec.subs.length>=2){ blocks.push({type:"lineup",...head,items:sec.subs.map(x=>({title:x.title,...(x.copy.length?{copy:x.copy.join(" ")}:{})}))}); head={}; }
    else if(sec.subs.length===1){ const x=sec.subs[0]; sec.paras.push(x.title,...x.copy); sec.tags.push("p",...x.copy.map(()=>"p")); }
    let intro; 
    const liCount=sec.tags.filter(t=>t==="li"||t==="span").length;
    let paras=sec.paras;
    if(objs.length){ if(paras.length&&sec.tags[0]==="p"&&words(paras[0])>=6){intro=paras[0];paras=paras.slice(1);}
      for(const a of objs){
        const nm=(sec.names&&sec.names.get(a))||"";
        const hasPrice=a.some(i=>"dealPrice" in i||"price" in i||"priceLabel" in i);
        if(/COMPARISON/i.test(nm)){ blocks.push(comparisonFrom(a,head,intro)); }
        else if(/MATCH/i.test(nm)){ blocks.push(matcherFrom(a,g,head,intro)); }
        else if(/DEAL|PRODUCT/i.test(nm)&&hasPrice){ blocks.push(dealCardsFrom(a,g,head,intro)); }
        else blocks.push(lineupFromItems(a,g,{...head,...(intro?{intro}:{})}));
        head={}; intro=undefined;
      } }
    for(const a of strs){ blocks.push({type:"tips",...head,items:a}); head={}; }
    if(paras.length){
      const tipsLike=liCount>=Math.ceil(paras.length*0.6)&&paras.length>=2;
      blocks.push(tipsLike?{type:"tips",...head,items:paras}:{type:"prose",...head,paragraphs:paras}); head={};
    }
    if(sec.links.length){ blocks.push({type:"linkList",...head,items:sec.links}); head={}; }
    for(const c2 of sec.ctas||[]) if(!JSON.stringify(blocks).includes(JSON.stringify(c2.href))) blocks.push({type:"cta",cta:c2});
    if(head.heading&&!blocks.length) blocks.push({type:"prose",...head,paragraphs:[head.heading]});
    doc.blocks.push(...blocks);
  }
  // stack example + related props
  for(const p of findProps(slug,"StackingExample")){
    if(typeof p.title==="string"&&Array.isArray(p.lines)) doc.blocks.push({type:"stack",title:p.title,lead:str(p.lead),lines:p.lines.map(l=>isObj(l)?{label:String(l.label??l.name??""),value:String(l.value??l.amount??"")}:{label:String(l),value:""}),total:str(p.total),saving:str(p.saving),note:str(p.note)});
  }
  doc.needsReview=true;
}

// ---- unmapped detection ----------------------------------------------------
function flatStrings(v, out = []) {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => flatStrings(x, out));
  else if (isObj(v)) for (const [k, x] of Object.entries(v)) if (k !== "legacy") flatStrings(x, out);
  return out;
}
function candidates(slug) {
  const out = new Set();
  const add = (s) => { if (typeof s === "string" && words(s) >= 3 && !/^(https?:|\/|#|\$\{)/.test(s) && !/^[a-z]+-[a-z0-9-]+$/.test(s)) out.add(s); };
  const walk = (v) => { if (typeof v === "string") add(v); else if (Array.isArray(v)) v.forEach(walk); else if (isObj(v) && !isUnres(v)) Object.values(v).forEach(walk); };
  for (const f of Object.values(files(slug))) {
    f.text.forEach((t) => add(t.t));
    f.els.forEach((e) => add(e.text));
    walk(f.consts);
    f.props.forEach((p) => { if (!/^(ArrowUpRight|Image|Icon|StoreHero|LiveOffersSection)$/.test(p.tag) || p.tag === "StoreHero") walk(p.props); });
    (f.inlineArrays || []).forEach(walk);
  }
  return [...out];
}
const TW = /(?:^|\s)(?:[a-z0-9]+:)*(?:-?(?:h|w|px|py|pt|pb|mt|mb|ml|mr|p|m|gap|text|bg|border|rounded|shrink|grow|max|min|space|leading|tracking|font|ring|shadow|opacity|inset|top|left|right|bottom|z|col|row|aspect|size|object|line)-[\w\[\]\/.#%()-]+|flex|grid|block|inline-flex|hidden|relative|absolute|fixed|sticky|truncate|underline|italic|uppercase)(?=\s|$)/;
const CHROME = /^(official store|select a tab|loading|copy code|code copied|view offer|shop now|sponsored|affiliate)/i;
function captureUnmapped(slug, doc) {
  const have = flatStrings(doc).map(norm);
  const hay = have.join(" \u0001 ");
  const un = [];
  for (const c of candidates(slug)) {
    const n = norm(c);
    if (hay.includes(n)) continue;
    if (CHROME.test(c)) continue;
    if (TW.test(c) && !/[.!?,]/.test(c)) continue;
    // metadata strings that live in page.tsx baseMetadata are covered by seo
    un.push(c);
  }
  const isClass=(c)=>{const t=c.split(/\s+/);return t.length>=1&&t.every(x=>/^[!\w:\-\[\]#%.\/${}()+]+$/.test(x))&&t.filter(x=>/[-:\[\]$]/.test(x)).length>=Math.ceil(t.length*0.6)&&!/[A-Z][a-z]+\s[a-z]+\s[a-z]+/.test(c)};
  const isChrome=(c)=>isClass(c)||/^(Offers refresh weekly|to see the latest deals directly)/i.test(c)||/^AJIO · Everything/.test(c)||/^(visit|shop|check|view|buy|claim|go to|browse|open|copied|copy|shown at checkout|final amount shown|upgrade your)\b/i.test(c)&&words(c)<=8 || /nofollow sponsored|^[\w\s,.&;↗→-]{0,3}$/.test(c);
  doc.legacy.unmapped = un.filter(c=>!isChrome(c));
  doc.legacy.chrome = un.filter(isChrome);
}

module.exports = { setBrand:(n)=>{CUR.brandName=n;}, mapLuxBespoke, mapAsusPost, mapAcer, mapLuxComponent, streamNodes, itemOf, H, files, allConsts, envelope, mapGuideKit, mapMatcherFamily, mapHeroOnly, genericFallback, captureUnmapped, flatStrings, norm, words, cta, go, resolveHref, lineupFromItems, findProps, allEls, allSrc, textSeq, isObj, str, LUX, candidates, extractSvg };
