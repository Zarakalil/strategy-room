const fs=require('fs');const {marked}=require('marked');
const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const json=f=>JSON.parse(fs.readFileSync(f,'utf8'));
let html=fs.readFileSync('src/template.html','utf8');
const pages={};for(const f of fs.readdirSync('content/pages'))pages[f.replace('.json','')]=json('content/pages/'+f);
html=html.replace(/\{\{([\w-]+)\.(\w+)\}\}/g,(m,g,k)=>esc(pages[g]?.[k]));
const notes=fs.readdirSync('content/articles').filter(f=>f.endsWith('.md')).map(f=>{
 const [,head,body]=fs.readFileSync('content/articles/'+f,'utf8').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
 const d={slug:'note-'+f.replace('.md','').replace(/^note-/,'').replace(/[^\w-]/g,''),body:body.trim()};
 for(const line of head.split('\n')){const m=line.match(/^(\w+):\s*(.*)$/);if(m){let v=m[2].trim();if(v[0]=='"')v=JSON.parse(v);else if(v[0]=="'")v=v.slice(1,-1).replace(/''/g,"'");d[m[1]]=v}}
 return d}).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
const card=n=>{
 const cover=n.cover||(n.body.match(/!\[[^\]]*\]\(<?([^)>\s]+)/)||[])[1];
 let text=n.excerpt||n.body.replace(/!\[[^\]]*\]\([^)]*\)/g,'').split(/\n\s*\n/).map(p=>p.trim()).find(p=>p&&!/^(#|!|<|>|-)/.test(p))||'';
 text=text.replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/[*_`]/g,'').trim();
 if(text.length>130)text=text.slice(0,130).replace(/\s+\S*$/,'')+'…';
 const pic=cover?`<img class="cover" src="${esc(cover)}" alt="">`:'';
 return `<article>${pic&&n.body?`<a href="#${n.slug}">${pic}</a>`:pic}<span class="hand">${esc(n.category)}</span><h3>${n.body?`<a href="#${n.slug}">${esc(n.title)}</a>`:esc(n.title)}</h3>${text?`<p class="ex">${esc(text)}</p>`:''}</article>`};
const cards=notes.map(card).join('\n');
const full=notes.filter(n=>n.body);
html=html.replace('{{ARTICLES}}',()=>cards).replace('</head>',()=>'<style>.jr .cover{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:14px;margin-bottom:16px}.jr .ex{font-size:17px;line-height:1.6;margin:10px 0 0}.post{max-width:760px;margin:auto}.post>.hand{font-size:28px;color:var(--blue)}.post h1{font-size:clamp(38px,6vw,68px);margin:4px 0 28px}.post p{font-size:19px;line-height:1.75;text-align:justify;hyphens:auto}.post li{text-align:justify}.post img{display:block;width:100%;max-width:100%;height:auto;border-radius:16px;margin:12px 0}.post h2{font:400 30px Shrikhand,serif;margin:38px 0 12px}.post .sale{margin-top:48px}.post .sale h2{color:#fff;margin-top:0}</style></head>');
const posts=full.map(n=>`<article class="pg" id="p-${n.slug}" hidden><a class="back" href="#journal">← All notes</a><div class="post"><span class="hand">${esc(n.category)}</span><h1 class="d">${esc(n.title)}</h1>${marked.parse(n.body)}<div class="sale"><h2 class="sub">Want your brand to feel like one thing?</h2><div class="cta"><a class="btn" href="https://calendly.com/officialzarafasan" target="_blank" rel="noopener">Book a call ↗</a></div></div></div></article>`).join('\n');
const at=html.indexOf('<article class="pg');html=html.slice(0,at)+posts+html.slice(at);
html=html.replace('"strategy-room"];',()=>'"strategy-room"'+full.map(n=>',"'+n.slug+'"').join('')+'];');
const title=(html.match(/<section id="journal"[\s\S]*?<h2[^>]*>([\s\S]*?)<\/h2>/)||[])[1]||'Notes from the room.';
const journal=`<article class="pg" id="p-notes" hidden><a class="back" href="#top">← Home</a><h1 class="d">${title}</h1><div class="jr">${cards}</div></article>\n`;
const first=html.indexOf('<article class="pg');html=html.slice(0,first)+journal+html.slice(first);
html=html.replace(/href="#journal"/g,'href="#notes"').replace('"strategy-room"',()=>'"strategy-room","notes"');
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
fs.rmSync('dist',{recursive:true,force:true});fs.mkdirSync('dist');
fs.writeFileSync('dist/index.html',html);
fs.cpSync('images','dist/images',{recursive:true});fs.cpSync('admin','dist/admin',{recursive:true});
fs.copyFileSync('node_modules/@sveltia/cms/dist/sveltia-cms.js','dist/admin/sveltia-cms.js');
