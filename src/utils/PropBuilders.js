import * as T from 'three';
import { carpet, markerTexture, random, signTexture, surface } from './ProceduralTextures.js';

export const mat = (color, properties = {}) => new T.MeshStandardMaterial({ color, roughness: .82, ...properties });
export const lit = (color, intensity = .65) => mat(color, { emissive: color, emissiveIntensity: intensity });
export const group = (parent, x = 0, y = 0, z = 0) => {
  const object = new T.Group();
  object.position.set(x, y, z); parent.add(object); return object;
};
export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const object = new T.Mesh(geometry, material);
  object.position.set(x, y, z); object.castShadow = true; object.receiveShadow = true;
  parent.add(object); return object;
}
export const box = (parent, material, x, y, z, w, h, d) => mesh(parent, new T.BoxGeometry(w, h, d), material, x, y, z);
export const cyl = (parent, material, x, y, z, top, bottom, height, sides = 12) =>
  mesh(parent, new T.CylinderGeometry(top, bottom, height, sides), material, x, y, z);
export function floor(parent, material, w, d, y = 0, x = 0, z = 0) {
  const object = mesh(parent, new T.PlaneGeometry(w, d), material, x, y, z);
  object.rotation.x = -Math.PI / 2; object.castShadow = false; return object;
}
export function beam(parent, material, a, b, radius = .06) {
  const start = new T.Vector3(...a), end = new T.Vector3(...b);
  const mid = start.clone().lerp(end, .5);
  const object = cyl(parent, material, mid.x, mid.y, mid.z, radius, radius, start.distanceTo(end), 7);
  object.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), end.sub(start).normalize());
  return object;
}

export function world({ sky = '#b8d4d3', haze = '#e8cda4', fog = [34, 175], night = false, spawn = [0, 12], look = [0, 0], bounds = [-40, 40, -45, 45] } = {}) {
  const scene = new T.Scene();
  scene.background = new T.Color(sky);
  scene.fog = new T.Fog(haze, ...fog);
  const dome = new T.Mesh(new T.SphereGeometry(330, 32, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { upper: { value: new T.Color(sky) }, lower: { value: new T.Color(haze) } },
    vertexShader: 'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 upper,lower;varying vec3 v;void main(){float h=normalize(v).y;gl_FragColor=vec4(mix(lower,upper,smoothstep(-.13,.59,h)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  }));
  dome.renderOrder = -10; scene.add(dome);
  const hemi = new T.HemisphereLight(night ? '#afc9ff' : '#fff6e2', night ? '#786974' : '#b59168', night ? 1.12 : 2.12);
  scene.add(hemi);
  const sun = new T.DirectionalLight(night ? '#a6bfff' : '#fff0ce', night ? 1.48 : 2.65);
  sun.position.set(-28, 49, 28); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -43, right: 43, top: 43, bottom: -43, near: 1, far: 155 });
  sun.shadow.normalBias = .035;
  scene.add(sun, sun.target);
  return { scene, sun, spawn, look, bounds, obstacles: [], markers: [], targets: [], blockers: [],
    floorHeight: () => 0, ambient: () => {}, update: () => {}, action: () => null, shoot: () => {} };
}

export function solid(w, x, z, width, depth) {
  w.obstacles.push({ x, z, width, depth });
}
export function tiles(parent, w, d, x = 0, z = 0, y = 0) {
  return floor(parent, mat('#ffffff', { map: surface('marble', w / 5, d / 5), roughness: .48 }), w, d, y, x, z);
}

export function marker(w, id, target, x, y, z, options = {}) {
  const { reach = 14, size = 1.35, enabled = () => true } = options;
  if (!w.markerTexture) w.markerTexture = markerTexture();
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: w.markerTexture, depthWrite: false, transparent: true }));
  sprite.position.set(x, y, z); sprite.scale.setScalar(size); w.scene.add(sprite);
  const light = mesh(w.scene, new T.CylinderGeometry(.034, .13, .9, 8, 1, true),
    new T.MeshBasicMaterial({ color: '#72ffd1', opacity: .15, transparent: true, depthWrite: false }), x, y - .65, z);
  light.castShadow = light.receiveShadow = false;
  const entry = { id, sprite, light, y, reach, enabled, phase: x * .24 + z * .13 };
  w.markers.push(entry);
  if (target) hit(w, id, target, enabled);
  return sprite;
}

export function hit(w, id, target, enabled = () => true) {
  w.targets.push({ id, target, enabled });
}

export function sign(parent, title, arabic, subtitle, x, y, z, width = 3.4, poles = true, palette) {
  const object = group(parent, x, y, z);
  const rim = mat('#a78550', { metalness: .42 });
  const h = width * .4375;
  box(object, rim, 0, 0, 0, width + .12, h + .12, .11);
  mesh(object, new T.PlaneGeometry(width, h), new T.MeshBasicMaterial({ map: signTexture(title, arabic, subtitle, palette) }), 0, 0, .061);
  if (poles) for (const dx of [-width * .37, width * .37]) box(object, rim, dx, -(y + h / 2) / 2, -.1, .09, y - h / 2, .12);
  return object;
}

export function arch(parent, x, z, width = 4, height = 4.7, material = mat('#e6c9a1'), trim = mat('#a67950')) {
  const a = group(parent, x, 0, z);
  const rise = height - width / 2;
  for (const sx of [-1, 1]) {
    box(a, material, sx * width / 2, rise / 2, 0, .48, rise, .68);
    box(a, trim, sx * width / 2, .18, 0, .65, .36, .8);
    box(a, trim, sx * width / 2, rise - .15, 0, .65, .2, .8);
  }
  const shape = new T.Shape();
  shape.absarc(0, rise, width / 2 + .24, 0, Math.PI, false);
  shape.lineTo(-width / 2 + .21, rise);
  shape.absarc(0, rise, width / 2 - .21, Math.PI, 0, true);
  shape.closePath();
  const stone = mesh(a, new T.ExtrudeGeometry(shape, { depth: .68, bevelEnabled: false, curveSegments: 22 }), material, 0, 0, -.34);
  const ribbon = new T.TorusGeometry(width / 2 + .16, .04, 6, 26, Math.PI);
  mesh(a, ribbon, trim, 0, rise, .36);
  return { group: a, stone };
}

export function palm(parent, x, z, height = 7) {
  const g = group(parent, x, 0, z);
  const fiber = mat('#8b633e'), shadow = mat('#634425');
  for (let i = 0; i < 17; i++) {
    const t = (i + .5) / 17, r = .22 - .085 * t;
    const trunk = cyl(g, i % 3 === 0 ? shadow : fiber, t * t * .55, height * t, 0, r, r * 1.16, height / 17 + .02, 8);
    trunk.rotation.z = -.08 * t;
  }
  const leaves = ['#697b39', '#4a632e', '#899044', '#526a3b'].map(color => mat(color, { side: T.DoubleSide }));
  for (let i = 0; i < 12; i++) {
    const leaf = group(g, .56, height, 0); leaf.rotation.y = i * 2.4;
    const length = 2.7 + (i % 4) * .29;
    const mid = t => [t * length, Math.sin(t * Math.PI * .92) * (i < 6 ? 1.04 : .63) - t * t * (i < 6 ? .28 : 1.13), 0];
    const positions = [];
    for (let j = 1; j < 13; j++) {
      const t = j / 13, p = mid(t), end = mid(Math.min(1, t + .19));
      const width = Math.sin(t * Math.PI) * .68 + .09;
      for (const side of [-1, 1]) {
        positions.push(...p, ...end, p[0] + .48, p[1] - .14, width * side);
      }
    }
    const geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3)); geometry.computeVertexNormals();
    mesh(leaf, geometry, leaves[i % 4]);
  }
  return g;
}

export function lantern(parent, x, y, z, scale = 1, materials = {}, hang = 0) {
  const g = group(parent, x, y, z); g.scale.setScalar(scale);
  const brass = materials.brass ?? mat('#61482e', { metalness: .55 });
  const amber = materials.amber ?? lit('#ffbb5d', 1.75);
  cyl(g, brass, 0, -.19, 0, .16, .14, .07, 6);
  cyl(g, amber, 0, .01, 0, .115, .14, .33, 6).castShadow = false;
  cyl(g, brass, 0, .23, 0, .055, .16, .17, 6);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    cyl(g, brass, Math.cos(a) * .135, .025, Math.sin(a) * .135, .018, .018, .35, 5);
  }
  if (hang > 0) {
    const length = hang / scale;
    const ring = mesh(g, new T.TorusGeometry(.045, .014, 6, 12), brass, 0, .33, 0);
    ring.castShadow = false;
    cyl(g, brass, 0, .33 + length / 2, 0, .02, .02, length, 6);
    // Mata rantai/manik dekoratif sepanjang tali gantung agar tampak jelas.
    const links = Math.floor(length / .22);
    for (let i = 1; i < links; i++) {
      cyl(g, brass, 0, .33 + i * (length / links), 0, .034, .034, .045, 6);
    }
    cyl(g, brass, 0, .33 + length, 0, .12, .065, .06, 8);
  }
  return g;
}

export function rock(parent, material, x, y, z, sx, sy, sz, seed = 12) {
  const r = random(seed);
  const geo = new T.IcosahedronGeometry(1, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const hash = Math.sin(pos.getX(i) * 182.7 + pos.getY(i) * 319.1 + pos.getZ(i) * 112.2 + seed) * 19873;
    const f = .78 + (hash - Math.floor(hash)) * .36;
    pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * f, pos.getZ(i) * f);
  }
  geo.computeVertexNormals();
  const object = mesh(parent, geo, material, x, y, z);
  object.scale.set(sx, sy, sz); object.rotation.y = r() * 6.28;
  return object;
}

export function ridges(parent, radius, count, baseY = 0, seed = 23) {
  const g = group(parent), r = random(seed);
  const tex = surface('rock', 2);
  const materials = ['#b59579', '#a17f6a', '#c2a287', '#806c5f'].map(color => mat(color, { map: tex, bumpMap: tex, bumpScale: .25, flatShading: true }));
  for (let i = 0; i < count; i++) {
    const a = i * 6.283 / count, rad = radius + r() * 25, tall = 8 + r() * 24;
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
    rock(g, materials[i % 4], x, baseY + tall * .22, z, 16 + r() * 19, tall, 12 + r() * 18, i + seed);
    rock(g, materials[(i + 2) % 4], x * .95, baseY + 1, z * .95, 13 + r() * 14, tall * .4, 9 + r() * 14, i + seed + 80);
  }
  return g;
}

export function tentKit() {
  return {
    fabric: mat('#fffefd', { map: surface('cloth', 2), side: T.DoubleSide }),
    seam: mat('#c7b897'), frame: mat('#6c5c4a'), water: mat('#d2ebf0'), blue: mat('#3d8294'),
    lantern: { brass: mat('#61482e', { metalness: .55 }), amber: lit('#ffbb5d', 1.75) },
    rug: [mat('#ffffff', { map: carpet() }), mat('#ffffff', { map: carpet(true) })],
  };
}

function patch(parent, material, points, indices) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(points.flatMap((_, i) => [i % 2, Number(i > 1)]), 2));
  geo.setIndex(indices); geo.computeVertexNormals();
  return mesh(parent, geo, material);
}

export function tent(w, kit, x, z, { interior = true, scale = 1, y = 0, green = false, illuminate = true } = {}) {
  const outside = group(w.scene, x, y, z); outside.scale.setScalar(scale);
  const inside = group(outside);
  const a = 3.55, b = 4.05, e = 2.55, peak = 4;
  for (const side of [-1, 1]) {
    const edge = side * a;
    patch(outside, kit.fabric, [[0, peak, -b], [0, peak, b], [edge, e, -b], [edge, e, b]], [0, 1, 2, 2, 1, 3]);
    patch(outside, kit.fabric, [[edge, .05, -b], [edge, .05, b], [edge, e, -b], [edge, e, b]], [0, 1, 2, 2, 1, 3]);
    patch(outside, kit.fabric, [[edge, .06, b], [side * 2.03, .06, b + .3], [edge, e, b], [side * .94, e, b]], [0, 1, 2, 2, 1, 3]);
    for (const dz of [-b, 0, b]) {
      beam(outside, kit.seam, [0, peak + .025, dz], [edge, e + .025, dz], .029);
      beam(outside, kit.frame, [edge, 0, dz], [edge, e, dz], .042);
    }
    beam(outside, kit.seam, [edge, e, -b], [edge, e, b], .034);
    if (interior) {
      solid(w, x + edge * scale, z, .22 * scale, b * 2 * scale);
      solid(w, x + side * 2.79 * scale, z + b * scale, 1.48 * scale, .26 * scale);
    }
  }
  patch(outside, kit.fabric, [[-a, e, b], [a, e, b], [0, peak, b]], [0, 1, 2]);
  patch(outside, kit.fabric, [[-a, .03, -b], [a, .03, -b], [-a, e, -b], [a, e, -b], [0, peak, -b]], [0, 1, 2, 2, 1, 3, 2, 3, 4]);
  beam(outside, kit.seam, [0, peak, -b], [0, peak, b], .04);
  if (!interior) return { outside, inside };
  solid(w, x, z - b * scale, a * 2 * scale, .22 * scale);
  solid(w, x, z + .2 * scale, .17 * scale, .17 * scale);
  const rug = floor(inside, kit.rug[Number(green)], 6.5, 7.4, .035); rug.receiveShadow = true;
  beam(inside, kit.frame, [0, .04, .2], [0, peak, .2], .07);
  beam(inside, kit.frame, [-2.1, e, -1.8], [2.1, e, -1.8], .045);
  beam(inside, kit.frame, [0, e, -1.8], [0, e - .25, -1.8], .018);
  lantern(inside, 0, e - .42, -1.8, 1, kit.lantern);
  if (illuminate) {
    const warm = new T.PointLight('#ffbe6e', 13, 8, 2);
    warm.position.set(0, e - .52, -1.8); inside.add(warm);
  }
  for (const dx of [-2.6, 2.55]) {
    box(inside, kit.frame, dx, .25, -2.65, .65, .5, .62);
    cyl(inside, kit.water, dx, .75, -2.65, .3, .28, .55);
    cyl(inside, kit.blue, dx, 1.04, -2.65, .32, .31, .075);
    box(inside, kit.blue, dx, .63, -2.34, .075, .1, .11);
    solid(w, x + dx * scale, z - 2.65 * scale, .67 * scale, .67 * scale);
  }
  return { outside, inside };
}

export function rockEnclosure(w, x, z, seed = 7) {
  const g = group(w.scene, x, 0, z);
  const tex = surface('rock', 2);
  const colors = ['#8e7462', '#ad8a72', '#b7a088', '#786354'].map(color => mat(color, { bumpMap: tex, bumpScale: .15 }));
  const brass = mat('#ae8350', { metalness: .62 }), rim = mat('#e4cfab');
  const glass = new T.MeshPhysicalMaterial({ color: '#d5f9ed', transparent: true, opacity: .16, roughness: .16, metalness: .18, side: T.DoubleSide, depthWrite: false });
  const stones = group(g), frame = group(g);
  cyl(g, rim, 0, .11, 0, 4.78, 4.9, .22, 8);
  rock(stones, colors[0], -1.08, .59, .07, 2.48, 1.11, 2.54, seed);
  rock(stones, colors[1], .77, .83, -.57, 2.43, 1.35, 2.42, seed + 1);
  rock(stones, colors[2], .88, .28, 1.25, 2.55, .89, 1.65, seed + 2);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39, r = 1.3 + (i % 3) * .48;
    rock(stones, colors[i % 4], Math.cos(a) * r, .28 + (i % 4) * .16, Math.sin(a) * r, 1.2, .49 + (i % 3) * .18, .94, seed + i + 9);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, b = a + Math.PI / 4;
    const p = [4.52 * Math.cos(a), 0, 4.52 * Math.sin(a)], q = [4.52 * Math.cos(b), 0, 4.52 * Math.sin(b)];
    cyl(frame, brass, p[0], 1.19, p[2], .062, .072, 1.99, 8);
    for (const h of [.32, 2.18]) beam(frame, brass, [p[0], h, p[2]], [q[0], h, q[2]], .053);
    const panel = patch(g, glass, [[p[0], .32, p[2]], [q[0], .32, q[2]], [p[0], 2.17, p[2]], [q[0], 2.17, q[2]]], [0, 1, 2, 2, 1, 3]);
    panel.castShadow = false;
  }
  w.obstacles.push({ x, z, radius: 4.62 });
  return { g, stones, frame };
}

