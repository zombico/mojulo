// Only accept an observation written by the local rehearsal. Recipes carry pad
// inputs, never a caller's claim about the world. One slot per level bounds growth.
import {createHash} from 'node:crypto';

function digest(...parts){
  const hash=createHash('sha256');
  for(const value of parts)hash.update(value).update('\0');
  return hash.digest('hex');
}

// Bind the compiled capture (including resolved scene dependencies, pilot,
// material and browser rules) and the actual recording. The artist's camera,
// viewport, gesture and sample are applied downstream of this boundary.
export function crossingKey(sketch,html,driver,recording){
  const {source,route,omit,secondAt,takeoff,fork,runs}=recording;
  return digest('crossing/1',sketch.ref,JSON.stringify(sketch.manifest),html,
    driver.toString(),JSON.stringify([source,route,omit,secondAt,takeoff,fork,runs]));
}

export function readCrossing(db,ref,key){
  const row=db.prepare('SELECT body,checksum FROM course_observations WHERE level_ref=? AND fingerprint=?').get(ref,key);
  if(!row || digest(key,row.body)!==row.checksum)return null;
  return JSON.parse(row.body);
}

export function updateCrossing(db,ref,key,measurement){
  // A fresh attempt supersedes the previous evidence. A failed attempt
  // cannot silently revive an older observation at the same key.
  try{
    if(!measurement){
      db.prepare('DELETE FROM course_observations WHERE level_ref=?').run(ref);
      return;
    }
    rememberCrossing(db,ref,key,measurement);
  }catch(error){
    if(!error.code?.startsWith('SQLITE_READONLY') && error.code!=='SQLITE_BUSY')throw error;
  }
}

function rememberCrossing(db,ref,key,measurement){
  const body=JSON.stringify(measurement);
  db.prepare(`INSERT INTO course_observations(level_ref,fingerprint,body,checksum)
    VALUES (?,?,?,?) ON CONFLICT(level_ref) DO UPDATE SET
    fingerprint=excluded.fingerprint,body=excluded.body,checksum=excluded.checksum`)
    .run(ref,key,body,digest(key,body));
}
