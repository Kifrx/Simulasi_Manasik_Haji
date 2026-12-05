import * as T from 'three';
import { random, surface } from '../utils/ProceduralTextures.js';
import { beam, box, cyl, floor, group, lit, marker, mat, mesh, ridges, sign, solid, tent, tentKit, tiles, world } from '../utils/PropBuilders.js';

const ids = ['ula', 'wustha', 'aqabah'];
const names = ['Ula', 'Wustha', 'Aqabah'];
const arabic = ['الْجَمْرَة الصُّغْرَى', 'الْجَمْرَة الْوُسْطَى', 'جَمْرَة الْعَقَبَة'];
const widths = { wallX: 3.55, wallZ: 1.25, basinX: 7.9, basinZ: 5.6 };
const insideOval = (x, z, rx, rz) => (x / rx) ** 2 + (z / rz) ** 2 <= 1;

export function JamaratScene() {
  const w = world({ sky: '#b4d1d3', haze: '#e0c4a6', fog: [42, 185], spawn: [0, 69], look: [0, 45], bounds: [-18.6, 18.6, -89, 89] });
  w.sun.position.set(-42, 60, 22);
  const s = w.scene;
  const concrete = mat('#b5aea1'), rim = mat('#e9e2d2'), rails = mat('#82918c', { metalness: .47 });
  const gold = mat('#b08951'), porcelain = mat('#fff', { map: surface('marble', 2), roughness: .53 });
  const byway = mat('#dad1b8', { map: surface('rock', 3), bumpScale: .11 });
  const stoneTex = surface('rock', 5, 2);
  const stone = mat('#a79c90', { map: stoneTex, bumpMap: stoneTex, bumpScale: .18 });
  box(s, concrete, 0, -.92, 0, 40, 1.75, 180);
  tiles(s, 39.4, 180);
  floor(s, mat('#e8dfc8', { map: surface('sand', 45) }), 315, 315, -12.4);
  ridges(s, 117, 28, -14, 15);
  const kit = tentKit();
  for (const side of [-1, 1]) for (let x = 30; x <= 72; x += 10) for (let z = -95; z < 94; z += 11) {
    tent(w, kit, side * x, z + (x % 3) * 2, { interior: false, scale: .76, y: -12.38 });
  }
  for (const x of [-18.2, 18.2]) {
    box(s, concrete, x, 7.63, 0, 4.2, .59, 180);
    box(s, concrete, x, -6.7, 0, 4.2, .65, 180);
    box(s, rim, x * .968, .13, 0, .28, .26, 180);
    for (const height of [.53, 1.28, 8.42, -5.64]) beam(s, rails, [x, height, -90], [x, height, 90], .047);
    for (let z = -86; z <= 87; z += 4.7) {
      cyl(s, rails, x, .76, z, .042, .06, 1.2, 7);
      cyl(s, rails, x, 8.15, z, .044, .06, 1.02, 7);
    }
    for (let z = -79; z < 85; z += 18) {
      box(s, concrete, x, -2.25, z, 1.27, 20, 1.62);
      solid(w, x, z, 1.27, 1.62);
    }
    solid(w, x, 0, .28, 180);
  }
  for (let z = -85; z <= 85; z += 10) {
    box(s, concrete, 0, 7.4, z, 39, .65, .85);
    for (const x of [-11, 11]) box(s, lit('#fff3cc', .24), x, 7.02, z, 4.9, .065, .36);
    if ((z + 85) % 20 === 0) {
      box(s, rim, -12.5, 7.7, z + 5.3, 13.9, .27, 8.8);
      box(s, rim, 12.5, 7.7, z + 5.3, 13.9, .27, 8.8);
    }
  }
  const mist = [];
  for (const x of [-14.5, 14.5]) for (let z = -70; z <= 80; z += 25) {
    cyl(s, rails, x, 2.27, z, .058, .1, 4.54, 8);
    beam(s, rails, [x, 4.45, z], [x * .94, 4.45, z], .038);
    solid(w, x, z, .18, .18);
    mist.push([x * .94, z]);
  }
  const randomValue = random(163);
  const mistGeo = new T.BufferGeometry(), phases = mist.flatMap(([x, z]) => Array.from({ length: 13 }, () => [x, z, randomValue(), randomValue()]));
  const mistPos = new T.Float32BufferAttribute(new Float32Array(phases.length * 3), 3);
  mistGeo.setAttribute('position', mistPos); mistGeo.boundingSphere = new T.Sphere(new T.Vector3(), 100);
  s.add(new T.Points(mistGeo, new T.PointsMaterial({ color: '#ebfcfa', size: .075, transparent: true, opacity: .36, depthWrite: false })));
  w.ambient = t => {
    phases.forEach(([x, z, seed, a], i) => {
      const q = (seed + .53 * t) % 1;
      mistPos.setXYZ(i, x - Math.sign(x) * q * (1.4 + a), 4.45 - q * q * 1.8, z + (a - .5) * q * 2);
    });
    mistPos.needsUpdate = true;
  };
  const centers = [44, -5, -54];
  w.jumrahCenters = centers;
  const labeled = sign(s, 'Tata Cara Melontar', 'رَمْي الْجَمَرَات', 'ULA  ·  WUSTHA  ·  AQABAH', -5.8, 1.86, 65, 4);
  marker(w, 'jamarat-sign', labeled, -5.8, 3, 65.2);
  const bin = group(s);
  for (const [i, z] of centers.entries()) {
    const c = group(s, 0, 0, z), pillar = group(c);
    const basin = cyl(c, byway, 0, .054, 0, 1, 1, .108, 60);
    basin.scale.set(widths.basinX, 1, widths.basinZ);
    const ring = mesh(c, new T.RingGeometry(.908, 1, 64), porcelain, 0, .31, 0);
    ring.rotation.x = -Math.PI / 2; ring.scale.set(widths.basinX + .22, widths.basinZ + .22, 1);
    for (let n = 0; n < 48; n++) {
      const a = n * Math.PI / 24, b = (n + 1) * Math.PI / 24;
      const point = t => [(widths.basinX + .14) * Math.cos(t), .15, (widths.basinZ + .14) * Math.sin(t)];
      beam(c, i % 2 === 0 ? rim : concrete, point(a), point(b), .14);
    }
    const base = cyl(pillar, concrete, 0, .24, 0, 1, 1.06, .48, 48);
    base.scale.set(widths.wallX + .19, 1, widths.wallZ + .11);
    const wall = cyl(pillar, stone, 0, 2.66, 0, 1, 1, 4.9, 48);
    wall.scale.set(widths.wallX, 1, widths.wallZ);
    const crown = cyl(pillar, rim, 0, 5.16, 0, 1, .99, .21, 48);
    crown.scale.set(widths.wallX + .09, 1, widths.wallZ + .1);
    w.obstacles.push({ x: 0, z, rx: widths.basinX + .24, rz: widths.basinZ + .24 });
    const gantryZ = z + 14;
    box(s, concrete, 0, 7.54, gantryZ, 37, .29, .42);
    for (const x of [-2.28, 2.28]) box(s, rails, x, 7.29, gantryZ, .085, .39, .13);
    sign(s, 'Jumrah ' + names[i], arabic[i], 'JALUR LONTAR · ' + (i + 1), 0, 6.21, gantryZ, 5.4, false);
    for (const dist of [8.6, 6.9]) floor(c, gold, 7.8, .1, .014, 0, dist);
    marker(w, ids[i], pillar, 0, 1.77, z + 1.44, { reach: 15 });
  }
  const counts = [0, 0, 0], active = [];
  const pebbleGeo = new T.IcosahedronGeometry(.073, 1);
  const pebbleMat = mat('#a28669', { flatShading: true });
  const ambientStones = [];
  w.throwAmbientStone = (hand, center) => {
    const duration = .85 + Math.random() * .25;
    const landing = new T.Vector3(hand.x * .45, .11, center + 2.4 + Math.random());
    const obj = mesh(bin, pebbleGeo, pebbleMat);
    obj.position.copy(hand);
    const velocity = landing.sub(hand).divideScalar(duration);
    velocity.y += .5 * 9.81 * duration;
    ambientStones.push({ obj, velocity, remaining: duration });
  };
  w.dispose = () => { pebbleGeo.dispose(); pebbleMat.dispose(); };
  let next = 0, misses = 0;
  const prayed = [false, false];
  const waitingForPrayer = () => next > 0 && next < 3 && !prayed[next - 1];
  w.action = id => {
    const index = ids.indexOf(id);
    if (index < 0 || index > 1) return null;
    return {
      label: prayed[index] ? 'Doa selesai' : 'Selesaikan doa setelah Jumrah ' + names[index],
      enabled: waitingForPrayer() && index === next - 1,
      note: 'Menepi menghadap kiblat untuk berdoa setelah tujuh lontaran.',
      run: () => { prayed[index] = true; },
    };
  };
  w.shoot = ({ player, target, audio, voice, notify }) => {
    if (next >= 3 || active.length) return;
    if (waitingForPrayer()) {
      notify('Tekan E pada Jumrah ' + names[next - 1] + ' untuk menyelesaikan langkah doa.', 'warning');
      return;
    }
    const direction = player.camera.getWorldDirection(new T.Vector3());
    const from = player.camera.position;
    const nearby = centers.findIndex(z => Math.hypot(from.x, from.z - z) < 17 && -from.x * direction.x + (z - from.z) * direction.z > 0);
    const aimed = ids.indexOf(target?.id);
    const candidate = aimed < 0 ? nearby : aimed;
    if (candidate !== next) {
      notify(candidate < 0 ? 'Dekati garis kuningan dan arahkan pandangan ke dinding jumrah.' : 'Urutan latihan saat ini adalah Jumrah ' + names[next] + '.', 'warning');
      return;
    }
    const obj = mesh(bin, pebbleGeo, pebbleMat);
    obj.position.copy(from).addScaledVector(direction, .39);
    const velocity = direction.clone().multiplyScalar(10.8);
    velocity.y += 3.55;
    active.push({ obj, velocity, candidate, bounced: false, age: 0 });
    audio.play('throw');
    voice?.replay();
    notify('Lontarkan satu kerikil sambil bertakbir.');
  };
  w.update = (dt, { audio, notify }) => {
    for (let i = ambientStones.length - 1; i >= 0; i--) {
      const stone = ambientStones[i];
      const step = Math.min(dt, stone.remaining);
      stone.obj.position.addScaledVector(stone.velocity, step);
      stone.obj.position.y -= .5 * 9.81 * step * step;
      stone.velocity.y -= 9.81 * step;
      stone.remaining -= step;
      if (stone.remaining <= 0) {
        stone.obj.removeFromParent();
        ambientStones.splice(i, 1);
      }
    }
    for (let i = active.length - 1; i >= 0; i--) {
      const p = active[i], pos = p.obj.position, vz = centers[p.candidate];
      const steps = Math.max(1, Math.ceil(dt / .007)), step = dt / steps;
      let done = false;
      for (let j = 0; j < steps && !done; j++) {
        const prevX = pos.x, prevZ = pos.z;
        p.age += step;
        p.velocity.y -= 9.81 * step;
        pos.addScaledVector(p.velocity, step);
        if (pos.y > .11 && pos.y < 5.23 && !p.bounced && insideOval(pos.x, pos.z - vz, widths.wallX, widths.wallZ)) {
          const normal = new T.Vector3(prevX / widths.wallX ** 2, 0, (prevZ - vz) / widths.wallZ ** 2).normalize();
          const inward = p.velocity.dot(normal);
          if (inward < 0) {
            p.velocity.addScaledVector(normal, -1.25 * inward);
            p.velocity.y *= .52;
            pos.x = prevX; pos.z = prevZ; p.bounced = true; audio.play('stone');
          }
        }
        if (pos.y > .108 && p.age < 5) continue;
        done = true;
        active.splice(i, 1);
        if (p.candidate === next && insideOval(pos.x, pos.z - vz, widths.basinX, widths.basinZ)) {
          pos.y = .15; audio.play('stone');
          counts[next]++;
          if (counts[next] === 7) {
            next++;
            if (next < 3) {
              audio.play('complete');
              notify('Jumrah ' + names[next - 1] + ' selesai. Menepi untuk berdoa, lalu lanjut ke ' + names[next] + '.');
            }
          } else notify('Kerikil masuk marma · ' + names[next] + ' ' + counts[next] + '/7');
        } else {
          p.obj.removeFromParent(); misses++;
          notify('Lontaran belum dihitung. Dekati garis kuningan dan arahkan bidikan ke dinding. Kerikil latihan diganti.', 'warning');
        }
      }
    }
  };
  w.status = () => ({
    steps: [['Jumrah Ula (7x)', counts[0] === 7], ['Doa Setelah Ula', prayed[0]],
      ['Jumrah Wustha (7x)', counts[1] === 7], ['Doa Setelah Wustha', prayed[1]], ['Jumrah Aqabah (7x)', counts[2] === 7]],
    prayer: waitingForPrayer() ? 'mercy' : 'takbir',
    counter: 'Lemparan ' + counts.reduce((sum, x) => sum + x, 0) + '/21', ready: next === 3,
    hint: waitingForPrayer() ? 'Bidik Jumrah ' + names[next - 1] + ' dan tekan E untuk menyelesaikan langkah doa.' :
      next < 3 ? 'Berdiri di garis kuningan. Klik kiri untuk melontar ke Jumrah ' + names[next] + '.' : '',
    detail: misses ? 'Ulangan ' + misses : '' });
  w.preview = { x: 0, y: 2.3, z: 44, radius: 15.5, height: 5.9 };
  return w;
}
