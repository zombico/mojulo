<style>
#test{display:flex;align-items:center;gap:12px;flex-wrap:wrap;border-top:1px solid var(--line);padding:13px 0}
#test b{color:var(--gold)}
#explain{font-size:14px;color:#cedbd6;margin-bottom:14px}
#test select{font-size:14px}
#test button{padding:8px 12px}
#test span{font-size:14px}
#test select[disabled]{opacity:.6}
nav .tabs{flex-wrap:wrap}nav{margin-bottom:4px}
@media(max-width:730px){nav .tabs{display:grid;grid-template-columns:1fr 1fr;gap:2px}#test{gap:6px;padding:9px 0}#test button,#test select{font-size:13px;padding:8px}#test span{font-size:12px}}
#timing{margin:0 0 10px;color:var(--gold)}
#timing>summary{cursor:pointer;font-size:15px}
#timing .row{flex-wrap:wrap;gap:8px;margin:10px 0}
#timing select,#timing button{font-size:13px;padding:8px 10px}
#margin{font-size:14px;color:#cfe3dd}
</style>
<nav><div class="tabs">
<button>Original</button><button>Move start</button><button>Fix footfalls</button><button>Both changes</button>
</div><small>Iris &nbsp; / &nbsp; 1228a study</small></nav>
<details id="timing"><summary>How long can I watch and still act?</summary>
<div class="row">
<select id="home" aria-label="Start with the landing rule"><option value="0">Original start</option><option value="1" selected>One tile closer</option><option value="2">At the fork</option></select>
<select id="first" aria-label="Hesitation"><option value="0">Act immediately</option><option value="1" selected>Wait one turn first</option></select>
<select id="road" aria-label="Choose destination"><option value="0">Hearth</option><option value="1">Pass</option></select>
<button id="land">Land on 3</button><button id="stay">Wait on 3</button>
</div>
<p id="margin"></p>
<div class="row"><button id="drop">Watch the drop</button><button id="latest">Last chance</button><button id="late">One turn later</button><button id="rescue">See a rescue</button></div>
</details>
<div id="test">
<select id="side" aria-label="Choose side road"><option value="0">Hearth road</option><option value="1">Pass road</option></select>
<button id="arrive">Land on beat 3</button><button id="wait">Wait on beat 3</button>
<button id="cliff">Go to the cliff</button>
<span id="status"></span></div><p id="explain"></p>
