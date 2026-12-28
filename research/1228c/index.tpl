<!doctype html><html lang="en"><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>Iris Vesper · Modern Anime 01</title>
<style>
*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:radial-gradient(ellipse at 45% 32%,#fff8ee,#e8d8d5 48%,#b39ba9);font:14px system-ui;color:#342239}
canvas{display:block;touch-action:none;cursor:grab}canvas:active{cursor:grabbing}#stage{position:absolute;inset:0}
header,nav,footer,#help,#load{position:fixed;z-index:2}
header{top:18px;left:3vw;color:#37233f;pointer-events:none;text-shadow:0 0 16px #fff8ed}
header div,small{font:600 10px system-ui;letter-spacing:2.3px;text-transform:uppercase}
h1{font:italic 34px/1 Georgia,serif;margin:7px 0}
nav,footer,#help{padding:5px;border-radius:22px;color:#fff8f5;background:#261831df;backdrop-filter:blur(12px);box-shadow:0 6px 26px #22183624;border:1px solid #fff3;display:flex;gap:3px;align-items:center}
nav{right:3vw;top:18px}footer{bottom:18px;left:50%;transform:translateX(-50%);white-space:nowrap}
button,select{border:0;padding:9px 14px;color:inherit;background:none;font:500 13px system-ui;border-radius:19px;cursor:pointer}
button:hover,select:hover{background:#fff2}button[aria-pressed=true]{background:#fff2dc;color:#432652}
select{background:#ffffff17;max-width:125px}option{background:#30243b}
#seek{width:12vw;accent-color:#f3cb92;cursor:pointer}
#help{display:block;bottom:83px;right:3vw;border-radius:15px;max-width:min(325px,94vw);padding:22px;line-height:1.65}#help[hidden],.hide header,.hide nav,.hide footer,.hide #help{display:none}
small{color:#ffda96}#load{left:50%;top:50%;transform:translate(-50%,-50%);font:italic 24px Georgia}
@media(max-width:800px){header{top:13px}h1{font-size:28px}header div{font-size:8px;letter-spacing:1.1px}nav{top:10px}button,select{padding:7px 9px;font-size:12px}footer{flex-wrap:wrap;justify-content:center;width:max-content;max-width:96vw;bottom:8px}#seek{width:65px}#help{bottom:104px}}
@media(max-width:550px){header{display:none}nav{right:50%;transform:translateX(50%)}#seek{width:100px}footer{max-width:333px}}
</style>
<div id=stage></div><div id=load>Opening the observatory…</div>
<header><div>✦ &nbsp; Modern Anime &nbsp; / &nbsp; 01</div><h1>Iris Vesper</h1></header>
<nav aria-label="Character"><button data-mode="source">Inherited</button><button data-mode="live">Vesper</button><button data-mode="clay">Clay</button></nav>
<footer>
<button id=play>Pause</button>
<select id=motion aria-label="Performance"><option value=wave>Greeting</option><option value=idle>Idle</option><option value=turn>Turn</option><option value=crosswind>Crosswind</option><option value=bow>Bow</option><option value=walk>Walk</option><option value=reach>Reach</option><option value=palm>Palm</option></select>
<input type=range aria-label="Pose in clip" id=seek min=0 max=999 value=0>
<button id=portrait>Portrait</button><button id=figure>Figure</button><button id=light>Dusk</button><button id=guide aria-label="Help">?</button>
</footer>
<div id=help hidden><small>The observatory</small><p>Drag to orbit. Scroll to zoom. Pause and scrub to hold a pose. Switch the character above to compare the same instant.</p><p>Walk with WASD or the arrow keys. Space pauses. B switches bodies. H hides the controls. R returns to the first view.</p>The original body and clips are shared. The new face, locks and jewellery are built in 3D with live drawings for expression.</div>
<!--license-->
<!--imports-->
<script type=module>
/*source*/
</script></html>
