import { assessPhoto, fieldSession } from '../../gameworld/fieldwork.js';
import { safeJson } from '../emit-util.js';

export function streetCamera(cfg, album, assess, THREE, renderer, scene, camera) {
  const hud = document.createElement('div'), overlay = document.createElement('div');
  hud.style.cssText = 'position:absolute;top:17%;left:50%;transform:translateX(-50%);z-index:15;background:#082c24ed;border-left:4px solid #74e3bd;color:white;border-radius:6px;padding:9px 16px;font:600 14px system-ui;pointer-events:none;text-align:center';
  overlay.style.cssText = 'position:absolute;inset:0;z-index:45;background:#071d19;display:grid;place-content:center;justify-items:center;color:#f6fff8;font:14px system-ui;gap:clamp(4px,1.4vh,14px);text-align:center;padding:0 4vw';
  overlay.innerHTML = `
    <b style="color:#74e3bd;font:900 italic 18px system-ui;letter-spacing:.04em"></b>
    <strong></strong>
    <div style="position:relative;box-shadow:0 0 0 2px #74e3bd">
      <canvas width="640" height="400" style="display:block;width:min(88vw,max(160px,calc(160vh - 280px)));height:auto"></canvas>
      <div data-grid style="position:absolute;inset:0;background:linear-gradient(90deg,transparent calc(100% - 1px),#fff6 0),linear-gradient(transparent calc(100% - 1px),#fff6 0);background-size:33.333% 33.333%"></div>
    </div>
    <span style="color:#74e3bd;font-weight:650"></span><small></small>`;
  const canvas = overlay.querySelector('canvas'), ctx = canvas.getContext('2d');
  const lens = new THREE.PerspectiveCamera(54,1.6,.75,camera.far);
  lens.up.set(0,0,1);
  let yaw, pitch, review = -1, seen = false, notice = '', until = 0;
  const say = s => { notice = s; until = performance.now()+2500; };
  const actor = () => { const w = window.__mojCtrl?.world; return w?.byId[w.pilotId]; };
  const active = () => cfg.briefs.find(b => b.id === album.data.active?.id);
  const complete = () => album.data.photos.length >= active().views;
  const close = () => {
    if (!overlay.isConnected) return;
    overlay.remove(); window.__mojFreeze = false; window.__mojMenuOpen = false;
  };
  const api = window.__mojField = {
    rows() {
      return !album.ready ? [] : cfg.briefs.map(b => ({
        id:'field:'+b.id, icon:'box', name:b.title, state:album.data.filed.includes(b.id) ? 'Filed' :
          active() === b ? album.data.photos.length + '/' + b.views : b.pay + ' coin',
        lines:[{ who:b.role, text:b.goal }, { who:'Camera', text:'C on foot · Enter to shoot' },
          { who:'Report', text:'Upload at the office desk · ' + b.pay + ' coin' },
          ...(active() === b ? [{ who:'Active', text:'Select again to put this assignment aside' }] : [])],
      }));
    },
    choose(id) {
      const b = cfg.briefs.find(q => q.id === id), a = album.data;
      if (!album.ready || !b || a.filed.includes(id)) return;
      if (active() && a.photos.length && !window.confirm('Discard the current photos and leave this brief?')) return;
      a.active = active() === b ? null : b; a.photos = []; album.save();
    },
  };
  function refresh() {
    const b = active(), p = actor(), v = window.__mojBus?.state?.vars;
    if (!p || !v || !album.ready || window.__mojPaused) return;
    const a = album.data;
    let changed = false;
    for (const site of cfg.briefs) if (site.key) {
      if (!seen) v[site.key] = Math.max(v[site.key] || 0, a.stages[site.key] || 0);
      if (a.stages[site.key] !== v[site.key]) { a.stages[site.key] = v[site.key]; changed = true; }
    }
    seen = true;
    if (changed) album.save();
    if (!b || window.__mojMenuOpen) { hud.remove(); return; }
    const done = complete(), goal = done ? cfg.home : b.at, pos = p.transform.pos;
    const dx = goal[0]-pos[0], dy = goal[1]-pos[1], dir = camera.getWorldDirection(new THREE.Vector3());
    const angle = Math.atan2(dir.y,dir.x) - Math.atan2(dy,dx);
    const arrow = ['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle*4/Math.PI)+8)%8];
    const hint = done ? 'Return to the office desk · C review' : b.title + ' · ' + a.photos.length+'/'+b.views + (p.mount?.cab ? ' · Exit to photograph' : ' · C camera');
    hud.textContent = performance.now()<until ? notice : arrow + ' ' + Math.round(Math.hypot(dx,dy)) + ' m · ' + hint;
    if (!hud.isConnected) document.body.append(hud);
  }
  setInterval(refresh,200);
  function shot() {
    const b = active(), a = album.data;
    const point = new THREE.Vector3(...b.at), eye = lens.position;
    const stage = a.stages[b.key] || 0;
    if (b.key) point.z += (stage === 3 ? 2 : stage === 2 ? 1 : 0)*b.floor - .15;
    const offset = point.clone().sub(eye), length = offset.length(), ray = offset.clone().normalize();
    const ndc = point.clone().project(lens);
    // The surface of a building is in front of its centre. Stop the sight
    // test at the edge of its footprint, before the subject's own geometry.
    const edge = b.half ? Math.min(...b.half.map((d,i) => d/Math.max(.001,Math.abs(i ? ray.y : ray.x)))) : .35;
    const sight = new THREE.Raycaster(eye,ray,.8,Math.max(.8,length-edge-.3));
    const blocked = sight.intersectObjects(scene.children,true).some(h => {
      for (let m=h.object;m;m=m.parent) if (!m.visible) return false;
      return h.object.isMesh && !h.object.material?.transparent;
    });
    return { id:b.id, angle:Math.atan2(offset.y,offset.x), stage, range:length, at:eye.toArray(), time:Date.now(),
      centered:ndc.z>=-1 && ndc.z<=1 && Math.abs(ndc.x)<.34 && Math.abs(ndc.y)<.34 &&
        b.span/(length*Math.tan(lens.fov*Math.PI/360)*3.2) < 1.12,
      clear:!blocked };
  }
  function draw(capture) {
    const b = active(), a = album.data, status = overlay.querySelector('span');
    overlay.querySelector('b').textContent = review < 0 ? 'Field Notes / Camera' : 'Field Notes / Album';
    overlay.querySelector('[data-grid]').hidden = review >= 0;
    overlay.querySelector('small').textContent = review < 0 ? 'Arrows aim · + / − zoom · Enter photograph · A album · C close' : 'C close';
    overlay.querySelector('strong').textContent = b.goal + ' · ' + a.photos.length+'/'+b.views;
    if (review >= 0) {
      const image = new Image(), current = a.photos[review];
      image.onload = () => { if (a.photos[review] === current) ctx.drawImage(image,0,0); };
      image.src = current.image;
      status.textContent = 'Photo ' + (review+1) + ' of ' + a.photos.length + ' · ' + Math.round(current.range) +
        ' m · ' + new Date(current.time).toLocaleTimeString() + ' · A next · Delete to retake';

      return;
    }
    lens.lookAt(lens.position.clone().add(new THREE.Vector3(Math.cos(yaw),Math.sin(yaw),Math.tan(pitch))));
    // Copy synchronously, before the browser discards the WebGL drawing buffer.
    const source = renderer.domElement, w = Math.min(source.width,source.height*1.6), h = w/1.6;
    lens.setViewOffset(640,400,320-320*source.width/w,200-200*source.height/h,640*source.width/w,400*source.height/h);
    renderer.render(scene,lens);
    ctx.drawImage(source,(source.width-w)/2,(source.height-h)/2,w,h,0,0,640,400);
    lens.clearViewOffset(); lens.aspect = 1.6; lens.updateProjectionMatrix();
    if (!capture) { status.textContent = 'Lens ' + lens.fov + '° · centre your subject'; return; }
    const photo = shot();
    const error = assess(b,photo,a.photos);
    if (error) { status.textContent = error; return; }
    try { photo.image = canvas.toDataURL('image/jpeg',.84); }
    catch { status.textContent = 'Photo unavailable · this page blocks canvas export'; return; }
    a.photos.push(photo); album.save(); close();
    say(complete() ? 'Evidence ready · return to the office' : 'Saved · walk to a different side for the next view');
  }
  window.addEventListener('keydown', e => {
    if (!overlay.isConnected) {
      if (e.code !== 'KeyC' || e.repeat || !active() || window.__mojMenuOpen || window.__mojFreeze) return;
      const p = actor();
      if (!p || p.mount?.cab) return;
      e.preventDefault(); e.stopImmediatePropagation();
      review = complete() ? 0 : -1;
      lens.position.set(...p.transform.pos); lens.position.z += 1.65;
      const d = new THREE.Vector3(...active().at).sub(lens.position);
      yaw = Math.atan2(d.y,d.x); pitch = Math.atan2(d.z,Math.hypot(d.x,d.y)); lens.fov = 54;
      window.__mojFreeze = window.__mojMenuOpen = true;
      document.body.append(overlay); draw(false); return;
    }
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.code === 'Escape' || e.code === 'KeyC') { if (!e.repeat) close(); return; }
    const photos = album.data.photos;
    if (e.code === 'KeyA' && !e.repeat && photos.length) {
      review = review+1 < photos.length ? review+1 : complete() ? 0 : -1;
      draw(false); return;
    }
    if (review >= 0) {
      if (!e.repeat && (e.code === 'Delete' || e.code === 'Backspace')) {
        photos.splice(review,1); review = -1; album.save(); draw(false);
      }
      return;
    }
    if (e.code === 'ArrowLeft') yaw += .04;
    if (e.code === 'ArrowRight') yaw -= .04;
    pitch = Math.max(-1.4,Math.min(1.4,pitch + (e.code === 'ArrowUp' ? .04 : e.code === 'ArrowDown' ? -.04 : 0)));
    lens.fov = Math.min(80,Math.max(20,lens.fov+(e.key==='-'?4:['+','='].includes(e.key)?-4:0)));
    draw(e.code==='Enter' && !e.repeat);
  },true);
  return api;
}

export function fieldCameraScript(cfg) {
  return cfg ? '\n;(' + streetCamera.toString() + ')(' + safeJson(cfg) + ',(' + fieldSession.toString() + ')(),' + assessPhoto.toString() + ',THREE,renderer,scene,camera);' : '';
}
