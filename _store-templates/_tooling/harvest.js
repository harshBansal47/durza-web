// AST harvester: per store -> { consts, props, text, links, words }
const ts=require('/home/claude/durza-web/node_modules/typescript'),fs=require('fs'),path=require('path');
const ROOT='/home/claude/durza-web/app/stores';
const ENT={'&amp;':'&','&apos;':"'",'&quot;':'"','&lt;':'<','&gt;':'>','&nbsp;':' ','&rsquo;':'\u2019','&lsquo;':'\u2018','&ldquo;':'\u201c','&rdquo;':'\u201d','&mdash;':'\u2014','&ndash;':'\u2013','&hellip;':'\u2026','&middot;':'\u00b7','&bull;':'\u2022','&times;':'\u00d7','&rarr;':'\u2192','&check;':'\u2713'};
const decode=s=>s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi,m=>{if(ENT[m])return ENT[m];let x=/^&#x([0-9a-f]+);$/i.exec(m);if(x)return String.fromCodePoint(parseInt(x[1],16));x=/^&#(\d+);$/.exec(m);if(x)return String.fromCodePoint(+x[1]);return m});
const clean=s=>decode(s.replace(/\s+/g,' ').trim());

function makeEvaluator(sf, env){
  function ev(n){
    if(!n) return undefined;
    if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)) return n.text;
    if(ts.isNumericLiteral(n)) return Number(n.text);
    if(n.kind===ts.SyntaxKind.TrueKeyword) return true;
    if(n.kind===ts.SyntaxKind.FalseKeyword) return false;
    if(n.kind===ts.SyntaxKind.NullKeyword) return null;
    if(ts.isPrefixUnaryExpression(n)&&n.operator===ts.SyntaxKind.MinusToken){const v=ev(n.operand);return typeof v==='number'?-v:undefined}
    if(ts.isParenthesizedExpression(n)||ts.isAsExpression(n)||ts.isSatisfiesExpression?.(n)||ts.isNonNullExpression(n)) return ev(n.expression);
    if(ts.isArrayLiteralExpression(n)){const a=[];for(const e of n.elements){if(ts.isSpreadElement(e)){const v=ev(e.expression);if(Array.isArray(v))a.push(...v);else a.push({$unresolved:clean(e.getText(sf))})}else a.push(ev(e))}return a}
    if(ts.isObjectLiteralExpression(n)){const o={};for(const p of n.properties){
      if(ts.isPropertyAssignment(p)){const k=ts.isComputedPropertyName(p.name)?clean(p.name.getText(sf)):(p.name.text??p.name.getText(sf));o[k]=ev(p.initializer)}
      else if(ts.isShorthandPropertyAssignment(p)){o[p.name.text]=env.has(p.name.text)?env.get(p.name.text):{$ref:p.name.text}}
      else if(ts.isSpreadAssignment(p)){const v=ev(p.expression);if(v&&typeof v==='object')Object.assign(o,v)}
    }return o}
    if(ts.isIdentifier(n)){ if(env.has(n.text))return env.get(n.text); return {$ref:n.text}}
    if(ts.isTemplateExpression(n)){let s=n.head.text;for(const sp of n.templateSpans){const v=ev(sp.expression);s+=(typeof v==='string'||typeof v==='number')?v:'${'+clean(sp.expression.getText(sf))+'}';s+=sp.literal.text}return s}
    if(ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.PlusToken){const a=ev(n.left),b=ev(n.right);if(typeof a==='string'&&typeof b==='string')return a+b}
    if(ts.isPropertyAccessExpression(n)){const o=ev(n.expression);if(o&&typeof o==='object'&&n.name.text in o)return o[n.name.text]}
    return {$expr:clean(n.getText(sf)).slice(0,160)};
  }
  return ev;
}

function harvestFile(p){
  const src=fs.readFileSync(p,'utf8');
  const sf=ts.createSourceFile(p,src,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const env=new Map(); const ev=makeEvaluator(sf,env);
  const consts={}; const imports={};
  for(const st of sf.statements){
    if(ts.isImportDeclaration(st)&&st.importClause){const m=st.moduleSpecifier.text;const nb=st.importClause.namedBindings;if(st.importClause.name)imports[st.importClause.name.text]=m;if(nb&&ts.isNamedImports(nb))for(const e of nb.elements)imports[e.name.text]=m}
    if(ts.isVariableStatement(st))for(const d of st.declarationList.declarations){
      if(!d.initializer||!ts.isIdentifier(d.name))continue;
      const nm=d.name.text; const init=d.initializer;
      if(ts.isArrowFunction(init)||ts.isFunctionExpression(init)||ts.isCallExpression(init)&&!/^(\w+)$/.test('')) { if(!ts.isCallExpression(init)) continue; }
      const v=ev(init); env.set(nm,v); consts[nm]=v;
    }
  }
  // JSX
  const text=[],props=[],links=[],els=[],inlineArrays=[],mapRefs=[];
  function deepText(n){let o=[];(function w(x){if(ts.isJsxText(x)){const t=clean(x.text);if(t)o.push(t)}else if(ts.isJsxExpression(x)&&x.expression&&(ts.isStringLiteral(x.expression)||ts.isNoSubstitutionTemplateLiteral(x.expression))){o.push(clean(x.expression.text))}else ts.forEachChild(x,w)})(n);return o.join(' ')}
  (function walk(n,ctx){
    if(ts.isJsxElement(n)||ts.isJsxSelfClosingElement(n)){
      const open=ts.isJsxElement(n)?n.openingElement:n; const tn=open.tagName.getText(sf);
      const o={};
      for(const a of open.attributes.properties){
        if(!ts.isJsxAttribute(a))continue; const k=a.name.getText(sf);
        let v; if(!a.initializer)v=true; else if(ts.isStringLiteral(a.initializer))v=a.initializer.text; else if(ts.isJsxExpression(a.initializer)&&a.initializer.expression)v=ev(a.initializer.expression);
        o[k]=v;
        if(k==='href'&&typeof v==='string')links.push(v);
      }
      if(/^[A-Z]/.test(tn)&&Object.keys(o).length) props.push({tag:tn,props:o});
      if(ts.isJsxElement(n)&&/^(a|Link|button)$/.test(tn)) els.push({pos:n.getStart(sf),tag:tn,href:typeof o.href==='string'?o.href:(o.href&&o.href.$expr)||null,text:deepText(n)});
      if(ts.isJsxElement(n)){
        for(const c of n.children){
          if(ts.isJsxText(c)){const t=clean(c.text);if(t)text.push({tag:tn,t,pos:c.getStart(sf)})}
          else if(ts.isJsxExpression(c)&&c.expression&&(ts.isStringLiteral(c.expression)||ts.isNoSubstitutionTemplateLiteral(c.expression))){const t=clean(c.expression.text);if(t)text.push({tag:tn,t,pos:c.getStart(sf)})}
        }
      }
    }
    if(ts.isJsxExpression(n)&&n.expression){
      let e=n.expression; // {[...].map(...)} or {COND && [..].map()}
      (function find(x){ if(ts.isCallExpression(x)&&ts.isPropertyAccessExpression(x.expression)&&x.expression.name.text==='map'&&ts.isArrayLiteralExpression(x.expression.expression)){inlineArrays.push({pos:n.getStart(sf),value:ev(x.expression.expression)});return}
        if(ts.isCallExpression(x)&&ts.isPropertyAccessExpression(x.expression)&&x.expression.name.text==='map'&&ts.isIdentifier(x.expression.expression)){mapRefs.push({pos:n.getStart(sf),ident:x.expression.expression.text});return}
        ts.forEachChild(x,find)})(e);
    }
    ts.forEachChild(n,c=>walk(c));
  })(sf);
  return {consts,props,text,links,els,inlineArrays,mapRefs,imports,src};
}

const out={};
for(const d of fs.readdirSync(ROOT).sort()){
  const dir=path.join(ROOT,d); if(!fs.statSync(dir).isDirectory()||d==='[slug]'||d==='__tests__')continue;
  const rec={files:{}}; 
  for(const f of fs.readdirSync(dir).filter(f=>/\.tsx?$/.test(f))) rec.files[f]=harvestFile(path.join(dir,f));
  out[d]=rec;
}
out.__lux={files:{'luxury-images.ts':harvestFile('/home/claude/durza-web/lib/luxury-images.ts')}};
fs.writeFileSync('/home/claude/work/harvest.json',JSON.stringify(out));
// stats
const words=s=>s.split(/\s+/).filter(Boolean).length;
const rows=[];
for(const [d,r] of Object.entries(out)){
  let w=0,unres=0;
  for(const f of Object.values(r.files)){
    for(const t of f.text) w+=words(t.t);
    (function cw(v){if(typeof v==='string'){ if(v.length>25) w+=words(v)} else if(Array.isArray(v))v.forEach(cw); else if(v&&typeof v==='object'){ if(v.$expr||v.$ref||v.$unresolved){unres++;return} Object.values(v).forEach(cw)}})(f.consts);
  }
  rows.push([d,w,unres]);
}
rows.sort((a,b)=>b[1]-a[1]);
console.log(rows.map(r=>r[0].padEnd(34)+String(r[1]).padStart(6)+'w  unresolved:'+r[2]).join('\n'));
