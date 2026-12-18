import * as T from 'three';
import { carpet, random, surface } from '../utils/ProceduralTextures.js';
import { box, beam, cyl, floor, group, lantern, lit, marker, mat, mesh, ridges, rock, sign, solid, world } from '../utils/PropBuilders.js';

export function MuzdalifahScene() {
  // Pengaturan dunia malam Muzdalifah (langit, kabut, lantai kerikil, dan perbukitan)
  const w = world({ sky: '#091024', haze: '#30364c', fog: [32, 138], night: true, spawn: [0, 15], look: [0, -7], bounds: [-40, 40, -52, 36] });
  const s = w.scene, rand = random(903);
  floor(s, mat('#b6a797', { map: surface('gravel', 37) }), 240, 240);
  ridges(s, 71, 24, -4, 12);

  // Bintang-bintang di langit malam
  const stars = [], colors = [];
  for (let i = 0; i < 1050; i++) {
    const a = rand() * Math.PI * 2, y = rand() * .96 + .04, radius = 245, xz = Math.sqrt(1 - y * y) * radius;
    stars.push(Math.cos(a) * xz, y * radius, Math.sin(a) * xz);
    const b = .33 + rand() * .67; colors.push(b * .81, b * .89, b);
  }
  const starGeo = new T.BufferGeometry();
  starGeo.setAttribute('position', new T.Float32BufferAttribute(stars, 3));
  starGeo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  s.add(new T.Points(starGeo, new T.PointsMaterial({ size: .42, vertexColors: true, fog: false, toneMapped: false })));

  // Bulan sabit di langit malam
  const crescent = new T.Shape();
  crescent.moveTo(0, -2.6);
  crescent.bezierCurveTo(-4, -1.9, -4, 2.6, .6, 3);
  crescent.bezierCurveTo(-1.6, 1.75, -2, -.72, 0, -2.6);
  const moon = mesh(s, new T.ShapeGeometry(crescent, 32), new T.MeshBasicMaterial({ color: '#ffebc8', side: T.DoubleSide, fog: false, toneMapped: false }), 14, 29, -106);
  moon.lookAt(0, 0, 0); moon.castShadow = moon.receiveShadow = false;

  // Area mabit terbuka (hamparan karpet, batu pembatas, papan nama, dan penanda info)
  const sand = surface('rock', 3), stone = mat('#a48d76', { map: sand, bumpMap: sand, bumpScale: .16 });
  const resting = group(s, -9, 0, 2);
  const rug = mat('#fff', { map: carpet() });
  for (let row = 0; row < 2; row++) for (let i = -2; i <= 2; i++) floor(resting, rug, 1.74, 2.45, .025, i * 1.98, row * 2.7);
  for (const z of [-2, 4.7]) {
    for (let i = -4; i <= 4; i++) rock(resting, stone, i * 1.1, .19, z, .67, .29, .55, i + 43);
    solid(w, -9, 2 + z, 10, .76);
  }
  sign(resting, 'Area Mabit Terbuka', 'الْمَبِيت بِمُزْدَلِفَة', 'MAGHRIB & ISYA', 0, 1.75, -1.8, 3.4);
  marker(w, 'mabit', resting, -9, 2.9, .26);

  // Tiang lentera penerangan di sekitar area perkemahan
  const camp = (x, z) => {
    const g = group(s, x, 0, z), dark = mat('#6e5745');
    beam(g, dark, [0, 0, 0], [0, 2.6, 0], .08);
    beam(g, dark, [0, 2.6, 0], [.58, 2.6, 0], .055);
    lantern(g, .58, 2.27, 0, 1, {}, .06);
    const glow = new T.PointLight('#ffc487', 21, 12, 2); glow.position.set(.58, 2.18, 0); g.add(glow);
  };
  for (const [x,z] of [[-13, 6], [-5, 3], [5, 7], [12, -9], [-6, -18], [5, -31]]) camp(x,z);

  // Tumpukan kerikil jamarat (alas batu, 29 kerikil yang bisa dikumpulkan, dan penanda info)
  const pile = group(s, 5.8, 0, 4.3);
  const bench = mat('#8d735c');
  cyl(pile, bench, 0, .31, 0, 1.1, 1.26, .62, 10);
  cyl(pile, stone, 0, .63, 0, 1.32, 1.22, .15, 12);
  const pebbles = [];
  for (let i = 0; i < 29; i++) {
    const a = i * 2.399, radius = Math.sqrt(rand()) * .94;
    pebbles.push(rock(pile, stone, Math.cos(a) * radius, .76 + rand() * .11, Math.sin(a) * radius, .08 + rand() * .11, .06 + rand() * .09, .1, i + 43));
  }
  marker(w, 'pebbles', pile, 5.8, 1.54, 4.3);
  w.obstacles.push({ x: 5.8, z: 4.3, radius: 1.31 });

  // Sebaran batu kerikil kecil di tanah sekitar Muzdalifah
  for (let i = 0; i < 92; i++) {
    const x = rand() * 81 - 40.5, z = rand() * 78 - 48, a = .06 + rand() * .22;
    rock(s, stone, x, a * .24, z, a, a * .62, a * 1.2, i + 99);
  }

  // Pos edukasi persiapan Hari Nahr (amalan 10 Zulhijah)
  const pos = group(s, 10.3, 0, -11.2);
  for (const x of [-1.8, 1.8]) box(pos, bench, x, 1.65, 0, .18, 3.3, .18);
  box(pos, bench, 0, 3.28, 0, 4.6, .18, 2.37);
  const posSign = sign(pos, 'Persiapan Hari Nahr', 'يَوْم النَّحْر', 'AMALAN 10 ZULHIJAH', 0, 1.87, .15, 3.86, false);
  marker(w, 'nahr', posSign, 10.3, 2.87, -10.9);

  // Gerbang dan penanda jalur keberangkatan menuju Mina
  const mina = group(s, 0, 0, -33);
  const emerald = lit('#56ffb0', 1.25);
  for (const x of [-3.1, 3.1]) {
    box(mina, bench, x, 1.94, 0, .28, 3.9, .28);
    box(mina, emerald, x, 3.61, .17, .18, .56, .12);
    solid(w, x, -33, .32, .32);
  }
  box(mina, emerald, 0, 3.92, 0, 6.4, .115, .22);
  sign(mina, 'Jalur Menuju Mina', 'إِلَى مِنًى', 'IKUTI ROMBONGAN', 0, 3.15, .19, 4.5, false);
  marker(w, 'mina', mina, 0, 2.11, -32.48);

  // Logika interaksi: pengambilan kerikil, aksi Kartu Keterangan, status progres, dan kamera preview
  let count = 0, stayed = false, ready = false;
  const collect = () => {
    if (count >= 21) return false;
    pebbles[count++].visible = false;
    return true;
  };
  w.shoot = ({ target, audio, notify }) => {
    if (target?.id !== 'pebbles' || target.distance > 6) return;
    if (!stayed) {
      notify('Ikuti panduan niat mabit terlebih dahulu.', 'warning');
      return;
    }
    if (collect()) audio.play('stone');
  };
  w.action = id => ({
    mabit: { label: stayed ? 'Mabit selesai' : 'Ikuti mabit', enabled: !stayed, run: () => { stayed = true; } },
    pebbles: { label: count === 21 ? '21 kerikil terkumpul' : 'Ambil kerikil (' + count + '/21)', enabled: stayed && count < 21,
      note: stayed ? '' : 'Ikuti panduan niat mabit terlebih dahulu.', repeat: true, run: collect },
    mina: { label: ready ? 'Siap berangkat' : 'Berangkat menuju Mina', enabled: stayed && count === 21 && !ready,
      note: stayed && count === 21 ? '' : 'Selesaikan mabit dan kumpulkan 21 kerikil terlebih dahulu.', run: () => { ready = true; } },
  }[id]);
  w.status = () => ({ steps: [['Niat Mabit', stayed], ['Kumpulkan 21 Kerikil', count === 21], ['Menuju Mina', ready]],
    prayer: 'muzdalifah',
    counter: 'Kerikil ' + count + '/21', hint: !stayed ? 'Buka kartu Area Mabit di tempat istirahat.' :
      count < 21 ? 'Bidik tumpukan kerikil dan klik kiri, atau ambil kerikil lewat Kartu Keterangan.' : 'Dekati penanda jalur menuju Mina.', ready });
  w.preview = { x: 0, y: 1.4, z: 0, radius: 24, height: 8.9 };
  return w;
}
