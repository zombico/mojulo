// No network is needed to explore the inventory. Source links open pinned files.
function explore(d) {
  const $=id=>document.getElementById(id)
  const r=d.registry
  const number=n=>n.toLocaleString('en-US')
  const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const source=p=>'<a target="_blank" rel="noopener" href="https://github.com/zombico/mojulo/blob/'+d.revision+'/'+
    p.split('/').map(encodeURIComponent).join('/')+'">'+escape(p)+'</a>'
  const tag=v=>'<span>'+escape(v)+'</span>'
  const details=(label,body)=>'<details><summary>'+label+'</summary><div class="body">'+body+'</div></details>'
  const row=(title,info,extra='')=>'<article><strong>'+escape(title)+'</strong><small>'+escape(info)+'</small>'+extra+'</article>'
  const metric=(n,name)=>'<div><b>'+number(n)+'</b>'+name+'</div>'
  $('rev').textContent=d.revision.slice(0,10)
  $('totals').innerHTML=metric(d.entries.length,'Tracked files')+metric(r.tools.length,'Flat tools')+
    metric(d.worldFiles.length,'Runtime files')+metric(d.browser.length,'Player modules')
  const intro=d.alone.error ? 'The core worker could list saves only after the runtime was added.' : 'The core worker listed saves on its own.'
  $('finding').textContent=intro+' The recovery kit stages the runtime with Studio. Use the installed handoff check to verify that both CLIs and the dashboard share one save.'
  const packages=[
    ['Core · '+d.versions.core,number(d.coreFiles.length)+' package entries. World dependency in dependencies · '+(d.versions.runtimeDependency??'undeclared')],
    ['Core worker · list',JSON.stringify(d.alone)],
    ['With world runtime · '+d.versions.runtime,JSON.stringify(d.together)],
    ['Studio UI manifest',d.versions.ui],
    ['Standard tools · packed',r.normal.packed.join(' · ')],
    ['Claude plugin profile · packed',r.plugin.packed.join(' · ')],
    ['CLI scripts',r.scripts.join(' · ')],
    ['Prime World operations',r.primeOps.join(' · ')],
    ['World templates',r.templateNames.join(' · ')],
    ...Object.entries(d.generated).map(([t,paths])=>['Unmatched package paths · '+t,paths.join(' · ')||'None']),
    ...Object.entries(r.actionFields).map(([op,fields])=>['World action · '+op,fields.join(' · ')||'No fields'])
  ]
  const status=Object.entries(Object.groupBy(r.facets,x=>x.status)).map(([s,items])=>items.length+' '+s).join(' · ')
  const tabs={
    Handoffs:[d.areas,'Proposed owners and next actions. Expand a row for the reasoning and source files. Linked tools may cover only part of a workflow.',
      a=>details(tag(a.phase)+escape(a.name)+'<small>'+escape(a.owner)+'</small>',
        '<p>'+escape(a.current)+'</p><p><b>Next</b> '+escape(a.next)+'</p>'+a.tools.map(tag).join('')+a.paths.map(source).join(''))],
    Packages:[packages,'Local builds with checkout dependencies. The worker used an empty save root. The UI version comes from its manifest. These checks do not cover the published packages.',
      ([name,info])=>row(name,info)],
    Tools:[r.tools,'Standard profile · '+r.normal.flat.length+' flat and '+r.normal.packed.length+' packed. Claude plugin profile · '+r.plugin.flat.length+' flat and '+r.plugin.packed.length+' packed. Listings measure discovery only.',
      t=>row(t.name,t.line,[t.home,t.verb,t.tier,t.plugin?'plugin listed':'plugin hidden'].map(tag).join(''))],
    Cosmos:[r.facets,status+'. These labels come from the design catalogue. Each row describes one setting value.',
      f=>row(f.facet+' / '+f.setting+' / '+f.value,f.note,tag(f.status)+escape(f.lowers||f.pkg))],
    Groups:[d.groups,'Files grouped by source directory. Package columns count matching tracked paths. Check counts use a filename heuristic.',
      g=>row(g.name,number(g.files)+' files · '+g.checks+' checks · '+g.core+' core · '+g.runtime+' runtime · '+g.browser+' browser')],
    Files:[d.entries,'Filter by target with @core, @runtime, @browser or @other. Combine with a path such as research/. Other files can include UI, scripts and build inputs.',
      f=>'<article>'+source(f.path)+(f.targets.length?f.targets.map(tag).join(''):tag('other'))+(f.check?tag('check'):'')+'</article>'],
    Imports:[d.edges.sort((a,b)=>b.code-a.code),'Literal relative and @/ imports between groups. Counts separate likely check files. Links give one example where available.',
      e=>row(e.from+' → '+e.to,e.code+' ordinary imports · '+e.checks+' check imports',e.example?.map(source).join(''))],
    Copies:[d.duplicates,'Identical Git blobs with at least one code or shader file. Verify the role of each copy before removal.',
      paths=>'<article>'+paths.map(source).join('')+'</article>'],
    Review:[[...d.unresolved,...d.skipped.map(p=>[p,'Parser skipped'])],'Unresolved specifiers and skipped files. Generated inputs, fixtures and optional modules need individual review.',
      ([p,n])=>'<article>'+source(p)+'<small>'+escape(n)+'</small></article>']
  }
  let tab,limit
  const buttons=[]
  function show() {
    const [items,note,format]=tabs[tab]
    const words=$('query').value.toLowerCase().trim().split(/\s+/).filter(Boolean)
    const hits=words.length?items.filter(item=>{
      const text=(tab==='Files'?item.path+' '+(item.targets.join(' ')||'other')+(item.check?' check':''):JSON.stringify(item)).toLowerCase()
      return words.every(w=>tab==='Files' && w.startsWith('@')
        ? (item.targets.length?item.targets:['other']).includes(w.slice(1))
        : text.includes(w))
    }):items
    $('note').textContent=note
    $('count').textContent=number(hits.length)+' of '+number(items.length)
    $('results').innerHTML=hits.slice(0,limit).map(format).join('')||'<article>No matches in this section. Try fewer words.</article>'
    $('more').hidden=limit>=hits.length
  }
  function reset() {limit=50;show()}
  for (const name of Object.keys(tabs)) {
    const btn=document.createElement('button')
    btn.textContent=name
    btn.onclick=()=>{
      tab=name
      for(const el of buttons) el.setAttribute('aria-pressed',String(el===btn))
      $('query').value=''
      $('query').placeholder='Search '+name.toLowerCase()
      reset()
    }
    buttons.push(btn)
    $('nav').append(btn)
  }
  $('query').oninput=reset
  $('more').onclick=()=>{limit+=50;show()}
  buttons[0].click()
}

export function render(data) {
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>The Whole of Mojulo · E01</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f6f5ef;color:#172c32;font:16px/1.5 system-ui,sans-serif}
header{background:#10282e;color:#fafaf3;padding:34px 0 30px}
main,section{width:min(1060px,91%);margin:auto}
.brand,#count,span,footer,a{font:13px/1.55 ui-monospace,monospace}
.brand{display:flex;align-items:center;gap:14px;letter-spacing:1.6px;color:#ffae74}
#rev{margin-left:auto;color:#bdd3d1;letter-spacing:0}
h1{font:normal clamp(39px,6.3vw,78px)/1.04 Georgia,serif;letter-spacing:-.04em;margin:30px 0}
#totals{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid #3b565c;padding-top:20px;gap:12px;color:#bdd3d1;font-size:14px}
#totals b{display:block;font-weight:500;font-size:28px;color:white;font-variant-numeric:tabular-nums}
aside{margin:28px 0 22px;padding:2px 19px;border-left:4px solid #e57735;max-width:875px}
aside b,.body b{color:#93451b;margin-right:8px}
nav{display:flex;flex-wrap:wrap;gap:5px}
button,input{font:inherit;color:inherit;background:transparent;border:none}
button{font-size:14px;font-weight:600;padding:10px 14px;cursor:pointer;border-radius:5px}
button[aria-pressed=true],#more{background:#163a40;color:white}
button:hover,summary:hover{background:#e4eae4}
.search{display:flex;align-items:center;gap:15px;margin:16px 0 8px}
input{min-width:0;flex:1;background:#fff;border:1px solid #aebdb9;border-radius:5px;padding:11px 14px}
#note,small,footer{color:#4a6265;font-size:14px}
#note{margin:12px 0 20px}
article,details{border-top:1px solid #cbd4ce;overflow-wrap:anywhere}
article,summary,.body{padding:15px 12px}
summary{cursor:pointer;font-weight:600}
summary small{float:right;max-width:42%;text-align:right}
small{display:block;font-weight:400}
span{display:inline-block;background:#e0ece8;color:#185350;margin:4px 10px 3px 0;border-radius:4px;padding:2px 7px}
.body{background:white;padding:8px 22px 20px}
.body p{max-width:760px}
a{display:block;color:#166065;padding:3px 0;text-underline-offset:3px}
#more{margin:20px 0}
footer{padding:24px 0 54px;border-top:1px solid #cbd4ce}
@media(max-width:780px){#totals{grid-template-columns:1fr 1fr}summary small{float:none;text-align:left;max-width:none}button{padding:8px}.brand{font-size:11px;gap:8px;letter-spacing:.5px}#rev{font-size:11px}}
</style>
<header><section><div class="brand"><svg viewBox="0 0 32 36" width="30" height="35" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 10 16 2 30 10 16 18Z M2 17 16 25 30 17 M2 24 16 32 30 24"/></svg>1228e / SYSTEM CONSOLIDATION / 01 <div id="rev"></div></div>
<h1>The Whole of Mojulo</h1><div id="totals"></div></section></header>
<main><aside><b>E02</b><div id="finding"></div></aside>
<nav id="nav" aria-label="Census sections"></nav>
<div class="search"><input id="query" type="search" aria-label="Search this section"><div id="count" role="status"></div></div>
<p id="note"></p><div id="results"></div><button id="more" hidden>Show 50 more</button>
<footer>Mojulo · Source census · Local snapshot · GitHub source links require a connection</footer></main>
<script>(`+explore.toString()+`)(`+JSON.stringify(data).replaceAll('<','\\u003c')+`)</script></html>`
}
