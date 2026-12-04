import * as T from 'three';
import { buildCharacter, characterKit } from '../utils/CharacterBuilder.js';
import { carpet, surface } from '../utils/ProceduralTextures.js';
import { arch, beam, box, cyl, floor, group, lantern, marker, mat, mesh, palm, ridges, sign, solid, tiles, world } from '../utils/PropBuilders.js';

export function MiqatScene() {
  const w = world({ sky: '#91c5ce', haze: '#ebc79e', spawn: [0, 20], look: [0, -5], bounds: [-28, 28, -29, 25] });
  const s = w.scene;
  w.sun.position.set(-26, 32, 19);
  const sandstone = mat('#d5ac7d'), limestone = mat('#f0d7b1'), border = mat('#a3714a');
  const timber = mat('#664a32'), gold = mat('#b78e56', { metalness: .35 });
  const blue = mat('#27666b'), cream = mat('#e9dec4'), cloth = mat('#fff9ed', { map: surface('cloth', 2) });
  floor(s, mat('#fff2df', { map: surface('sand', 45) }), 250, 250, -.06);
  ridges(s, 97, 21, -2, 15);
  tiles(s, 55, 51);
  floor(s, mat('#fff0d5', { map: surface('marble', 2, 10) }), 5.5, 52, .008);
  for (const x of [-27.6, 27.6]) {
    box(s, sandstone, x, 1.25, -2, .65, 2.5, 50);
    box(s, border, x, 2.49, -2, .83, .15, 50);
    for (let z = -26; z <= 23; z += 4) {
      box(s, limestone, x, 2.54, z, .92, .82, .9);
      solid(w, x, z, 1, 1);
    }
    solid(w, x, -2, .65, 50);
  }
  for (const x of [-19.6, 19.6]) {
    for (let z = -21; z <= 17; z += 5.4) {
      const a = arch(s, x, z, 5.45, 5.8, limestone, border).group;
      a.rotation.y = Math.PI / 2;
      solid(w, x, z - 2.72, .75, .6);
      lantern(s, x, 3.73, z, .83);
    }
    box(s, sandstone, x, 5.75, -2, 5.6, .63, 43.4);
    box(s, border, x, 6.09, -2, 5.8, .18, 43.4);
    box(s, limestone, x, 5.23, -2, 1.2, .34, 43.4);
    for (let z = -19; z < 20; z += 9) {
      box(s, sandstone, x * 1.08, .3, z, 1.2, .62, 1.2);
      palm(s, x * 1.08, z, 6 + (z + 20) / 13);
      solid(w, x * 1.08, z, 1.2, 1.2);
    }
  }
  for (const x of [-22, -15, -8, 8, 15, 22]) {
    arch(s, x, -24, 6.9, 7.5, limestone, border);
    box(s, sandstone, x, 7.54, -24, 7.1, .67, 1.3);
    solid(w, x + 3.45, -24, .6, .92);
  }
  const gate = arch(s, 0, -24, 7.2, 8.55, limestone, gold).group;
  box(gate, sandstone, 0, 8.45, 0, 9, 1.34, 1.55);
  box(gate, border, 0, 9.18, 0, 9.35, .22, 1.8);
  for (const x of [-4.28, 4.28]) {
    cyl(s, limestone, x, 5.4, -24, .59, .73, 10.8, 12);
    cyl(s, gold, x, 10.35, -24, .83, .83, .24, 12);
    cyl(s, blue, x, 11.25, -24, .12, .76, 1.72, 12);
    solid(w, x, -24, 1.4, 1.4);
  }
  sign(gate, 'Keberangkatan Makkah', 'إلى مكة المكرمة', 'NIAT HAJI & TALBIYAH', 0, 6.15, .55, 5.2, false);
  marker(w, 'gate', gate, 0, 2.28, -23);
  const miqat = sign(s, 'Batas Miqat Makani', 'مِيقَات ذُو الْحُلَيْفَة', 'DZULHULAIFAH · BIR ALI', 5.7, 2.0, 12, 4);
  marker(w, 'miqat', miqat, 5.7, 3.28, 12.15);
  solid(w, 5.7, 12, 3.4, .27);
  const fountain = group(s, 0, 0, 1.5);
  cyl(fountain, border, 0, .12, 0, 3.05, 3.24, .24, 12);
  cyl(fountain, cream, 0, .38, 0, 2.74, 2.96, .36, 12);
  cyl(fountain, mat('#6eafb2', { roughness: .22, metalness: .3 }), 0, .61, 0, 2.55, 2.55, .08, 12);
  cyl(fountain, blue, 0, .81, 0, .53, .86, .52, 10);
  cyl(fountain, gold, 0, 1.2, 0, .56, .3, .28, 10);
  w.obstacles.push({ x: 0, z: 1.5, radius: 3.22 });
  const water = group(fountain);
  water.userData.dynamic = true;
  const droplets = [];
  const waterMaterial = mat('#97d8df');
  for (let i = 0; i < 28; i++) droplets.push(mesh(water, new T.SphereGeometry(.028, 6, 4), waterMaterial));
  w.ambient = t => { droplets.forEach((p, i) => {
    const a = i * 2.397, q = (t * .73 + i * .087) % 1, radius = .15 + 1.55 * q;
    p.position.set(Math.cos(a) * radius, 1.37 + q * (1.85 - 2.64 * q), Math.sin(a) * radius);
  }); };
  sign(s, 'Tempat Wudu', 'الْوُضُوء', 'JAGA KEBERSIHAN', 3.1, 1.23, 2, 1.7);
  const pav = group(s, -10.1, 0, 5);
  tiles(pav, 10.3, 9.3, 0, 0, .025);
  for (const x of [-4.5, 4.5]) for (const z of [-3.9, 3.9]) {
    box(pav, sandstone, x, 1.93, z, .38, 3.86, .38);
    box(pav, border, x, 3.56, z, .55, .29, .55); solid(w, -10.1 + x, 5 + z, .52, .52);
  }
  for (let x = -4.75; x <= 4.8; x += .52) beam(pav, timber, [x, 3.86, -4.5], [x, 3.86, 4.5], .095);
  box(pav, limestone, 0, 4.03, 0, 10.2, .24, 9.4);
  box(pav, gold, 0, 4.18, 0, 10.35, .11, 9.55);
  sign(pav, 'Persiapan Ihram', 'الْإِحْرَام', 'KAIN IHRAM', 0, 3.18, 4.35, 3.35, false);
  const table = group(pav, 0, 0, -.8);
  box(table, timber, 0, .92, 0, 3, .17, 1.55);
  for (const x of [-1.25, 1.25]) for (const z of [-.6, .6]) box(table, timber, x, .46, z, .17, .92, .17);
  for (const x of [-.84, 0, .84]) for (let layer = 0; layer < 4; layer++) box(table, cloth, x, 1.05 + layer * .084, 0, .67, .085, 1 - layer * .075);
  solid(w, -10.1, 4.2, 3, 1.55);
  lantern(pav, 2.6, 3.15, 0);
  marker(w, 'cloth', table, -10.1, 1.95, 4.4);
  const rugs = group(s, 9.85, 0, -8.8);
  const rug = mat('#fff', { map: carpet(true) });
  for (let row = 0; row < 3; row++) for (let i = -2; i <= 2; i++) floor(rugs, rug, 1.28, 2.15, .018, i * 1.41, row * 2.29);
  sign(rugs, 'Salat Sunah Ihram', 'صَلَاة سُنَّة', 'DUA RAKAAT', 0, 1.84, -.8, 3.4);
  marker(w, 'prayer', rugs, 9.85, 2.85, -9.52);
  const kit = characterKit();
  for (const [i, female] of [false, true].entries()) {
    const id = female ? 'ihram-women' : 'ihram-men';
    const x = -12 + i * 3.8, z = 7.35;
    const { root } = buildCharacter(kit, { female, index: i });
    root.position.set(x, .04, z);
    s.add(root);
    const label = sign(s, female ? 'Ihram Perempuan' : 'Ihram Laki-laki', '',
      female ? 'GAMIS & KHIMAR' : 'IZAR & RIDA', x, 1.04, z - .8, 1.72);
    solid(w, x, z, .64, .5);
    marker(w, id, root, x, 2.02, z + .12);
    marker(w, id, label, x, 1.1, z - .67, { size: .7 });
  }
  let checked = false, clothReady = false, intended = false, recited = false, ready = false;
  w.inspect = id => { if (id === 'ihram-men' || id === 'ihram-women') checked = true; };
  w.update = (_, { position }) => {
    if (recited && !ready && Math.abs(position.x) < 3.2 && position.z < -24.65) {
      ready = true;
    }
  };
  w.action = id => ({
    cloth: { label: clothReady ? 'Pakaian sudah disiapkan' : 'Pakai kain ihram', enabled: checked && !clothReady,
      note: checked ? '' : 'Lihat ketentuan pakaian pada model peraga terlebih dahulu.', run: () => { clothReady = true; } },
    gate: { label: recited ? 'Niat dan talbiyah selesai' : intended ? 'Konfirmasi talbiyah' : 'Konfirmasi niat haji',
      enabled: clothReady && !recited,
      note: !clothReady ? 'Siapkan pakaian di Meja Kain Ihram terlebih dahulu.' : recited ? 'Tutup kartu dan berjalanlah melewati gerbang.' : '',
      run: () => { if (intended) recited = true; else intended = true; } },
  }[id]);
  w.status = () => ({
    steps: [['Cek Ketentuan Ihram', checked], ['Pakai Kain Ihram', clothReady], ['Niat & Talbiyah', recited], ['Masuk Gerbang Makkah', ready]],
    prayer: intended ? 'talbiyah' : 'intention',
    hint: !checked ? 'Dekati salah satu model di paviliun. Tekan E untuk membaca ketentuan pakaian.' :
      recited && !ready ? 'Berjalanlah melewati gerbang tengah.' : '', ready,
  });
  w.preview = { x: 0, y: 2.2, z: -7, radius: 32, height: 12 };
  return w;
}
