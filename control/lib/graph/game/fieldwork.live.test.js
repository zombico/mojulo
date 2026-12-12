// Exercise the emitted phone, lens, shell handoff and Deskwork application
// with a small WebGL building so this gate needs no full metro bake.
import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
import { emitPlayShell } from './play-shell.js';
import { normalizeGameManifest } from './game-manifest.js';
import { normalizeLevelContract, CONTRACT_VERSION, MSG_READY, MSG_INIT, MSG_DOOR } from './level-contract.js';
import { resolveChromium, launchChromium, CHROMIUM_WEBGL_ARGS } from '../scene/chromium.js';
import { fieldBriefs } from '../gameworld/fieldwork.js';
import { fieldCameraScript } from '../scene/channels/fieldwork.js';
import { phoneScript } from '../scene/channels/phone-channel.js';
import { minigameScript } from '../scene/channels/minigame-channel.js';

function level(id) {
  const street = id === 'street';
  const field = fieldBriefs([{kind:'shift',mode:'desk',id:'office-temp',depot:[12,12,0]}],
    [{ id:'A',key:'service-heavy-1',at:[0,0,8],width:10,depth:10,floor:3 }]);
  const mini = { games:[{ id:'field-desk',game:'deskwork',purse:'held:bag:coin',seed:1,goal:1,gold:.1 }] };
  const phone = { roles:true, title:'City shifts', contacts:[], apps:[{id:'jobs',name:'Jobs',sub:'sub',tasks:[{id:'bus',name:'Bus',steps:[]}]}] };
  return `<!doctype html><body><script>
    window.__mojBus={state:{vars:{'service-heavy-1':0},log:[]},press(){}};
    window.__mojCtrl={world:{pilotId:'hero',byId:{hero:{transform:{pos:[0,-18,0]}}}}};
    addEventListener('message', e=>{ if(e.data.moj==='${MSG_INIT}') window.started=true; });
    function travel(){parent.postMessage({moj:'${MSG_DOOR}',levelRef:'${id}',door:'office',envelope:{
      contractVersion:${CONTRACT_VERSION},levelRef:'${id}',events:[],result:'transit'}},'*');}
    parent.postMessage({moj:'${MSG_READY}',contractVersion:${CONTRACT_VERSION}},'*');
  </script><script type="module">${street ? `
    import * as THREE from '/three.module.min.js';
    const scene=new THREE.Scene(), renderer=new THREE.WebGLRenderer(), camera=new THREE.PerspectiveCamera(50,1.6,.1,1000);
    renderer.setSize(800,500);
    const building = new THREE.Mesh(new THREE.BoxGeometry(10,10,8),new THREE.MeshBasicMaterial({color:0x33aabb}));
    building.position.z=4; scene.add(building);
    ${fieldCameraScript(field)}
    ${phoneScript(phone)}
  ` : `
    const EVENTS={minigames:${JSON.stringify(mini)}}, __inputQueue=[], __busState=window.__mojBus.state;
    ${minigameScript(mini)}
    window.__mojMini.open('field-desk');
  `}</script>`;
}

it('files two actual photos in another level, pays once and carries the approval back', async () => {
  let exe;
  try { exe = await resolveChromium({ allowFetch:false }); } catch (e) { if (process.env.MOJULO_CHROMIUM) throw e; return; }
  const browser = await launchChromium({ executablePath:exe, headless:true, args:CHROMIUM_WEBGL_ARGS });
  try {
    const page = await browser.newPage(), errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    const game = normalizeGameManifest({ kind:'game', title:'Fieldwork', shell:'play',
      store:{slices:[{name:'campaign',kind:'progression'},{name:'bag',kind:'inventory'}]},
      links:[{from:{ref:'street',door:'office'},to:{ref:'desk',door:'office'}}],
      levels:[{ref:'street',title:'Street'},{ref:'desk',title:'Desk'}] });
    const levels=game.levels.map(l => ({ref:l.ref,contract:normalizeLevelContract({levelRef:l.ref,consumes:[{slice:'bag'}],produces:{events:[{type:'grant',slice:'bag'}]}})}));
    const pages={'/':emitPlayShell(game,levels,{startLevel:'street'}),'/levels/street.html':level('street'),'/levels/desk.html':level('desk')};
    await page.setRequestInterception(true);
    page.on('request',r=>{
      const path=new URL(r.url()).pathname;
      if (pages[path]) r.respond({contentType:'text/html',body:pages[path]});
      else if (['/three.module.min.js','/three.core.min.js'].includes(path)) r.respond({contentType:'text/javascript',body:readFileSync('public/vendor/three'+path)});
      else r.respond({status:404,body:''});
    });
    await page.goto('http://field.test/');
    const wait = fn => page.waitForFunction(fn,{timeout:10000});
    await wait(()=>window.frames[0]?.__mojField?.rows().length);
    const key = code => page.evaluate(c => frames[0].dispatchEvent(new KeyboardEvent('keydown',{code:c})),code);
    await key('KeyP');
    await wait(()=>frames[0].document.querySelector('.mana-tablabel[data-st=active]')?.textContent==='Jobs');
    await key('KeyE');
    await wait(()=>frames[0].document.querySelector('.moj-phone')?.dataset.app==='field');
    await wait(()=>frames[0].document.querySelector('.mana-tablabel[data-st=active]')?.textContent==='Field');
    await key('Enter');
    await wait(()=>frames[0].__mojField.rows()[0].state==='0/2');
    await key('KeyC'); await key('Enter');
    await wait(()=>frames[0].__mojField.rows()[0].state==='1/2');
    await key('KeyC'); await key('Enter');
    expect(await page.evaluate(()=>frames[0].document.body.innerText)).toContain('35°');
    await key('KeyC');
    await page.evaluate(()=>{frames[0].__mojCtrl.world.byId.hero.transform.pos=[18,0,0];});
    await key('KeyC'); await key('Enter');
    await wait(()=>frames[0].__mojField.rows()[0].state==='2/2');
    await key('KeyC'); await key('KeyA');
    expect(await page.evaluate(()=>frames[0].document.body.innerText)).toContain('Photo 2 of 2');
    await key('KeyC');
    await page.evaluate(()=>frames[0].travel());
    await wait(()=>frames[0].document.querySelectorAll('[data-upload]').length===2);
    const result=await page.evaluate(async()=>{
      const w=frames[0], doc=w.document;
      const images=[...doc.images]; await Promise.all(images.map(p=>p.decode()));
      const widths=images.map(p=>p.naturalWidth);
      const c=doc.createElement('canvas'), ctx=c.getContext('2d'); ctx.drawImage(images[0],0,0,100,60);
      const cyan=ctx.getImageData(50,36,1,1).data[1];
      for (const n of [1,0]) doc.querySelector('[data-upload="'+n+'"]').click();
      if (doc.querySelector('[data-count]').textContent !== '2 / 2 attached') throw Error('Attachment count out of sync');
      const sel=doc.querySelector('select'), note=doc.querySelector('[data-note]');
      sel.value='Construction'; note.value='Columns checked';
      for (const el of [sel,note]) el.dispatchEvent(new Event('input',{bubbles:true}));
      const send=doc.querySelector('[data-send]'); send.click(); send.click();
      return {widths, cyan, pay:w.__mojBus.state.vars['held:bag:coin'],text:doc.body.innerText};
    });
    expect(result.widths).toEqual([640,640]);
    expect(result.cyan).toBeGreaterThan(100);
    expect(result.pay).toBe(120);
    expect(result.text).toContain('Columns checked');
    await page.evaluate(()=>frames[0].travel());
    await wait(()=>frames[0].__mojBus?.state.vars['service-heavy-1']===1);
    expect(await page.evaluate(()=>frames[0].__mojField.rows()[0].state)).toBe('Filed');
    expect(errors).toEqual([]);
  } finally { await browser.close(); }
},60000);
