// Mojulo field evidence and filing rules from HC15. Angles in radians.
function assessPhoto(brief, shot, previous) {
  if (!shot || shot.id !== brief.id) return 'Choose a photo of this assignment';
  if (shot.range < brief.span*.65) return 'Step back to include more of the subject';
  if (shot.range > brief.span*6) return 'Move closer to the subject';
  if (!shot.centered) return 'Centre the subject inside the viewfinder';
  if (!shot.clear) return 'View blocked · try another angle';
  if (previous.some(p => Math.cos(p.angle-shot.angle) > Math.cos(35*Math.PI/180))) return 'Walk around to another side · 35° apart';
  return '';
}

// One active brief, at most two JPEGs per report. The game shell
// survives the level iframe being replaced, including on file and blob URLs.

function deskAction(album,uploaded,category,note,pay) {const assess=assessPhoto;let view=null;  function check() {
    const a = album.data, b = a.active;
    if (!b || a.filed.includes(b.id)) return 'No open report';
    if (a.photos.length !== b.views) return 'Collect the remaining evidence outside';
    if (uploaded.length !== b.views) return 'Attach all requested photographs';
    const previous = [];
    for (const i of uploaded) {
      const p = a.photos[i], error = assess(b,p,previous);
      if (error) return error;
      if (b.key && p.stage !== a.stages[b.key]) return 'The site changed. Take current photos.';
      previous.push(p);
    }
    if (category !== b.category) return 'Choose the correct department';
    if (note.trim().length < 5) return 'Add a short caption';
    return '';
  }

let fail=check();if(fail)return fail; const a=album.data;      const b = a.active;
      view = { brief:b, photos:uploaded.map(i => a.photos[i]), note:note.trim() };
      (a.reports ||= []).push(view);
      a.filed.push(b.id);
      if (b.key) a.stages[b.key] = Math.min(3, a.stages[b.key]+1);
      a.active = null; a.photos = [];
      album.save(); if (b.pay) pay(b.pay);
return 'approved';}

export {assessPhoto,deskAction}
