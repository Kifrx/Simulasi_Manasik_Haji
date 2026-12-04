import * as T from 'three';
import { surface } from '../utils/ProceduralTextures.js';
import { arch, beam, box, cyl, floor, group, hit, lit, marker, mat, mesh, rockEnclosure, sign, solid, tiles, world } from '../utils/PropBuilders.js';

export function SaiScene() {
  const w = world({ sky: '#a5c2c4', haze: '#e6d1ab', fog: [62, 155], spawn: [3, 53.8], look: [0, 62], bounds: [-12.1, 12.1, -69, 69] });
  const s = w.scene, pale = mat('#eee0c4'), gold = mat('#ba965e', { metalness: .48 }), trim = mat('#b3a28b');
  const marble = mat('#fff3db', { map: surface('marble', 3, 17), roughness: .46 });
  const green = lit('#38f791', 2.45), warm = lit('#ffedc3', .85);
  tiles(s, 26, 140);
  floor(s, mat('#d6b87e', { map: surface('marble', 2, 32) }), 5.1, 108, .012);
  for (const x of [-4.4, 4.4, -10.9, 10.9]) floor(s, trim, .09, 135, .015, x);
  for (const x of [-12.57, 12.57]) {
    box(s, marble, x, 4.7, 0, .49, 9.4, 140);
    box(s, trim, x * .975, .22, 0, .2, .44, 140);
    box(s, gold, x * .973, 5.46, 0, .18, .085, 140);
    box(s, trim, x * .970, 6.23, 0, .22, .19, 140);
    for (let z = -64; z <= 65; z += 8) {
      box(s, pale, x * .956, 2.73, z, .49, 5.46, .75);
      box(s, gold, x * .947, 3.68, z, .18, .12, .69);
      box(s, warm, x * .935, 4.41, z, .072, .6, .27);
    }
  }
  for (const z of [-69.8, 69.8]) {
    box(s, marble, 0, 4.9, z, 25, 9.8, .42);
    box(s, gold, 0, 5.47, z * .995, 25, .1, .16);
  }
  box(s, pale, 0, 8.68, 0, 25, .46, 140);
  box(s, trim, 0, 8.38, 0, 12, .15, 140);
  for (const x of [-7.1, 7.1, -9.8, 9.8]) box(s, pale, x, 8.33, 0, .3, .5, 140);
  for (const x of [-6.9, 6.9]) {
    for (let z = -56; z <= 56; z += 6.2) {
      const a = arch(s, x, z, 6.22, 7.45, pale, gold).group;
      a.rotation.y = Math.PI / 2;
      box(a, trim, 0, 7.53, 0, 6.4, .22, .83);
      const columnZ = z + 3.11;
      solid(w, x, columnZ, .8, .76);
      for (const sx of [-1, 1]) box(s, gold, x, .19, z + sx * 3.11, .78, .11, .77);
    }
  }
  for (let z = -62; z < 65; z += 8.2) {
    box(s, trim, 0, 8.23, z, 24.6, .35, .32);
    for (const x of [-8.9, 0, 8.9]) {
      box(s, gold, x, 8.01, z, 2.73, .21, .74);
      box(s, warm, x, 7.888, z, 2.43, .055, .53);
    }
  }
  for (let z = -46; z < 48; z += 5.15) {
    if (Math.abs(z) < 4) continue;
    const bases = group(s, 0, 0, z);
    box(bases, trim, 0, .14, 0, .33, .28, 4.72);
    for (const dz of [-2.25, 2.25]) cyl(bases, gold, 0, .59, dz, .048, .061, .95, 9);
    beam(bases, gold, [0, 1.01, -2.32], [0, 1.01, 2.32], .04);
    solid(w, 0, z, .35, 4.7);
  }
  for (const z of [-61, 61]) {
    const lamp = new T.PointLight('#ffead1', 74, 15, 2);
    lamp.position.set(0, 5, z); s.add(lamp);
  }
  const shafa = rockEnclosure(w, 0, 62, 11), marwah = rockEnclosure(w, 0, -62, 39);
  const shafaSign = sign(s, 'Bukit Shafa', 'جَبَل الصَّفَا', 'TITIK MULAI SA’I', 0, 4.13, 65.9, 5.1, false);
  shafaSign.rotation.y = Math.PI;
  const marwahSign = sign(s, 'Bukit Marwah', 'جَبَل الْمَرْوَة', 'UJUNG LINTASAN SA’I', 0, 4.13, -65.9, 5.1, false);
  marker(w, 'safa', shafa.stones, 0, 2.35, 58.15); hit(w, 'safa', shafaSign); hit(w, 'safa', shafa.frame);
  marker(w, 'marwah', marwah.stones, 0, 2.35, -58.15); hit(w, 'marwah', marwahSign); hit(w, 'marwah', marwah.frame);
  const greenLights = group(s);
  for (const x of [-5.8, 5.8, -11.7, 11.7]) {
    box(greenLights, green, x, 7.84, 0, .15, .17, 27.5);
    for (const z of [-13.75, 13.75]) box(greenLights, green, x, 4.98, z, .16, 4.7, .14);
  }
  for (const z of [-13.75, 13.75]) {
    box(greenLights, green, 0, 7.66, z, 23.4, .20, .24);
    const light = new T.PointLight('#58ffa1', 95, 16, 2);
    light.position.set(0, 5.95, z); s.add(light);
  }
  for (const side of [-1, 1]) {
    const x = side * 12.22, z = -side * 12.65;
    const plaque = sign(s, 'Zona Lampu Hijau', 'الْمِيلَان الْأَخْضَرَان', 'LARI KECIL BAGI LAKI-LAKI', x, 2.3, z, 3.45, false);
    plaque.rotation.y = -side * Math.PI / 2;
    marker(w, 'raml', plaque, x - side * .4, 3.58, z);
  }
  hit(w, 'raml', greenLights);
  const zamzam = sign(s, 'Kisah Sa’i & Zamzam', 'زَمْزَم', 'IKHTIAR SITI HAJAR', 9.24, 2.11, 54.1, 3.65);
  zamzam.rotation.y = -.49;
  marker(w, 'zamzam', zamzam, 9.2, 3.5, 54.35);
  const station = group(s, 8.85, 0, -60.65);
  box(station, trim, 0, .57, 0, 2.28, 1.14, .88);
  box(station, pale, 0, 1.17, 0, 2.48, .13, 1.08);
  const scissors = mat('#adb9b9', { metalness: .8, roughness: .31 });
  for (const direction of [-1, 1]) {
    const ring = mesh(station, new T.TorusGeometry(.105, .027, 8, 19), scissors, direction * .111, 1.29, .19);
    ring.rotation.x = Math.PI / 2;
    const blade = box(station, scissors, direction * .054, 1.29, -.078, .057, .048, .38);
    blade.rotation.y = direction * .47;
  }
  sign(station, 'Area Tahallul', 'التَّحَلُّل', 'PANGKAS RAMBUT', 0, 2.12, 0, 2.75, false);
  solid(w, 8.85, -60.65, 2.4, 1.04);
  marker(w, 'tahallul', station, 8.85, 3.1, -60.3);
  let trips = 0, start = false, done = false, greenZone = false, atShafa = false;
  w.update = (_, { position, audio, notify }) => {
    const { x, z } = position;
    atShafa = z > 54.5 && Math.abs(x) < 9;
    greenZone = Math.abs(z) < 13.75 && Math.abs(x) < 11.7 && trips < 7;
    if (done || trips >= 7) return;
    if (start && Math.abs(x) < 9 && (trips % 2 === 0 ? z < -54.5 : z > 54.5)) {
      trips++;
      audio.play(trips === 7 ? 'complete' : 'stone');
      notify(trips === 7 ? 'Tujuh lintasan selesai. Dekati meja tahallul di sisi Marwah.' :
        'Lintasan ' + trips + '/7 selesai. Berbalik menuju ' + (trips % 2 ? 'Shafa' : 'Marwah') + '.');
    }
  };
  w.action = id => {
    if (id === 'safa') return { label: start ? 'Doa Shafa selesai' : 'Konfirmasi doa di Bukit Shafa', enabled: atShafa && !start,
      note: !atShafa && !start ? 'Mendekatlah ke Bukit Shafa untuk memulai.' : '',
      run: () => { start = true; } };
    if (id === 'tahallul') return { label: done ? 'Tahallul selesai' : 'Pangkas rambut secara simbolis', enabled: trips === 7 && !done,
      note: trips === 7 ? '' : 'Selesaikan tujuh lintasan dan tiba di Marwah.', run: () => { done = true; } };
    return null;
  };
  w.status = () => ({ steps: [['Doa di Bukit Shafa', start], ["Sa'i 7 Lintasan", trips === 7], ['Tahallul di Bukit Marwah', done]],
    counter: 'Lintasan ' + trips + '/7', voiceCheckpoint: trips,
    prayer: trips === 7 ? 'tahallul' : !start ? 'safa' : 'tawhid',
    hint: greenZone ? 'Zona hijau · Shift untuk mencoba lari kecil. Berjalan tetap dihitung.' : trips === 7 ? 'Tahallul berada di sisi kanan Bukit Marwah.' : start ? 'Tujuan berikutnya · Bukit ' + (trips % 2 === 0 ? 'Marwah' : 'Shafa') : 'Dekati penanda Shafa untuk memulai.',
    ready: done });
  w.finishView = { x: 0, y: 1.9, z: -62, radius: 9.1, height: 3.65, angle: 1.27 };
  w.preview = { x: 0, y: 1.42, z: 55, radius: 7, height: 4.2 };
  return w;
}
