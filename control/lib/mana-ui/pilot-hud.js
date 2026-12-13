// Optional replacement for the side-map columns. The Mana frame owns timing,
// combat values and menus. Supply localized names and portrait URLs per pilot.
export function mountPilotHud(root, feed, pilots, words, segments) {
  const el = document.createElement('div');
  el.className = 'pilot-hud';
  el.innerHTML = `<style>
  #moj-mana-hud.pilot-columns .mana-place:is([data-at=top-left],[data-at=top-right]){display:none}
  .pilot-hud{position:absolute;inset:0;pointer-events:none;z-index:4;font:italic 900 min(1.42vw,2.52vh)/1 Arial,sans-serif;letter-spacing:.055em;color:white;text-transform:uppercase;--edge:polygon(0 0,100% 0,calc(100% - 1.1em) 100%,.8em 100%,0 calc(100% - .8em))}
  .pilot-hud [hidden],.pilot-hud[hidden]{display:none}
  .pilot-hud section{position:absolute;top:3%;left:2%;filter:drop-shadow(0 .18em .16em #020922a6)}
  .pilot-hud article{background:linear-gradient(120deg,var(--accent),#8ad3ff 40%,#3f578e);clip-path:var(--edge);padding:.11em}
  .pilot-hud main{clip-path:var(--edge);background:linear-gradient(115deg,#253b77,#080f29 75%);padding:.44em 1.36em .54em 4.9em;width:13.6em;box-sizing:content-box}
  .pilot-hud img{position:absolute;inset:0 auto 0 0;height:100%;width:4.6em;object-fit:cover;object-position:50% 15%;clip-path:polygon(0 0,100% 0,80% 100%,.8em 100%,0 calc(100% - .8em));background:linear-gradient(125deg,white,var(--accent))}
  .pilot-hud header,.pilot-hud footer,.pilot-hud aside{display:flex;align-items:center;justify-content:space-between;gap:.45em}
  .pilot-hud strong{color:var(--accent);font-size:.88em}
  .pilot-hud nav{display:flex;gap:.16em;transform:skew(-16deg);margin:.35em 0 .42em}
  .pilot-hud i{display:block;flex:1;height:.78em;background:#04091c;box-shadow:0 0 0 .06em #61719b}
  .pilot-hud i b{display:block;height:100%;background:linear-gradient(#fff,var(--fill) 30%,var(--fill) 65%,#0004),var(--fill)}
  .pilot-hud footer,.pilot-hud aside{font-size:.78em;letter-spacing:.08em}
  .pilot-hud aside{margin-top:.38em;color:#ffe17d}
  .pilot-hud meter{flex:1;height:.8em;appearance:none;color:#ffe17d;background:#04091c;border:0}
  .pilot-hud meter::-webkit-meter-bar{background:#04091c;border:0;border-radius:0}
  .pilot-hud meter::-webkit-meter-optimum-value{background:currentColor}
  .pilot-hud output{position:absolute;right:1em;top:104%;color:#ffce83;text-shadow:0 .1em #66102d;font-size:1.45em}
  .pilot-hud section.foe{left:auto;right:2%;--accent:#ff6980;--fill:#ff4765}
  .pilot-hud .foe main{padding-left:1em;width:12em}
  .pilot-hud .foe nav{margin-bottom:0;height:.6em}
  </style>
  <section><article><main><header><span></span><strong></strong></header><nav></nav>
  <footer><span></span><span></span></footer>
  <aside><span></span><meter></meter></aside><aside><span></span><meter></meter></aside>
  </main></article><img alt=""><output hidden></output></section>
  <section class="foe" hidden><article><main><header></header><nav></nav></main></article></section>`;
  el.hidden = true;
  root.parentElement.appendChild(el);
  const get = selector => el.querySelector(selector);
  function track(nav, n) {
    nav.innerHTML = '<i><b></b></i>'.repeat(n);
    const bars = [...nav.querySelectorAll('b')];
    let last;
    return (value, max, flash) => {
      const count = n * value / max;
      if (count === last) return;
      bars.forEach((bar,i) => {
        bar.style.width = 100 * Math.max(0,Math.min(1,count-i)) + '%';
        if (flash && i < last && i >= count) bar.parentElement.animate(
          [{background:'#fff'}, {background:'#ff7647',offset:.32}, {background:'#04091c'}], 700);
      });
      last = count;
    };
  }
  const hp = track(get('nav'),segments), boss = track(get('.foe nav'),16);
  const loss = get('output'), foe = get('.foe'), rows = [...el.querySelectorAll('aside')];
  const set = (node,v) => { if (node.textContent !== v) node.textContent = v; };
  let prev, pilot, timer;
  return (s, me, opponent, menu) => {
    const p = pilots[me?.id];
    el.hidden = !p || !!menu;
    root.classList.toggle('pilot-columns', !!p);
    if (!p) return;
    if (pilot !== p) {
      pilot = p;
      prev = undefined;
      get('img').src = p.portrait || pilots[p.portraitOf].portrait;
      el.style.setProperty('--accent',p.color);
      set(get('header span'),p.name);
    }
    const hit = s.energy < prev;
    if (hit || s.energy > prev) {
      clearTimeout(timer);
      loss.hidden = !hit;
      if (hit) {
        loss.textContent = '−' + (prev-s.energy);
        timer = setTimeout(() => loss.hidden = true,850);
      }
    }
    prev = s.energy;
    const critical = s.energy <= feed.energy * .3;
    el.style.setProperty('--fill',critical ? '#ff5454' : '#64ffad');
    hp(s.energy,feed.energy,hit);
    set(get('strong'),'× ' + s.lives);
    set(get('footer span'),(critical ? words.low : words.hp) + '  ' + s.energy + ' / ' + feed.energy);
    set(get('footer span:last-child'),p.form);
    function gauge(row,visible,label,value,max) {
      row.hidden = !visible;
      if (!visible) return;
      set(row.firstChild,label);
      const m = row.lastChild;
      if (m.max !== max) m.max = max;
      if (m.value !== value) m.value = value;
    }
    // Some baked levels omit the shared meter because the base suit has none.
    const crush = me.crush;
    gauge(rows[0],crush,crush?.fill >= 1 ? words.ready : words.crush,crush?.fill,1);
    gauge(rows[1],s.weaponOn,words.weapon,s.weapon,s.weaponMax);
    foe.hidden = !s.bossOn;
    if (s.bossOn) {
      set(get('.foe header'),opponent?.name || words.boss);
      boss(s.boss,s.bossMax,true);
    }
  };
}
