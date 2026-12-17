// Static room cache. RGB stores linear outgoing diffuse light divided by 2,
// premultiplied by coverage. Alpha stores opaque geometry for visibility rays.
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';

export function reduceLight(src, [w, h, d]) {
  const dst = Buffer.alloc(w * h * d / 2);
  let i = 0;
  for (let z = 0; z < d; z += 2) for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let j = 0; j < 8; j++) {
      const k = 4 * (x + (j & 1) + w * (y + ((j >> 1) & 1) + h * (z + (j >> 2))));
      r += src[k]; g += src[k+1]; b += src[k+2]; a += src[k+3];
    }
    // Four occupied children form a sheet spanning a whole parent cell.
    const opacity = Math.min(255, a / 4), scale = a ? opacity / a : 0;
    dst[i++] = Math.round(r * scale); dst[i++] = Math.round(g * scale);
    dst[i++] = Math.round(b * scale); dst[i++] = Math.round(opacity);
  }
  return dst;
}

function point(v, j, row) {
  const x = v.readFloatLE(j) * row[8], y = v.readFloatLE(j+4) * row[9], z = v.readFloatLE(j+8) * row[10];
  const [, , , , a, b, c, w] = row;
  const u = 2*(b*z-c*y), t = 2*(c*x-a*z), s = 2*(a*y-b*x);
  return [row[0]+x+w*u+b*s-c*t, row[1]+y+w*t+c*u-a*s, row[2]+z+w*s+a*t-b*u];
}

export async function bakeRoom(sc, vertices, indices, rows, dir) {
  if (sc.field || !sc.lights.length || !sc.materials.some(m => m.name?.startsWith('stage:floor:'))) return null;
  const span = sc.bounds.max.map((v,i) => v - sc.bounds.min[i]);
  const minimum = sc.materials.some(m => m.surface?.fabric) ? 0.035 : 0.09;
  const cell = Math.max(minimum, Math.max(...span) / 352, Math.cbrt(span[0]*span[1]*span[2]/5000000));
  const size = span.map(v => 16 * Math.ceil((v / cell + 8) / 16));
  const origin = sc.bounds.min.map(v => v - 4.5 * cell);
  const [W,H,D] = size, grid = Buffer.alloc(W*H*D*4);
  const sharp = (await import('sharp')).default;
  const albedos = await Promise.all(sc.materials.map(async m => {
    if (!m.tex) return [1,1,1];
    const pixel = await sharp(join(dir, m.tex)).removeAlpha().toColourspace('srgb').resize(1,1,{fit:'fill'}).raw().toBuffer();
    return Array.from(pixel, c => (c / 255) ** 2.2);
  }));
  const ambient = sc.environment.ambient || [0,0,0];
  const lamps = sc.lights.slice(0,128);
  for (const draw of sc.draws) {
    const mesh = sc.meshes[draw.mesh], mat = sc.materials[mesh.material];
    if (mesh.far || mat.blend || mat.cutoff || mat.water || mat.cloud || mat.leaf) continue;
    const tint = albedos[mesh.material], diffuse = 1 - (mat.surface?.metallic ?? 0);
    for (let instance = draw.first; instance < draw.first + draw.count; instance++) {
      const row = rows[instance];
      const vertex = i => (mesh.baseVertex + indices[i]) * 28;
      for (let i = mesh.firstIndex; i < mesh.firstIndex + mesh.indexCount; i += 3) {
        const j = vertex(i), p = point(vertices,j,row), q = point(vertices,vertex(i+1),row), r = point(vertices,vertex(i+2),row);
        const u = q.map((v,k)=>v-p[k]), v = r.map((v,k)=>v-p[k]);
        const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
        const length = Math.hypot(...n);
        if (length < 1e-9) continue;
        const [nx,ny,nz] = n.map(c => c / length);
        const [red,green,blue] = tint.map((c,k)=>c * diffuse * (vertices[j+16+k]/255)**2.2);
        const steps = Math.ceil(Math.max(Math.hypot(...u),Math.hypot(...v),Math.hypot(...q.map((a,k)=>a-r[k]))) / (cell * 0.48));
        for (let a = 0; a <= steps; a++) for (let b = 0; b <= steps-a; b++) {
          const x = p[0]+(a*u[0]+b*v[0])/steps, y = p[1]+(a*u[1]+b*v[1])/steps, z = p[2]+(a*u[2]+b*v[2])/steps;
          const X = Math.floor((x-origin[0])/cell), Y = Math.floor((y-origin[1])/cell), Z = Math.floor((z-origin[2])/cell);
          if (X<0 || Y<0 || Z<0 || X>=W || Y>=H || Z>=D) continue;
          const k = 4*(X+W*(Y+H*Z));
          if (grid[k+3]) continue;
          let lr = ambient[0], lg = ambient[1], lb = ambient[2];
          for (const light of lamps) {
            const dx = light.at[0]-x, dy = light.at[1]-y, dz = light.at[2]-z;
            const d2 = dx*dx+dy*dy+dz*dz, reach = light.range**2;
            if (d2 >= reach) continue;
            const incidence = Math.abs(dx*nx+dy*ny+dz*nz) / Math.sqrt(Math.max(0.001,d2));
            const power = light.intensity * incidence * (1-(d2/reach)**2)**2 / (Math.PI * Math.max(0.25,d2));
            lr += power * light.color[0]; lg += power * light.color[1]; lb += power * light.color[2];
          }
          grid[k] = Math.min(255,Math.round(127.5*lr*red));
          grid[k+1] = Math.min(255,Math.round(127.5*lg*green));
          grid[k+2] = Math.min(255,Math.round(127.5*lb*blue));
          grid[k+3] = 255;
        }
      }
    }
  }
  const levels = [grid];
  for (let l=0; l<4; l++) levels.push(reduceLight(levels[l],size.map(n=>n/(2**l))));
  const file = 'room-light.bin';
  writeFileSync(join(dir,file),gzipSync(Buffer.concat(levels)));
  return { version: 1, file, size, cell, origin, levels: levels.length };
}
