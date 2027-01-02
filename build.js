const fs=require('fs');const {marked}=require('marked');
const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const json=f=>JSON.parse(fs.readFileSync(f,'utf8'));
let html=fs.readFileSync('src/template.html','utf8');
const pages={};for(const f of fs.readdirSync('content/pages'))pages[f.replace('.json','')]=json('content/pages/'+f);
html=html.replace(/\{\{([\w-]+)\.(\w+)\}\}/g,(m,g,k)=>esc(pages[g]?.[k]));
const embed=h=>h.replace(/<p>\s*<a href="([^"]+)"[^>]*>([^<]*)<\/a>\s*<\/p>/g,(all,u,label)=>media(u)||all);
const media=u=>{let m;
 const frame=(src,cls)=>`<iframe class="${cls}" src="${src}" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Embedded media"></iframe>`;
 if(m=u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/))return frame('https://www.youtube-nocookie.com/embed/'+m[1],'vid');
 if(m=u.match(/vimeo\.com\/(\d+)/))return frame('https://player.vimeo.com/video/'+m[1],'vid');
 if(m=u.match(/open\.spotify\.com\/(episode|show|track|album|playlist)\/(\w+)/))return frame(`https://open.spotify.com/embed/${m[1]}/${m[2]}`,'spot');
 if(/\.(mp3|m4a|aac|wav|ogg)$/i.test(u))return `<audio controls preload="metadata" src="${u}"></audio>`;
 if(/\.(mp4|webm)$/i.test(u))return `<video controls preload="metadata" src="${u}"></video>`;
 return ''};
const notes=fs.readdirSync('content/articles').filter(f=>f.endsWith('.md')).map(f=>{
 const [,head,body]=fs.readFileSync('content/articles/'+f,'utf8').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
 const d={slug:'note-'+f.replace('.md','').replace(/^note-/,'').replace(/[^\w-]/g,''),body:body.trim()};
 for(const line of head.split('\n')){const m=line.match(/^(\w+):\s*(.*)$/);if(m){let v=m[2].trim();if(v[0]=='"')v=JSON.parse(v);else if(v[0]=="'")v=v.slice(1,-1).replace(/''/g,"'");d[m[1]]=v}}
 if(!d.body&&(d.audio||d.video))d.body=' ';return d}).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
const card=n=>{
 const cover=n.cover||(n.body.match(/!\[[^\]]*\]\(<?([^)>\s]+)/)||[])[1];
 let text=n.excerpt||n.body.replace(/!\[[^\]]*\]\([^)]*\)/g,'').split(/\n\s*\n/).map(p=>p.trim()).find(p=>p&&!/^(#|!|<|>|-|https?:|\[[^\]]*\]\([^)]*\)$)/.test(p))||'';
 text=text.replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/[*_`]/g,'').trim();
 if(text.length>130)text=text.slice(0,130).replace(/\s+\S*$/,'')+'…';
 const pic=cover?`<img class="cover" src="${esc(cover)}" alt="">`:'';
 return `<article>${pic&&n.body?`<a href="#${n.slug}">${pic}</a>`:pic}<span class="hand">${esc(n.category)}</span><h3>${n.body?`<a href="#${n.slug}">${esc(n.title)}</a>`:esc(n.title)}</h3>${text?`<p class="ex">${esc(text)}</p>`:''}</article>`};
const picked=notes.filter(n=>String(n.featured)==='true');
const cards=(picked.length?picked:notes).map(card).join('\n');
const full=notes.filter(n=>n.body);
html=html.replace('{{ARTICLES}}',()=>cards).replace('</head>',()=>'<style>.jr .cover{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:14px;margin-bottom:16px}.jr .ex{font-size:17px;line-height:1.6;margin:10px 0 0}.post audio{width:100%;margin:8px 0 24px}.post video,.post iframe{width:100%;border:0;border-radius:16px;margin:12px 0}.post iframe.vid{aspect-ratio:16/9}.post iframe.spot{height:232px}.post{max-width:760px;margin:auto}.post>.hand{font-size:28px;color:var(--blue)}.post h1{font-size:clamp(38px,6vw,68px);margin:4px 0 28px}.post p{font-size:19px;line-height:1.75;text-align:justify;hyphens:auto}.post li{text-align:justify}.post img{display:block;width:100%;max-width:100%;height:auto;border-radius:16px;margin:12px 0}.post h2{font:400 30px Shrikhand,serif;margin:38px 0 12px}.post .sale{margin-top:48px}.post .sale h2{color:#fff;margin-top:0}</style></head>');
const posts=full.map(n=>`<article class="pg" id="p-${n.slug}" hidden><a class="back" href="#journal">← All notes</a><div class="post"><span class="hand">${esc(n.category)}</span><h1 class="d">${esc(n.title)}</h1>${n.audio?`<p class="hand">Listen to this note</p><audio controls preload="metadata" src="${esc(encodeURI(n.audio))}"></audio>`:''}${n.video?media(esc(n.video)):''}${embed(marked.parse(n.body))}<div class="sale"><h2 class="sub">Want your brand to feel like one thing?</h2><div class="cta"><a class="btn" href="https://calendly.com/officialzarafasan" target="_blank" rel="noopener">Book a call ↗</a></div></div></div></article>`).join('\n');
const at=html.indexOf('<article class="pg');html=html.slice(0,at)+posts+html.slice(at);
html=html.replace('"strategy-room"];',()=>'"strategy-room"'+full.map(n=>',"'+n.slug+'"').join('')+'];');
const title=(html.match(/<section id="journal"[\s\S]*?<h2[^>]*>([\s\S]*?)<\/h2>/)||[])[1]||'Notes from the room.';
const coverOf=n=>n.cover||(n.body.match(/!\[[^\]]*\]\(<?([^)>\s]+)/)||[])[1];
const link=(n,x)=>n.body?`<a href="#${n.slug}">${x}</a>`:x;
const item=(n,cls)=>{const c=card(n),ex=(c.match(/<p class="ex">[\s\S]*?<\/p>/)||[''])[0],pic=coverOf(n);
 return `<div class="${cls}${pic?'':' nopic'}">${pic?link(n,`<img src="${esc(pic)}" alt="">`):''}<div><span class="hand">${esc(n.category)}</span><h2>${link(n,esc(n.title))}</h2>${ex}${n.body?`<a class="read" href="#${n.slug}">Read the note →</a>`:''}</div></div>`};
const lead=notes.find(n=>n.body)||notes[0];
const rest=notes.filter(n=>n!==lead);
const journal=`<article class="pg" id="p-notes" hidden><a class="back" href="#top">← Home</a><h1 class="d">${title}</h1>${lead?item(lead,'lead'):''}<div class="more">${rest.map(n=>item(n,'row')).join('')}</div></article>\n`;
html=html.replace('</head>',()=>`<style>#p-notes .lead{display:grid;grid-template-columns:1.3fr 1fr;gap:40px;align-items:center;background:var(--red);color:#fff;border-radius:24px;padding:28px;margin:10px 0 56px}
#p-notes .lead.nopic{grid-template-columns:1fr}#p-notes .lead h2{font:400 clamp(30px,3.6vw,50px)/1.15 Shrikhand,serif;margin:6px 0 14px;color:#fff}#p-notes .lead :is(a,p,.hand){color:#fff}
#p-notes .lead img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:14px}
#p-notes .more{max-width:920px}#p-notes .row{display:grid;grid-template-columns:240px 1fr;gap:28px;align-items:center;margin-bottom:40px}#p-notes .row.nopic{grid-template-columns:1fr}
#p-notes .row img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:14px}#p-notes .row h2{font:400 28px/1.25 Shrikhand,serif;margin:4px 0 8px}
#p-notes h2 a{text-decoration:none}#p-notes .hand{font-size:24px}#p-notes .ex{font-size:18px;line-height:1.6;margin:0 0 12px}#p-notes .read{font-weight:700}
@media(max-width:760px){#p-notes .lead,#p-notes .row{grid-template-columns:1fr;gap:14px}}</style></head>`);
const first=html.indexOf('<article class="pg');html=html.slice(0,first)+journal+html.slice(first);
html=html.replace(/href="#journal"/g,'href="#notes"').replace('"strategy-room"',()=>'"strategy-room","notes"');
const pay=json('content/payments.json');
pay.items=pay.items||[];
for(const [name,price,key] of [['Newsletter audit','$75','audit'],['Newsletter branding sprint','$250','sprint']])if(!pay.items.some(i=>i.name.toLowerCase().includes(key)))pay.items.push({name,price});
// one click to checkout: a service's own link first, then the general one
const valid=u=>/^https:\/\/(www\.)?(selar\.(co|com)|paystack\.(com|shop))\//i.test((u||'').trim())?u.trim():'';
const payFor=name=>{const i=pay.items.find(x=>x.name.toLowerCase().includes(name.toLowerCase()));return valid(i&&i.link)||valid(pay.link)};
const payBtn=u=>`<a class="btn o" href="${esc(u)}" target="_blank" rel="noopener">Make a payment</a>`;
const callBtn='<a class="btn o" href="https://calendly.com/officialzarafasan" target="_blank" rel="noopener">Book a call ↗</a>';
html=html.replace('</head>',()=>`<style>.pays{max-width:920px;margin-top:30px}.payrow{display:grid;gap:20px;align-items:center;padding:14px 0;font-size:19px}</style></head>`);
const shop=json('content/shop.json');
const isFree=i=>/^(free|[^0-9]*0+(\.0+)?)?$/i.test(String(i.price||'').trim());
const product=i=>{const u=(i.link||'').trim();if(!/^(https:\/\/|#[\w-]+$)/i.test(u))return '';
 const out=u[0]==='#'?'':' target="_blank" rel="noopener"';
 return `<div class="prod">${i.cover?`<a href="${esc(u)}"${out}><img src="${esc(i.cover)}" alt="${esc(i.title)}"></a>`:''}<span class="hand">${esc(i.type)}</span><h2>${esc(i.title)}</h2><p>${esc(i.description)}</p><p class="cost">${isFree(i)?'Free':esc(i.price)}</p><a class="btn" href="${esc(u)}"${out}>${isFree(i)?'Get it free':'Buy now ↗'}</a></div>`};
const shopPage=`<article class="pg" id="p-shop" hidden><a class="back" href="#top">← Home</a><h1 class="d">${esc(shop.heading)}</h1><p style="font-size:20px;max-width:60ch">${esc(shop.intro)}</p><div class="prods">${[...(shop.items||[])].sort((a,b)=>isFree(a)-isFree(b)).map(product).join('')}</div><h2 class="sub">Services</h2><div class="pays">${(pay.items||[]).map(i=>`<div class="payrow svcrow"><b>${esc(i.name)}</b><span>${esc(i.price)}</span>${valid(i.link)||valid(pay.link)?payBtn(valid(i.link)||valid(pay.link)):callBtn}</div>`).join('')}</div></article>\n`;
const s0=html.indexOf('<article class="pg');html=html.slice(0,s0)+shopPage+html.slice(s0);
html=html.replace('"strategy-room"',()=>'"strategy-room","shop"');
html=html.replace(/<header[\s\S]*?<\/header>/,h=>h.replace(/<a\b[^>]*href="#notes"/,m=>'<a href="#shop">Shop</a>'+m));
html=html.replace('</head>',()=>`<style>.payrow.svcrow{grid-template-columns:1fr 160px auto}@media(max-width:760px){.payrow.svcrow{grid-template-columns:1fr auto}.svcrow .btn{grid-column:1/-1;justify-self:start}}.prods{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:48px 36px;margin-top:34px}.prod{display:flex;flex-direction:column;align-items:flex-start;max-width:360px}.prod img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:16px;box-shadow:8px 8px 0 var(--pink);margin-bottom:20px}.prod .hand{font-size:24px;color:var(--blue)}.prod h2{font:400 27px/1.2 Shrikhand,serif;margin:4px 0 8px}.prod p{margin:0 0 10px;font-size:17px;line-height:1.55}.prod .cost{font:400 24px Shrikhand,serif}.prod .btn{margin-top:auto}</style></head>`);
// sales pages: payment buttons go straight to checkout, and stay as they were if there is no link
const names={'business-clarity':'Business clarity','brand-identity':'Brand identity','core-offering':'full brand kit','brand-strategy':'Brand strategy','website-design':'Website design','product-development':'Product development','ad-management':'Ad management','substack-email-design':'Newsletter audit'};
html=html.replace(/<article class="pg svc" id="p-([\w-]+)"[\s\S]*?<\/article>/g,(page,id)=>{
 const fixed=names[id]&&id!=='substack-email-design', url=fixed?payFor(names[id]):valid(pay.link);
 if(url) page=page.replace(/<div class="sale">[\s\S]*$/,s=>s.replace(/<a\b[^>]*href="#contact"[^>]*>[\s\S]*?<\/a>/,()=>payBtn(url)));
 if(url&&names[id]) page=page.replace(/(<div class="cta"[^>]*>[\s\S]*?)(<\/div>)/,(m,a,z)=>a+' '+payBtn(url)+z);
 return page});
html=html.replace(/<article class="pg svc" id="p-substack-email-design"[\s\S]*?<\/article>/,page=>{let n=0;const tiers=['Newsletter audit','branding sprint','newsletter build'];
 return page.replace(/(<div class="sc[^"]*"><h3>[^<]*<\/h3><span class="pr">[\s\S]*?)(<\/div>)/g,(m,a,z)=>{const u=tiers[n]?payFor(tiers[n]):'';n++;return a+(u?'<p>'+payBtn(u)+'</p>':'')+z})});
// colours and home section order
const d=json('content/design.json');
const blocks={};for(const id of d.order){const m=html.match(new RegExp(`<section\\b[^>]*\\bid="${id}"[\\s\\S]*?</section>`));if(m)blocks[id]=m[0]}
const found=Object.values(blocks).sort((a,b)=>html.indexOf(a)-html.indexOf(b));
const wanted=d.order.filter(id=>blocks[id]).map(id=>blocks[id]);
found.forEach((b,i)=>html=html.replace(b,()=>`%%S${i}%%`));
wanted.forEach((b,i)=>html=html.replace(`%%S${i}%%`,()=>b));
const orig={"pink": "#c4a8e0", "red": "#643a65", "plum": "#1a0a2e", "blush": "#2a1445", "blue": "#2435e8"};
const tmp={};for(const k in orig)if(/^#[0-9a-f]{6}$/i.test(d[k])&&d[k].toLowerCase()!==orig[k].toLowerCase()){html=html.replace(new RegExp(orig[k],'gi'),'%%C'+k+'%%');tmp[k]=d[k]}
for(const k in tmp)html=html.split('%%C'+k+'%%').join(tmp[k]);
// motion: scroll reveals, hover lift and a marker sweep; off for people who ask for reduced motion
const motionCss=`<style>@media (prefers-reduced-motion:no-preference){
html{scroll-behavior:smooth}
.rv{opacity:0;translate:0 28px}
.rv.in{opacity:1;translate:0 0;transition:opacity .6s ease var(--d,0s),translate .6s cubic-bezier(.2,.7,.2,1) var(--d,0s),scale .25s ease,rotate .25s ease}
.btn{transition:translate .2s ease,scale .2s ease}
.btn:hover{translate:0 -3px}.btn:active{scale:.97}
.sc,.wk .c,.jr article,.prod,.tile,#p-notes .lead{transition:scale .25s ease}
.sc:hover,.wk .c:hover,.jr article:hover,.tile:hover{scale:1.015}
.wk .c img,.prod img,#p-notes img{transition:scale .5s ease}
.wk .c:hover img,#p-notes .row:hover img,#p-notes .lead:hover img{scale:1.05}
.wk .c .im{overflow:hidden}
.hero h1{animation:rise .8s cubic-bezier(.2,.7,.2,1) backwards}
.hero p{animation:rise .8s .15s cubic-bezier(.2,.7,.2,1) backwards}
.hero mark{display:inline-block;animation:sweep .7s .6s ease backwards}
article.pg:not([hidden]){animation:rise .45s ease both}
.hero .art{z-index:2;animation:float 6s ease-in-out infinite alternate}
.hero .art:nth-of-type(2n){animation-duration:7.5s;animation-delay:-3s}
.hero .art:nth-of-type(3n){animation-duration:9s;animation-delay:-5s}
.hero .cta{position:relative;z-index:3}
@keyframes float{from{translate:0 -12px;rotate:-6deg}to{translate:0 14px;rotate:8deg}}
@keyframes rise{from{opacity:0;translate:0 18px}to{opacity:1;translate:0 0}}
@keyframes sweep{from{clip-path:inset(-30% 100% -30% 0)}to{clip-path:inset(-30% -5% -30% 0)}}
}</style>`;
// boxes rise on hover (mouse and trackpad only)
const riseCss=`<style>@media (hover:hover) and (prefers-reduced-motion:no-preference){
:is(.sc,.wk .c,.jr article,.prod,.tile,.rel>div,.sale,.anat>div,.exp .rows>div,.rows>div,.rl3 li,.payrow,#p-notes .row,#p-notes .lead,#sounds-like-you .sale,.wl li){transition:translate .3s cubic-bezier(.2,.7,.2,1),box-shadow .3s ease,scale .25s ease,opacity .6s ease}
:is(.sc,.wk .c,.jr article,.tile,#p-notes .lead,#how .w>div>div):hover,.rv.in:is(.sc,.wk .c,.jr article,.tile,#p-notes .lead):hover{translate:0 -10px;box-shadow:0 18px 32px rgba(26,10,46,.18)}
.prod img{transition:translate .3s ease,box-shadow .3s ease,scale .3s ease}.prod:has(img:hover) img{translate:0 -10px;box-shadow:12px 18px 0 var(--pink)}
:is(.rel>div,.anat>div,.rows>div,.rl3 li,.payrow,#p-notes .row,.wl li):hover,.rv.in:is(.rel>div,.anat>div,.rows>div,.payrow,#p-notes .row):hover{translate:0 -5px}
.hero2>img{transition:scale .5s ease}.hero2>img:hover{scale:1.025}
.go,a.tile .lab{display:inline-block;transition:translate .25s ease}.rows>div:hover .go{translate:8px 0}.tile:hover .lab{translate:0 -6px}
header a{transition:translate .2s ease}header a:hover{translate:0 -2px}
}</style>`;
html=html.replace('</body>',()=>riseCss+'\n</body>');
const motionJs=`<script>(function(){
if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var els=document.querySelectorAll('section h2,.pg h2,.sc,.wk .c,.jr article,.prod,.payrow,.rel>div,#p-notes .lead,#p-notes .row,.sale,.hero2>img,.tile,.rows>div,.anat>div,.wl li');
var io=new IntersectionObserver(function(list){var n=0;list.forEach(function(e){if(!e.isIntersecting)return;e.target.style.setProperty('--d',(n++%4)*0.09+'s');e.target.classList.add('in');io.unobserve(e.target)})},{threshold:0.08});
els.forEach(function(el){el.classList.add('rv');io.observe(el)});
})();</script>`;
html=html.replace('</head>',()=>motionCss+'\n</head>').replace(/<\/body>/,()=>motionJs+'\n</body>');
fs.rmSync('dist',{recursive:true,force:true});fs.mkdirSync('dist');
fs.writeFileSync('dist/index.html',html);
fs.cpSync('images','dist/images',{recursive:true});fs.cpSync('admin','dist/admin',{recursive:true});
fs.copyFileSync('node_modules/@sveltia/cms/dist/sveltia-cms.js','dist/admin/sveltia-cms.js');

for(const f of fs.readdirSync('.'))if(/\.pdf$/i.test(f))fs.copyFileSync(f,'dist/'+f);
