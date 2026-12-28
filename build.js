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
const cards=notes.map(n=>`<article><span class="hand">${esc(n.category)}</span><h3>${n.body?`<a href="#${n.slug}">${esc(n.title)}</a>`:esc(n.title)}</h3></article>`).join('\n');
const full=notes.filter(n=>n.body);
html=html.replace('{{ARTICLES}}',()=>cards);
const posts=full.map(n=>`<article class="pg" id="p-${n.slug}" hidden><a class="back" href="#journal">← All notes</a><h1 class="d">${esc(n.title)}</h1>${marked.parse(n.body)}</article>`).join('\n');
const at=html.indexOf('<article class="pg');html=html.slice(0,at)+posts+html.slice(at);
html=html.replace('"strategy-room"];',()=>'"strategy-room"'+full.map(n=>',"'+n.slug+'"').join('')+'];');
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
