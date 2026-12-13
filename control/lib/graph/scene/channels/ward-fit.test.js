import {it,expect} from 'vitest';
import * as T from '../../../../public/vendor/three/three.core.min.js';
import {wardHeight} from './ward-fit.js';
import {readLook} from '../../playscape/elements/elements.js';

it('follows helmet height, pose and parent scale above elevated feet without counting overlays',()=>{
  const body=new T.Group(),parent=new T.Group();
  parent.position.z=5;parent.scale.z=1.5;parent.add(body);
  const helm=new T.Mesh(new T.BoxGeometry(1,1,.5));
  helm.position.z=1.75;body.add(helm);
  const hidden=helm.clone(),coat=helm.clone();
  hidden.visible=false;coat.userData.coat=true;
  hidden.position.z=coat.position.z=20;body.add(hidden,coat);
  expect(wardHeight(body,{},5,1.3)).toBeCloseTo(3*1.13);
  helm.position.z=1.25;
  expect(wardHeight(body,{},5,1.3)).toBeCloseTo(2.25*1.13);
  helm.rotation.y=Math.PI/2;
  expect(wardHeight(body,{},5,1.3)).toBeCloseTo(2.625*1.13);
});
it('uses physical height or the authored radius when no figure is visible',()=>{
  expect(wardHeight(null,{body:{size:[1,1,2]}},0,1)).toBeCloseTo(2.26);
  expect(wardHeight(null,{},0,1.3)).toBe(1.3);
  expect(readLook({shield:{fit:false}},'x').shield.fit).toBe(false);
  expect(()=>readLook({shield:{fit:1}},'x')).toThrow(/fit/);
});
