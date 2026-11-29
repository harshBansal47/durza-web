const fs=require('fs');
const X=require('./extract.js');
const {H,files,allConsts,envelope,findProps,allSrc}=X;
function familyOf(slug){
  const c=allConsts(slug), src=allSrc(slug);
  if(slug==='hok-makeup') return 'redirect-stub';
  if(findProps(slug,'StoreGuidePage').length) return 'guide-kit';
  if(findProps(slug,'LuxuryStoreClient').length) return 'lux-component';
  if(['palmonas','bath-and-body-works'].includes(slug)) return 'lux-bespoke';
  if(c.MATCHES&&findProps(slug,'LiveOffersSection').length&&findProps(slug,'StoreHero').length) return 'matcher';
  if(['acer','asus','lenovo','milton','salty','firstcry','amazon-in'].includes(slug)) return 'bespoke-'+slug;
  if(findProps(slug,'OfferCard').length||findProps(slug,'StackingExample').length||findProps(slug,'ProductDealRouter').length) return 'offer-card';
  if(findProps(slug,'StoreHero').length&&findProps(slug,'FaqSection').length) return 'hero-only';
  return 'other';
}
const LUXURY={ // curated by brand category: aspirational fashion / jewellery / fragrance / lingerie / footwear
 'charles-and-keith':['high','Named by you; bags & footwear house'],
 'palmonas':['high','Named by you; 18K demi-fine jewellery; already has a bespoke luxury page'],
 'bath-and-body-works':['high','Already built on luxury components (fragrance/home spa edit)'],
 'victorias-secret':['high','Already uses LuxuryStoreClient with real image slots'],
 'vero-moda':['high','Already uses LuxuryStoreClient (editorial fashion)'],
 'aldo-shoes':['medium','Footwear/bags; has ALDO luxury image slots defined in lib/luxury-images'],
 'neesh-perfumes':['medium','Extrait de parfum; fragrance is image/mood-led'],
 'hirafragrance':['medium','Attars & oils; fragrance is image/mood-led'],
 'italojewerly':['medium','Moissanite & 925 silver jewellery'],
 'salty':['medium','Anti-tarnish jewellery; collections-led page'],
};
const GUIDE_BESPOKE=['acer','asus','lenovo','milton','firstcry','amazon-in','purevpn','hokmakeup','wearyourwords'];
const BORDERLINE={ // flagged so you can flip them: slug -> [current template alt, why]
 'lavie-world':['luxury','handbags: could be image-led'],'the-bear-house':['luxury','premium menswear'],
 'levis':['luxury','denim: mass-market, kept showcase'],'blissclub':['luxury','activewear: kept showcase'],
 'hacoo':['luxury','streetwear marketplace'],'dot-and-key':['guide','skincare with a rich matcher'],
 'mymuse':['luxury','intimate wellness'],'croma':['guide','electronics retailer, short page'],
 'reliance-digital':['guide','electronics retailer, short page'],'hokmakeup':['luxury','makeup with image cards'],
 'wearyourwords':['luxury','embellished denim with editorial images'],'igp':['showcase','gifting; stacking maths'],
};
function classify(slug,fam){
  if(LUXURY[slug]) return ['luxury',...LUXURY[slug]];
  if(fam==='guide-kit') return ['guide','high','Uses the shared StoreGuidePage: advantages + matcher + lineup + FAQs'];
  if(GUIDE_BESPOKE.includes(slug)) return ['guide','high','Long-form descriptive page (lineup/matcher/comparison/prose)'];
  if(fam==='matcher') return ['showcase','medium','Hero + 4-option matcher + links + live offers: commerce-first, short copy'];
  if(fam==='offer-card') return ['showcase','medium','Offer cards + stacking maths + tips: commerce-first'];
  if(fam==='hero-only') return ['showcase','medium','Hero + short lineup/CTA: CTA and content only'];
  return ['showcase','low','Unclassified'];
}
const OUT='/home/claude/work/out'; fs.rmSync(OUT,{recursive:true,force:true}); fs.mkdirSync(OUT,{recursive:true});
const report={};
for(const slug of Object.keys(H)){
  const fam=familyOf(slug);
  if(fam==='redirect-stub') continue;
  const doc=envelope(slug,fam);
  const OVR={acer:'Acer',asus:'ASUS',firstcry:'FirstCry',guvi:'GUVI',lenovo:'Lenovo',milton:'Milton',salty:'Salty','shop-tupperware':'Tupperware'}; if(OVR[slug]){ doc.brand.name=OVR[slug]; X.setBrand&&X.setBrand(OVR[slug]); }
  try{
    if(fam==='guide-kit') X.mapGuideKit(slug,doc);
    else if(fam==='lux-bespoke') X.mapLuxBespoke(slug,doc);
    else if(fam==='bespoke-acer') X.mapAcer(slug,doc);
    else if(fam==='lux-component') X.mapLuxComponent(slug,doc);
    else if(fam==='matcher'){ X.mapMatcherFamily(slug,doc); X.captureUnmapped(slug,doc);
      if(doc.legacy.unmapped.length>1){ const d2=envelope(slug,'matcher+generic'); X.genericFallback(slug,d2,'matcher+generic'); Object.assign(doc,d2); } }
    else if(fam==='hero-only') X.mapHeroOnly(slug,doc);
    else X.genericFallback(slug,doc,fam);
  }catch(e){ console.log('MAPPER FAIL',slug,fam,e.message); X.genericFallback(slug,doc,fam); doc.legacy.notes.push('mapper failed: '+e.message); }
  if(slug==='asus'){ try{ X.mapAsusPost(slug,doc);}catch(e){ doc.legacy.notes.push('asus post failed: '+e.message);} }
  { // drop prose/tips blocks that merely repeat FAQ text already stored in doc.faqs
    const fq=new Set(doc.faqs.flatMap(f=>[X.norm(f.question),X.norm(f.answer)]));
    doc.blocks=doc.blocks.filter(bl=>{ const ps=bl.paragraphs||bl.items; if(!Array.isArray(ps)||typeof ps[0]!=='string') return true; const hit=ps.filter(p=>fq.has(X.norm(p))).length; return hit<ps.length*0.8; });
  }
  X.captureUnmapped(slug,doc);
  const [tpl,conf,why]=classify(slug,fam); doc.template=tpl; doc.legacy.notes.push('template: '+tpl+' ('+conf+') — '+why);
  (global.CLS??=[]).push([slug,tpl,conf,why,fam,(BORDERLINE[slug]||[''])[0],(BORDERLINE[slug]||['',''])[1]]);
  fs.writeFileSync(`${OUT}/${slug}.json`,JSON.stringify(doc,null,2));
  (report[fam]??=[]).push([slug,doc.legacy.unmapped.length,doc.needsReview]);
}
for(const [fam,rows] of Object.entries(report)){
  console.log(`\n== ${fam} (${rows.length})  total unmapped strings: ${rows.reduce((a,r)=>a+r[1],0)}  |  `+rows.map(r=>r[0]+':'+r[1]).join(' '));
}

fs.writeFileSync(OUT+'/_classification.csv','slug,template,confidence,reason,legacy_family,could_also_be,why_borderline\n'+global.CLS.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\n')+'\n');
const cnt={};for(const r of global.CLS)cnt[r[1]]=(cnt[r[1]]||0)+1;console.log('templates:',JSON.stringify(cnt));
