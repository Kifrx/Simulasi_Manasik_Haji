import * as T from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { goldTrim } from '../utils/ProceduralTextures.js';
import { beam, box, floor, group, hit, lit, marker, mat, mesh, sign, solid, world } from '../utils/PropBuilders.js';

// Konstanta skala, koordinat pusat model Ka'bah, sudut awal tawaf, dan daftar doa tiap putaran
const modelScale = 1.73;
const sourceCenter = new T.Vector3(-.56, -10.14075, 42.10);
const base = import.meta.env.BASE_URL;
const startAngle = Math.PI * .75;
const turn = Math.PI * 2;
const quarter = Math.PI / 2;
const local = (x, y, z) => new T.Vector3(x, y, z).sub(sourceCenter).multiplyScalar(modelScale);
const tawafReadings = ['rabbana', 'tawhid', 'istighfar', 'mercy', 'praise', 'tasbih', 'rabbana'];

// Mengumpulkan nama objek dari GLTF, menyembunyikan fog/kamera/lampu bawaan Blender, dan mengaktifkan bayangan
function assetNames(gltf) {
  const names = new Map();
  gltf.scene.traverse(o => {
    const index = gltf.parser.associations.get(o)?.nodes;
    const name = gltf.parser.json.nodes[index]?.name ?? o.name;
    if (!names.has(name)) names.set(name, []);
    names.get(name).push(o);
    // Blender named the fog volume Cube.047 before export.
    if (name === 'Cube.047' || /^fog$|^instance$|camera|light/i.test(name) || o.isCamera || o.isLight) o.visible = false;
    if (o.isMesh) {
      const materials = [].concat(o.material);
      if (materials.every(m => /^fog$/i.test(m?.name))) o.visible = false;
      o.castShadow = o.receiveShadow = true;
      for (const material of materials) for (const v of Object.values(material)) if (v?.isTexture) v.anisotropy = 8;
    }
  });
  return names;
}

// Memuat model 3D Masjidil Haram (kaaba.glb) dengan kompresi Draco
async function loadMasjid(onProgress) {
  const draco = new DRACOLoader().setDecoderPath(base + 'draco/').setWorkerLimit(2);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  try {
    return await loader.loadAsync(base + 'models/kaaba.glb', event => {
      if (event.lengthComputable) onProgress?.(Math.round(event.loaded / event.total * 100));
    });
  } finally {
    draco.dispose();
  }
}

// Menempatkan serta menyesuaikan skala dan posisi model Ka'bah, Hajar Aswad, Maqam Ibrahim, dan ornamen Hijr Ismail
function placeModel(gltf, w) {
  const model = gltf.scene, objects = assetNames(gltf);
  model.userData.dynamic = true;
  w.scene.add(model);
  const first = name => objects.get(name)?.[0];
  if (gltf.animations.length) {
    const mixer = new T.AnimationMixer(model);
    for (const clip of gltf.animations) {
      const action = mixer.clipAction(clip).setLoop(T.LoopOnce, 1);
      action.clampWhenFinished = true; action.play();
    }
    mixer.update(Math.max(...gltf.animations.map(clip => clip.duration)) + .01);
  }
  const stone = first('Circle.001');
  if (stone) {
    stone.position.set(-3.54, -9.32, 45.065);
    stone.scale.multiplyScalar(.52);
  }
  const shrine = ['Cube.048', 'Cube.049', 'Cube.050'].map(first).filter(Boolean);
  if (shrine.length) {
    const altarOrigin = new T.Vector3(-.6701, -7.3865, 48.8121);
    const altarGround = new T.Vector3(-1.25, sourceCenter.y + .014, 49.11);
    for (const item of shrine) {
      item.position.sub(altarOrigin).multiplyScalar(1.76).add(altarGround);
      item.scale.multiplyScalar(1.76);
    }
  }
  model.updateMatrixWorld(true);
  for (const name of ['Plane.009', 'Plane.010', 'Plane.011', 'Plane.012', 'Plane.013', 'Plane.014']) {
    const ornament = first(name);
    if (!ornament) continue;
    // The exported end poses left these Hijr fittings suspended above the Mataf.
    const bottom = new T.Box3().setFromObject(ornament).min.y;
    ornament.position.y += sourceCenter.y + .03 - bottom;
  }
  model.scale.setScalar(modelScale);
  model.position.copy(sourceCenter).multiplyScalar(-modelScale);
  model.updateMatrixWorld(true);
  return { first, stone, shrine, hijr: objects.get('Cube.045') ?? [] };
}

// Membuat panah penunjuk arah putaran tawaf di lantai Mataf
function guideArrow(parent, material, a, radius, y) {
  const geometry = new T.Shape();
  geometry.moveTo(-.52, -.45); geometry.lineTo(-.19, -.45); geometry.lineTo(-.19, .18);
  geometry.lineTo(.77, .18); geometry.lineTo(.77, -.45); geometry.lineTo(1.45, 0);
  geometry.lineTo(.77, .45); geometry.lineTo(.77, .34); geometry.lineTo(-.52, .34); geometry.closePath();
  const object = mesh(parent, new T.ShapeGeometry(geometry), material, Math.cos(a) * radius, y, Math.sin(a) * radius);
  object.rotation.set(-Math.PI / 2, 0, Math.PI / 2 - a);
  object.castShadow = object.receiveShadow = false;
  return object;
}

// Pengaturan dunia Masjidil Haram (langit, kabut, arah matahari, dan batas area Mataf)
export async function TawafScene(onProgress) {
  const w = world({ sky: '#83bbc5', haze: '#eed2ac', fog: [73, 191], spawn: [-14.15, 14.15], look: [-4.8, 5.01], bounds: [-37, 37, -37, 38] });
  w.sun.position.set(-35, 58, 22);
  const s = w.scene;
  // Memuat model Ka'bah serta memasang pembatas tabrakan untuk Ka'bah, Hijr Ismail, dan Maqam Ibrahim
  const { first, stone, shrine, hijr } = placeModel(await loadMasjid(onProgress), w);
  const cloth = first('Cube.044'), door = first('Cube.040');
  const green = lit('#35e89a', 1.55), metal = mat('#d6ad62', { metalness: .62, roughness: .33 });
  const markerDist = 5.95;
  solid(w, 0, 0, 11.27, 11.25);
  const hijrBarrier = { x: 7.5, z: 0, rx: 6.2, rz: 6.1 };
  w.obstacles.push(hijrBarrier);
  const shrinePoint = local(-1.25, sourceCenter.y, 49.11);
  w.obstacles.push({ x: shrinePoint.x, z: shrinePoint.z, radius: .69 });

  // Garis lampu hijau penanda sejajar Hajar Aswad dan papan awal putaran tawaf
  const led = group(s);
  led.rotation.y = -startAngle;
  floor(led, green, 22.8, .135, .028, 19.08);
  for (const z of [-.23, .23]) floor(led, metal, 22.8, .025, .027, 19.08, z);
  const lamp = box(led, green, 29.9, .57, 0, .16, 1.12, .16);
  lamp.castShadow = false;
  const alignmentSign = sign(s, 'Awal Putaran Tawaf', 'بِدَايَة الطَّوَاف', 'KA’BAH DI SEBELAH KIRI  ·  7 PUTARAN', -20.7, 1.71, 21.5, 3.6);
  alignmentSign.rotation.y = -.67;
  hit(w, 'hajar', led); hit(w, 'hajar', alignmentSign);

  // Penanda info (POI) dan area bidik untuk Hajar Aswad, Pintu Ka'bah, Maqam Ibrahim, Hijr Ismail, Rukun Yamani, dan Kiswah
  const stonePoint = local(-3.54, -9.32, 45.065);
  marker(w, 'hajar', stone, stonePoint.x - .58, 1.72, stonePoint.z + .62);
  marker(w, 'hajar', null, -20.6, 3.02, 21.52);
  marker(w, 'door', door, -2.42, 2.93, markerDist);
  const doorTarget = w.targets.find(t => t.id === 'door');
  if (doorTarget) doorTarget.filter = x => x.point.z > 4.7 && x.point.x > -4.7 && x.point.x < 1.3;
  marker(w, 'maqam', null, shrinePoint.x, 2.18, shrinePoint.z + .95);
  for (const piece of shrine) hit(w, 'maqam', piece);
  marker(w, 'hijr', null, 13.42, 1.65, -.1);
  for (const wall of hijr) hit(w, 'hijr', wall);
  const yamani = [-5.88, -5.88];
  marker(w, 'yamani', null, yamani[0], 1.72, yamani[1]);
  const kiswahMarker = [4.9, 2.2, -6.08];
  marker(w, 'kiswah', null, ...kiswahMarker);
  for (const part of [cloth, door, first('Cube.042')].filter(Boolean)) {
    hit(w, 'yamani', part);
    w.targets.at(-1).filter = p => p.point.y < 3.4 && p.point.x < -3.6 && p.point.z < -3.6;
  }
  if (cloth) {
    hit(w, 'kiswah', cloth);
    w.targets.at(-1).filter = p => !(p.point.z > 4.7 && p.point.x < 1.3) && !(p.point.y < 3.4 && p.point.x < -3.6 && p.point.z < -3.6);
  }

  // The export contains the curtain and Hijr wall. The roof spout is added here.
  // Mizab (talang emas Ka'bah) di atas atap menghadap Hijr Ismail
  const mizab = group(s, 5.64, 12.94, 0);
  box(mizab, metal, .78, 0, 0, 1.74, .18, .42);
  for (const side of [-1, 1]) box(mizab, metal, .78, .118, side * .193, 1.71, .14, .075);
  box(mizab, mat('#5d462e', { map: goldTrim(), metalness: .4 }), 1.62, .02, 0, .03, .16, .2);
  beam(mizab, metal, [0, -.05, -.32], [0, -.05, .32], .05);
  hit(w, 'kiswah', mizab);

  // Deretan panah penunjuk arah putaran tawaf (berlawanan jarum jam) dengan animasi melayang
  const arrows = [];
  const arrowMat = new T.MeshBasicMaterial({ color: '#168566', transparent: true, opacity: .79, depthWrite: false });
  for (let i = 0; i < 16; i++) arrows.push(guideArrow(s, arrowMat, startAngle - (i + .44) * turn / 16, 17.4, .09));
  w.ambient = time => arrows.forEach((arrow, i) => { arrow.position.y = .105 + Math.sin(time * 1.8 - i * .51) * .055; });

  // Logika validasi 7 putaran tawaf (posisi sejajar Hajar Aswad, arah putaran, dan 4 pos pemeriksaan per putaran)
  let laps = 0, checkpoint = 0, progress = 0, previous = null, started = false, aligned = false, rakaat = 0, lastAngle = startAngle;
  w.update = (_, { position, audio, notify }) => {
    if (laps >= 7) return;
    const { x, z } = position, r = Math.hypot(x, z);
    const angle = Math.atan2(z, x);
    const relative = ((startAngle - angle) % turn + turn) % turn;
    lastAngle = relative;
    if (r > 32.8 || r < 7.13) {
      if (started) notify('Kembali ke jalur di luar Hijr Ismail dan mulai lagi dari garis hijau.', 'warning');
      previous = null; started = false; checkpoint = 0; progress = 0;
      return;
    }
    if (!started) {
      if (Math.min(relative, turn - relative) <= .10) {
        aligned = started = true; previous = relative > Math.PI ? relative - turn : relative;
        progress = previous; checkpoint = 0;
        notify('Tawaf dimulai. Ikuti panah dengan Ka’bah di sebelah kiri.');
      }
      return;
    }
    const delta = ((relative - previous + Math.PI + turn) % turn) - Math.PI;
    previous = relative;
    progress += delta;
    if (progress < -.46 || progress < checkpoint * quarter - .65) {
      started = false; checkpoint = 0;
      notify('Arah putaran terbalik. Kembali ke garis hijau dengan Ka’bah di kiri.', 'warning');
      return;
    }
    if (progress < (checkpoint + 1) * quarter) return;
    checkpoint++;
    if (checkpoint < 4) return;
    laps++; checkpoint = 0; progress -= turn;
    audio.play(laps === 7 ? 'complete' : 'stone');
    notify(laps === 7 ? 'Tujuh putaran selesai. Dekati Maqam Ibrahim untuk membaca panduan salat.' : 'Putaran ' + laps + '/7 selesai. Teruskan tawaf.');
  };

  // Logika aksi salat sunah dua rakaat di Maqam Ibrahim setelah 7 putaran tawaf selesai
  w.action = id => {
    if (id !== 'maqam') return null;
    const labels = ['Selesaikan rakaat pertama', 'Selesaikan rakaat kedua', 'Panduan salat selesai'];
    const instructions = [
      'Rakaat pertama. Niat dalam hati, lalu baca Al-Fatihah dan surat Al-Kafirun sebelum rukuk.',
      'Rakaat kedua. Baca Al-Fatihah dan surat Al-Ikhlas, lalu akhiri salat dengan salam.',
      'Kedua rakaat telah disimulasikan.',
    ];
    return { label: labels[rakaat], enabled: laps === 7 && rakaat < 2, repeat: true, sound: 'card',
      note: laps < 7 ? 'Selesaikan tujuh putaran sebelum mengikuti panduan salat.' : instructions[rakaat], run: () => { rakaat++; } };
  };

  // Status progres tawaf, bacaan doa aktif, petunjuk HUD, dan posisi kamera preview
  w.status = () => ({
    steps: [['Sejajar Hajar Aswad', aligned], ['Tawaf 7 Putaran', laps === 7], ['Salat Sunah Maqam Ibrahim', rakaat === 2]],
    counter: 'Putaran ' + laps + '/7', voiceCheckpoint: laps,
    prayer: laps >= 7 ? 'praise' : !started ? 'rabbana' : lastAngle > 5.07 ? 'rabbana' : tawafReadings[laps],
    hint: laps === 7 ? 'Dekati Maqam Ibrahim untuk panduan salat dua rakaat.' : started ? 'Putaran ' + (laps + 1) + '/7 · Pos pemeriksaan ' + checkpoint + '/4. Bacaan merupakan pilihan doa.' : 'Sejajarkan diri dengan garis hijau. Ikuti panah dengan Ka’bah di kiri.',
    ready: rakaat === 2 });
  w.preview = { x: -1.4, y: 5.55, z: 0, radius: 26.5, height: 10.1, angle: 2.02, hero: true };
  return w;
}
