import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync,lstatSync,rmSync,mkdtempSync,renameSync,existsSync} from 'node:fs'
import {dirname} from 'node:path'
import {strict as assert} from 'node:assert'
const config=JSON.parse(readFileSync('wrangler.jsonc','utf8'))
assert(['zweierlei-shop','zweierlei-studio'].includes(config.name))
assert(!('routes' in config || 'route' in config || 'env' in config || 'main' in config))
assert(config.workers_dev===false && config.preview_urls===false && !config.assets.run_worker_first)
const shop=config.name==='zweierlei-shop'
assert.deepEqual(config.assets,{
 directory:'./.cf-public',
 html_handling:shop?'auto-trailing-slash':'none',
 not_found_handling:'404-page'
},'Asset-Konfiguration')
const host=shop?'shop.zweierlei.studio':'zweierlei.studio'
const roots=['index.html','robots.txt','sitemap.xml','llms.txt','8f3c2a91e4b74d60a15c9e82f7b41d03.txt']
if(!shop)roots.push('impressum.html','widerruf.html','datenschutz.html','_redirects')
const dirs=shop?['assets','stueck','feeds','creolen','ohrstecker','haenger','bunte-ohrringe','leichte-ohrringe','polymer-clay-ohrringe']:['assets','galerie','kollektion']
const files=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean)
for(const f of roots)assert(files.includes(f),'Pflichtdatei fehlt: '+f)
assert(!files.includes('404.html'),'404.html bereits vorhanden')
const target='.cf-public'
assert(!files.some(f=>f===target||f.startsWith(target+'/')))
const tmp=mkdtempSync('.cf-stage-')
const out=tmp+'/ready/'
try{
 build()
 if(existsSync(target))renameSync(target,tmp+'/previous')
 try{renameSync(tmp+'/ready',target)}
 catch(error){
  if(existsSync(tmp+'/previous'))renameSync(tmp+'/previous',target)
  throw error
 }
}finally{
 if(existsSync(target)||!existsSync(tmp+'/previous'))rmSync(tmp,{recursive:true,force:true})
}
function build(){
let count=0,max=0
for(const f of files){
 if(/^(CNAME|README\.md|\.nojekyll|\.gitignore|wrangler\.jsonc|cf-build\.mjs)$/.test(f)||/^(test|\.github)\//.test(f))continue
 assert(roots.includes(f) || (dirs.includes(f.split('/')[0]) && !/(^|\/)\./.test(f) && /\.(css|js|html|xml|json|jpg|jpeg|webp|svg|ico|png|woff2|otf|txt)$/i.test(f)),'Datei prüfen: '+f)
 assert(lstatSync(f).isFile())
 const data=readFileSync(f)
 assert(data.length>0,'Leere Datei: '+f)
 if(f.endsWith('.html'))assert(/<title[ >]/i.test(data.toString()),'HTML ohne Titel: '+f)
 max=Math.max(max,data.length)
 assert(max<=25*1024*1024 && ++count<20000)
 mkdirSync(dirname(out+f),{recursive:true})
 writeFileSync(out+f,data)
}
writeFileSync(out+'404.html','<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>404 · ZWEIERLEI</title><body style="font:1.2rem system-ui;margin:12vw"><p>ZWEIERLEI</p><h1>Seite nicht gefunden</h1><a style="color:inherit" href="/">Zur Startseite</a></body></html>')
if(!shop){
 const rules=readFileSync(out+'_redirects','utf8').trim().split('\n').map(l=>l.trim().replace(/\s+/g,' '))
 const expected=files.filter(f=>/(^|\/)index\.html$/.test(f)).map(f=>'/'+f.slice(0,-10)+' /'+f+' 200')
 for(const slug of ['galerie','kollektion'])expected.push('/'+slug+' /'+slug+'/ 301')
 for(const slug of ['impressum','widerruf','datenschutz'])expected.push('/'+slug+' /'+slug+'.html 200')
 assert.deepEqual(rules.sort(),expected.sort(),'Studio-Regeln')
}
const xml=readFileSync(out+'sitemap.xml','utf8')
const urls=[...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])
const set=new Set(urls)
assert(xml.trim().endsWith('</urlset>')&&set.size===urls.length&&set.has('https://'+host+'/'),'Sitemap ungültig')
for(const url of urls){
 const u=new URL(url)
 assert.equal(url,'https://'+host+u.pathname)
 assert(!/%|\\/.test(u.pathname))
 assert(lstatSync(out+u.pathname.slice(1)+(u.pathname.endsWith('/')?'index.html':'')).isFile())
}
if(shop){
 assert(/<title>ZWEIERLEI Shop/i.test(readFileSync(out+'index.html','utf8')))
 const pieces=urls.filter(url=>url.startsWith('https://'+host+'/stueck/'))
 // Safety floor for an accidental partial export, not a catalog target.
 assert(pieces.length>=400,'Stückzahl in Sitemap prüfen')
 const feed=readFileSync(out+'feeds/google-merchant.xml','utf8')
 const items=[...feed.matchAll(/<item>([\s\S]*?)<\/item>/g)]
 assert(items.length>=1&&feed.trim().endsWith('</rss>')&&feed.includes('<channel>'),'Feed leer oder unvollständig')
 const links=new Set()
 for(const [,item] of items){
  const link=item.match(/<g:link>([^<]+)<\/g:link>/)?.[1]
  assert(set.has(link)&&link.includes('/stueck/')&&!links.has(link)&&/<g:availability>[^<]+<\/g:availability>/.test(item),'Feed-Artikel prüfen')
  links.add(link)
 }
}else{
 for(const slug of ['galerie/','impressum.html','widerruf.html','datenschutz.html'])assert(set.has('https://'+host+'/'+slug),'Studio-Sitemap')
}
console.log(host,count+1,'Dateien, maximal',max,'Bytes,',urls.length,'Sitemap-URLs')
}
