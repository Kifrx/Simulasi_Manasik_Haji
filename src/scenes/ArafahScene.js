import { carpet, random, surface } from '../utils/ProceduralTextures.js';
import { beam, box, cyl, floor, group, lantern, marker, mat, ridges, rock, sign, solid, tent, tentKit, world } from '../utils/PropBuilders.js';

export function ArafahScene() {
  // Pengaturan dunia Padang Arafah (langit, kabut, lantai pasir gurun, dan perbukitan)
  const w = world({ sky: '#9fc6cc', haze: '#edcc9b', fog: [45, 205], spawn: [0, 23], look: [-2, -13], bounds: [-148, 148, -148, 148] });
  const s = w.scene, r = random(19);
  floor(s, mat('#fff2d4', { map: surface('sand', 53) }), 300, 300);
  ridges(s, 115, 30, -2, 45);

  // Tenda jemaah Arafah (tenda utama yang bisa dimasuki, tenda sekitar, papan nama, dan penanda info)
  const kit = tentKit();
  const main = tent(w, kit, -9, 5);
  tent(w, kit, -20, 4, { green: true });
  tent(w, kit, 11, -1, { green: true });
  for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) {
    const side = i > 3 ? 1 : -1;
    const x = side * (26 + (i > 3 ? i - 4 : i) * 11);
    tent(w, kit, x, -15 - row * 12, { scale: .85, green: (row + i) % 2 === 0, illuminate: false });
  }
  sign(s, 'Tenda Jemaah Arafah', 'مُخَيَّم عَرَفَات', 'MASUK LEWAT BUKAAN TENDA', -13.3, 1.82, 9.0, 2.95);
  let inside = false;
  const interiorSign = sign(main.inside, 'Tenda Jemaah', 'مُخَيَّم عَرَفَات', 'WUKUF DI ARAFAH', 0, 1.44, -3.78, 2.8, false);
  marker(w, 'tent', main.inside, -9, 1.67, 2.25, { reach: 5, size: 1.04, enabled: () => inside });
  w.blockers.push(interiorSign);

  // Bukit berbatu Jabal Rahmah
  const tan = surface('rock', 3), stone = mat('#9f8069', { map: tan, bumpMap: tan, bumpScale: .21 });
  const chalk = mat('#e6d7b9', { map: tan, bumpMap: tan, bumpScale: .12 });
  const offwhite = mat('#f2e6cc'), brass = mat('#9f774d', { metalness: .35 });
  const hill = group(s, 0, 0, -47), top = 8.7;
  for (let i = 0; i < 33; i++) {
    const a = i * 2.399, distance = 2.5 + r() * 17;
    const x = Math.cos(a) * distance, z = Math.sin(a) * distance;
    if (z > -4 && Math.abs(x) < 4.3) continue;
    const tall = 2.3 + 6.6 * (1 - distance / 22);
    const width = Math.min(2.7 + r() * 5, z > -5 ? Math.max(1.4, Math.abs(x) - 3.06) : 8);
    const depth = 3 + r() * 4;
    const obj = rock(hill, i % 3 === 0 ? chalk : stone, x, tall * .32 - .3, z, width, tall, depth, 73 + i);
    if (z > -5) obj.rotation.y = 0;
    solid(w, x, -47 + z, Math.min(obj.scale.x * 1.3, 2 * Math.max(1, Math.abs(x) - 2.9)), obj.scale.z * 1.25);
  }
  cyl(hill, stone, 0, 4.25, 0, 3.7, 6, 8.5, 9);
  box(hill, chalk, 0, top - .24, 0, 6, .48, 6);
  solid(w, 0, -52.35, 13, 4.5);
  for (const x of [-2.9, 2.9]) solid(w, x, -37.1, .3, 18.8);

  // Tangga batu dan pegangan menuju puncak Jabal Rahmah
  const steps = 44, length = 17.3, rise = top / steps;
  for (let i = 0; i < steps; i++) {
    const z = 20.3 - (i + .5) * length / steps;
    box(hill, i % 4 === 0 ? chalk : stone, 0, (i + 1) * rise - .125, z, 5.42, .25, length / steps + .017);
    if (i % 5 === 0) for (const x of [-2.83, 2.83]) cyl(hill, brass, x, (i + 1) * rise + .47, z, .035, .052, .94, 8);
  }
  for (const x of [-2.83, 2.83]) beam(hill, brass, [x, .97, 20.2], [x, top + .94, 3.05], .046);

  // Papan nama Jabal Rahmah, tugu/obelisk di puncak, dan penanda info
  const lower = sign(s, 'Jabal Rahmah', 'جَبَل الرَّحْمَة', 'TANGGA MENUJU PUNCAK', -3.3, 1.5, -25.2, 2.75);
  const obelisk = group(hill, 0, top, -.92);
  box(obelisk, chalk, 0, .16, 0, 2.5, .32, 2.43);
  box(obelisk, offwhite, 0, .38, 0, 2.05, .22, 2);
  const shaft = cyl(obelisk, offwhite, 0, 2.15, 0, .49, .75, 3.38, 4);
  shaft.rotation.y = Math.PI / 4;
  cyl(obelisk, offwhite, 0, 4.02, 0, .06, .50, .4, 4).rotation.y = Math.PI / 4;
  solid(w, 0, -47.92, 2.5, 2.43);
  marker(w, 'rahmah', lower, -3.3, 2.66, -25.05);
  marker(w, 'rahmah', obelisk, .5, top + 1.35, -46.29);

  // Penghitung ketinggian lantai agar pemain bisa berjalan menaiki tangga dan puncak Jabal Rahmah
  w.floorHeight = (x, z) => {
    const localZ = z + 47;
    if (Math.abs(x) <= 3 && localZ >= -3 && localZ <= 3) return top;
    if (Math.abs(x) <= 2.75 && localZ > 3 && localZ < 20.3) return rise * Math.ceil((20.3 - localZ) / (length / steps));
    return 0;
  };

  // Papan batas wilayah Arafah
  const boundary = sign(s, 'Batas Wilayah Arafah', 'حُدُود عَرَفَات', 'WUKUF DI DALAM WILAYAH', 10, 2.08, 12, 4.4);
  marker(w, 'boundary', boundary, 10, 3.42, 12.18);

  // Mimbar dan ruang doa Wukuf (karpet, tangga mimbar, lentera, dan penanda info)
  const mimbar = group(s, 11, 0, -14);
  const wood = mat('#78573e');
  floor(mimbar, mat('#fff', { map: carpet() }), 7.3, 7.4, .019, 0, 1.1);
  for (let i = 0; i < 5; i++) box(mimbar, wood, 0, .155 + i * .155, 1.32 - i * .37, 1.65, .31 * (i + 1), .4);
  box(mimbar, wood, 0, 1.15, -1.3, 1.65, 2.3, .24);
  for (const x of [-.79, .79]) {
    box(mimbar, wood, x, 1.02, -.79, .14, 2.05, 1.13);
    cyl(mimbar, brass, x, 2.14, -.35, .11, .092, .26, 8);
    lantern(mimbar, x * 2.7, .56, 1, .85);
  }
  box(mimbar, wood, 0, 2.43, -.89, 1.9, .22, 1.44);
  sign(mimbar, 'Doa Wukuf', 'دُعَاء يَوْم عَرَفَة', 'MIMBAR & RUANG DOA', 0, 2.94, -.12, 2.4, false);
  solid(w, 11, -14.28, 1.75, 3.63);
  marker(w, 'wukuf', mimbar, 11, 1.85, -12.1);

  // Logika interaksi: pelacakan posisi pemain di tenda, aksi doa wukuf, status progres, dan kamera preview
  let arrived = false, visited = false, ready = false;
  w.inspect = id => { if (arrived && (id === 'tent' || id === 'rahmah')) visited = true; };
  w.update = (_, { position }) => {
    arrived ||= position.z < 18;
    inside = Math.abs(position.x + 9) < 3.42 && Math.abs(position.z - 5) < 3.93;
    visited ||= inside;
  };
  w.action = id => id === 'wukuf' && { label: ready ? 'Refleksi wukuf selesai' : 'Selesaikan refleksi dan doa wukuf',
    enabled: visited && !ready, note: visited ? '' : 'Tinjau tenda jemaah atau Jabal Rahmah sebelum berdoa di mimbar.', run: () => { ready = true; } };
  w.status = () => ({ steps: [['Masuk Padang Arafah', arrived], ['Tinjau Tenda / Jabal Rahmah', visited], ['Laksanakan Doa Wukuf', ready]],
    prayer: 'tawhid',
    hint: inside && !ready ? 'Arahkan pandangan ke penanda di dalam tenda untuk membaca keterangannya.' : '', ready });
  w.preview = { x: 0, y: 3, z: -23, radius: 44, height: 15 };
  return w;
}
