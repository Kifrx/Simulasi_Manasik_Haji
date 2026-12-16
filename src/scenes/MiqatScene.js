import * as T from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { buildCharacter, characterKit } from '../utils/CharacterBuilder.js';
import { carpet, imageMaterial, surface } from '../utils/ProceduralTextures.js';
import { arch, beam, box, cyl, floor, group, hit, lantern, lit, marker, mat, mesh, palm, ridges, rock, sign, solid, tiles, world } from '../utils/PropBuilders.js';

function seatPilgrim(parent, kit, x, z, index, female = false, yaw = Math.PI) {
  const c = buildCharacter(kit, { female, index });
  c.root.position.set(x, -.34, z);
  c.root.rotation.y = yaw;
  for (let side = 0; side < 2; side++) {
    c.legs[side].rotation.x = -Math.PI / 2;
    c.knees[side].rotation.x = Math.PI / 2;
    c.arms[side].rotation.x = -.42;
    c.elbows[side].rotation.x = -.78;
  }
  parent.add(c.root);
  return c;
}

function buildSeat(parent, fabric, frame, headrest, x, z, width = .48) {
  const g = group(parent, x, 0, z);
  box(g, frame, 0, .2, 0, width * .72, .4, .34);
  box(g, fabric, 0, .43, .02, width, .11, .46);
  const back = box(g, fabric, 0, .82, .22, width, .74, .11);
  back.rotation.x = .14;
  const cover = box(g, headrest, 0, 1.09, .24, width * .78, .22, .125);
  cover.rotation.x = .14;
  for (const sx of [-1, 1]) box(g, frame, sx * (width * .5 + .02), .58, .02, .045, .05, .42);
  return g;
}

function MiqatBusScene() {
  const w = world({ sky: '#8fc5d4', haze: '#ebd0a6', fog: [28, 130], spawn: [0, 3.6], look: [0, -6.5], bounds: [-.66, .66, -5.6, 6.2] });
  w.customNPCs = true;
  const s = w.scene;
  w.sun.position.set(-22, 34, 14);
  const body = mat('#213630'), wall = mat('#e7e1d1'), trim = mat('#364540');
  const seatFab = mat('#1d564c', { roughness: .88 }), frame = mat('#2c3335'), head = mat('#f5f1e6');
  const gold = mat('#c59f5b', { metalness: .45 }), cloth = mat('#fff9ed', { map: surface('cloth', 2) });
  const glass = new T.MeshPhysicalMaterial({ color: '#cbe8ec', transparent: true, opacity: .22, roughness: .12, metalness: .1, side: T.DoubleSide, depthWrite: false });
  const aisleStrip = lit('#f7d58b', 1.1), ceilLight = lit('#fff4db', 1.5);

  // Interior floor, platforms & ceiling
  floor(s, mat('#242b29', { map: surface('sand', 4), roughness: .9 }), 3.4, 15.2, 0, 0, -.1);
  for (const sx of [-1, 1]) {
    box(s, trim, sx * 1.15, .05, -.1, 1.1, .1, 14.8);
    box(s, aisleStrip, sx * .62, .018, -.1, .03, .02, 13.8);
    // Lower side walls & upper window header
    box(s, wall, sx * 1.72, .48, -.1, .1, .96, 15.2);
    box(s, wall, sx * 1.72, 2.26, -.1, .1, .42, 15.2);
    box(s, body, sx * 1.78, 1.24, -.1, .05, 2.48, 15.2);
    // Overhead luggage rack
    box(s, trim, sx * 1.24, 1.94, .2, .86, .06, 13.2);
    box(s, gold, sx * .82, 1.97, .2, .04, .1, 13.2);
    // Window pillars & tinted panes
    for (let z = -6.8; z <= 6.8; z += 1.7) {
      box(s, trim, sx * 1.69, 1.5, z, .1, 1.12, .14);
      if (z < 6.5) {
        const pane = mesh(s, new T.PlaneGeometry(1.56, 1.06), glass, sx * 1.67, 1.5, z + .85);
        pane.rotation.y = sx * Math.PI / 2;
        pane.castShadow = false;
      }
    }
    // Ceiling light strip
    box(s, ceilLight, sx * .44, 2.42, -.1, .1, .035, 13.6);
  }
  // Roof, back wall & front cabin
  box(s, wall, 0, 2.47, -.1, 3.55, .12, 15.4);
  box(s, wall, 0, 1.24, 7.5, 3.5, 2.48, .12);
  box(s, body, 0, .5, -7.65, 3.5, 1.0, .14);
  box(s, body, 0, 2.24, -7.65, 3.5, .48, .14);
  const windshield = mesh(s, new T.PlaneGeometry(3.34, 1.12), glass, 0, 1.54, -7.58);
  windshield.castShadow = false;
  // Dashboard & steering wheel
  box(s, frame, -.45, .86, -7.15, 2.1, .34, .75);
  const wheel = mesh(s, new T.TorusGeometry(.21, .025, 8, 18), frame, -1.02, 1.08, -6.78);
  wheel.rotation.x = .65;
  cyl(s, frame, -1.02, .94, -6.92, .035, .04, .34, 8).rotation.x = .65;

  // Interior cabin lights
  for (const z of [-4.6, -.6, 3.6]) {
    const l = new T.PointLight('#fff0d2', 5.2, 10, 1.7);
    l.position.set(0, 2.25, z);
    s.add(l);
  }

  // Seats & seated pilgrim NPCs
  const kit = characterKit();
  const seatRows = [-4.6, -2.9, -1.2, .5, 2.2, 3.9, 5.6];
  let idx = 0;
  for (const [r, z] of seatRows.entries()) {
    for (const sx of [-1, 1]) {
      for (const offset of [.86, 1.38]) {
        const x = sx * offset;
        buildSeat(s, seatFab, frame, head, x, z, .46);
        // Leave row 3 right-inner seat for the Ihram bag, and row 5 right-inner for player's seat
        const skipBag = r === 3 && sx === 1 && offset === .86;
        const skipPlayer = r === 5 && sx === 1 && offset === .86;
        if (!skipBag && !skipPlayer && (idx % 5 !== 4)) {
          seatPilgrim(s, kit, x, z + .05, idx, idx % 3 === 1, Math.PI);
        }
        idx++;
      }
    }
  }
  // Driver seated at front-left
  buildSeat(s, frame, frame, head, -1.02, -6.35, .52);
  seatPilgrim(s, kit, -1.02, -6.3, 1, false, Math.PI);

  // Standing Pembimbing (Mutawwif) at front facing passengers
  const guide = buildCharacter(kit, { female: false, index: 2 });
  guide.root.position.set(.42, 0, -5.95);
  guide.arms[1].rotation.x = -.75;
  guide.elbows[1].rotation.x = -.85;
  s.add(guide.root);

  // Overhead front LCD screen (Arahan Pembimbing & Miqat)
  const frontScreen = sign(s, 'Arahan Pembimbing', 'مِيقَات مَكَانِي', 'PERSIAPAN IHRAM DI BUS', 0, 2.02, -6.82, 1.55, false);
  marker(w, 'bus-guide', guide.root, .42, 1.88, -5.95, { size: .58, reach: 7 });
  hit(w, 'bus-guide', frontScreen);

  // Folded Ihram cloth & travel bag on empty seat at (0.86, 0.5)
  const bag = group(s, .86, .5, .5);
  box(bag, mat('#2c4d66'), .16, .16, .04, .34, .28, .28);
  for (let layer = 0; layer < 3; layer++) box(bag, cloth, -.06, .06 + layer * .065, -.02, .34, .06, .34);
  marker(w, 'bus-bag', bag, .86, 1.18, .5, { size: .55, reach: 6 });

  // Window POI overlooking the highway Miqat sign
  const winPlaque = sign(s, 'Batas Miqat Darat', 'مِيقَات مَكَانِي', 'LIHAT PENANDA DI LUAR', -1.62, 1.86, -1.2, 1.1, false);
  winPlaque.rotation.y = Math.PI / 2;
  marker(w, 'bus-window', winPlaque, -1.35, 1.48, -1.2, { size: .55, reach: 6 });

  // Player's Niat & Talbiyah seat/speaker station
  const niatSign = sign(s, 'Niat & Talbiyah', 'لَبَّيْكَ اللَّهُمَّ حَجًّا', 'UCAPKAN DI BATAS MIQAT', 1.62, 1.86, 3.9, 1.15, false);
  niatSign.rotation.y = -Math.PI / 2;
  marker(w, 'bus-niat', niatSign, 1.15, 1.38, 3.9, { size: .58, reach: 6 });

  // Overhead luggage props
  const bagColors = ['#355269', '#5e3c32', '#2f5443', '#6e5a3b'];
  for (let i = 0; i < 8; i++) {
    const sx = i % 2 ? 1 : -1, z = -3.8 + i * 1.35;
    box(s, mat(bagColors[i % 4]), sx * 1.24, 2.09, z, .48, .24, .62);
  }

  // Exterior animated desert highway scrolling past the bus
  floor(s, mat('#e6cca0', { map: surface('sand', 45) }), 240, 240, -.95);
  floor(s, mat('#34393d', { roughness: .92 }), 11.5, 240, -.91);
  const scenery = group(s);
  scenery.userData.dynamic = true;
  const scrollItems = [];
  const dashMat = mat('#f5f0e2'), poleMat = mat('#7c8588'), rockMat = mat('#b69271', { flatShading: true });
  for (let i = 0; i < 16; i++) {
    const z0 = -80 + i * 10;
    const g = group(scenery, 0, 0, z0);
    // Highway lane dashes
    for (const dx of [-3.6, 3.6]) box(g, dashMat, dx, -.89, 0, .18, .02, 4.2);
    // Roadside poles, palms & desert boulders
    for (const sx of [-1, 1]) {
      cyl(g, poleMat, sx * 7.2, 2.2, 0, .08, .11, 6.2, 6);
      if (i % 2 === 0) palm(g, sx * (12 + (i % 3) * 4), 1.5, 6.5);
      if (i % 3 === 0) rock(g, rockMat, sx * (22 + (i % 4) * 5), 1.5, -2, 6, 4.5, 5, i + 11);
    }
    // Highway Miqat gantry sign every 80m
    if (i === 4 || i === 12) {
      for (const sx of [-1, 1]) box(g, poleMat, sx * 6.8, 2.8, 0, .35, 7.4, .35);
      box(g, poleMat, 0, 6.2, 0, 14, .4, .35);
      sign(g, 'Batas Miqat Makkah', 'بِدَايَة الْمِيقَات · مَكَّة', 'BERNIAT IHRAM DARI SINI', 0, 5.4, .28, 6.4, false);
    }
    scrollItems.push({ g, z0 });
  }
  w.ambient = t => {
    const shift = (t * 14) % 160;
    for (const item of scrollItems) {
      let z = item.z0 + shift;
      if (z > 80) z -= 160;
      item.g.position.z = z;
    }
  };

  let checked = false, clothReady = false, intended = false, recited = false;
  w.inspect = id => { if (id === 'bus-guide') checked = true; };
  w.action = id => ({
    'bus-bag': {
      label: clothReady ? 'Kain ihram sudah dipakai' : 'Siapkan & pakai kain ihram',
      enabled: checked && !clothReady,
      note: checked ? '' : 'Simak arahan pembimbing di bagian depan bus terlebih dahulu.',
      run: () => { clothReady = true; },
    },
    'bus-niat': {
      label: recited ? 'Niat dan talbiyah selesai' : intended ? 'Konfirmasi talbiyah' : 'Konfirmasi niat haji',
      enabled: clothReady && !recited,
      ihram: true,
      note: !clothReady ? 'Kenakan kain ihram dari tas di kabin bus terlebih dahulu.' : '',
      run: () => { if (intended) recited = true; else intended = true; },
    },
  }[id]);
  w.status = () => ({
    location: 'Dalam Bus · Jalur Miqat Menuju Makkah',
    steps: [
      ['Simak Arahan Pembimbing', checked],
      ['Pakai Kain Ihram', clothReady],
      ['Niat Haji di Batas Miqat', intended],
      ['Baca Talbiyah & Lanjut', recited],
    ],
    prayer: intended ? 'talbiyah' : 'intention',
    hint: !checked ? 'Maju ke bagian depan bus dan tekan E pada Pembimbing / layar depan.' :
      !clothReady ? 'Dekati tas & lipatan kain ihram di kursi kanan, lalu tekan E.' :
      !recited ? 'Dekati penanda Niat & Talbiyah di sisi kanan kabin untuk berniat ihram.' : '',
    ready: recited,
  });
  w.preview = { x: 0, y: 1.5, z: 2, radius: 5, height: 1.8 };
  return w;
}

async function loadPlaneModel(onProgress) {
  const base = import.meta.env.BASE_URL;
  const draco = new DRACOLoader().setDecoderPath(base + 'draco/').setWorkerLimit(2);
  const loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
  try {
    return await loader.loadAsync(base + 'models/airplane-interior.glb', event => {
      if (event.lengthComputable) onProgress?.(Math.round(event.loaded / event.total * 100));
    });
  } finally {
    draco.dispose();
  }
}

async function MiqatPlaneScene(onProgress) {
  const w = world({ sky: '#3d82c7', haze: '#c4e1f7', fog: [45, 240], spawn: [.88, 6.5], look: [.88, -10], bounds: [-2.05, 2.05, -12.6, 12.6] });
  w.customNPCs = true;
  const s = w.scene;
  w.sun.position.set(-28, 40, 12);

  const gltf = await loadPlaneModel(onProgress);
  const plane = gltf.scene;
  plane.userData.dynamic = true;
  plane.traverse(o => {
    if (/^fog$|^instance$|camera|light/i.test(o.name) || o.isCamera || o.isLight) o.visible = false;
    if (o.isMesh) {
      o.castShadow = o.receiveShadow = true;
      for (const m of [].concat(o.material || [])) {
        for (const v of Object.values(m)) if (v?.isTexture) v.anisotropy = 8;
      }
    }
  });
  // Align model: fuselage length along Z, cabin floor (y=5.0) at y=0, twin-aisle cabin
  plane.rotation.y = Math.PI / 2;
  plane.position.set(0.06, -5.0, -7.5);
  s.add(plane);
  plane.updateMatrixWorld(true);

  // Auto-generate exact collision boxes from cabin seat meshes (including InstancedMesh)
  const box3 = new T.Box3(), size = new T.Vector3(), center = new T.Vector3(), m4 = new T.Matrix4();
  const addSeatBox = b => {
    b.getSize(size);
    b.getCenter(center);
    if (b.min.y > .05 && b.min.y < 1.3 && b.max.y > .35 && b.max.y < 1.85 && size.x < 3 && size.z < 3) {
      solid(w, center.x, center.z, size.x, size.z);
    }
  };
  plane.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    if (o.isInstancedMesh) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m4);
        m4.premultiply(o.matrixWorld);
        box3.copy(o.geometry.boundingBox).applyMatrix4(m4);
        addSeatBox(box3);
      }
    } else {
      addSeatBox(box3.setFromObject(o));
    }
  });

  const cloth = mat('#fff9ed', { map: surface('cloth', 2) });

  // Warm cabin lighting along both aisles
  for (const z of [-11, -5.5, 0, 5.5, 11]) {
    for (const x of [-.88, .88]) {
      const l = new T.PointLight('#f6f9ff', 3.4, 11, 1.5);
      l.position.set(x, 2.25, z);
      s.add(l);
    }
  }

  const kit = characterKit();

  
  // Seated pilgrim NPCs & per-row seat collisions (free movement until bumping a seat)
// Konfigurasi posisi X kursi 2-3-2 (tinggal atur sesuai model kabin)
  const leftSeatsX = [-2.2, -1.7];       // 2 kursi kiri
  const centerSeatsX = [-0.25, 0, 0.25]; // 3 kursi tengah
  const rightSeatsX = [2.1, 2.7];        // 2 kursi kanan

  const seatXs = [...leftSeatsX, ...centerSeatsX, ...rightSeatsX];
  const zStart = -4.6; // baris paling depan
  const zEnd = 6.4;   // baris paling belakang
  const zStep = 1.25; // jarak antar baris (kecilkan = makin rapat, besarkan = makin renggang)

  let npcIdx = 0;
  for (let z = zStart; z <= zEnd; z += zStep) {
    solid(w, -1.95, z, 0.7, 0.35);
    solid(w, 0, z, 1.3, 0.35);
    solid(w, 1.95, z, 0.7, 0.35);

    for (const x of seatXs) {
      if (npcIdx % 2 !== 0) {
        seatPilgrim(s, kit, x, z, npcIdx, npcIdx % 3 === 1, 0);
      }
      npcIdx++;
    }
  }

  // Standing Cabin Crew / Pembimbing near forward galley (right aisle)
  const crew = buildCharacter(kit, { female: false, index: 0 });
  crew.root.position.set(1.5, 0, 9.2);
  crew.root.rotation.y = Math.PI;
  crew.arms[1].rotation.x = -.65;
  crew.elbows[1].rotation.x = -.8;
  crew.arms[0].rotation.x = -.65;
  crew.elbows[0].rotation.x = -.8;
  s.add(crew.root);

  // 1. Forward In-Flight Map & Pilot Announcement Screen
  // const mapScreen = sign(s, 'Pengumuman Pilot', 'مِيقَات يَلَمْلَم · جَوًّا', 'SEJAJAR GARIS MIQAT UDARA', .88, 1.88, -12.6, 1.45, false);
  // marker(w, 'plane-announcement', mapScreen, .88, 1.88, -12.1, { size: .55, reach: 7 });
  // hit(w, 'plane-announcement', crew.root);

  // 2. Ihram Preparation Kit on forward-right side
  const kitProp = group(s, 1.38, .72, -6.4);
  for (let layer = 0; layer < 4; layer++) box(kitProp, cloth, 0, .05 + layer * .06, 0, .38, .055, .36);
  const ihramSign = sign(s, 'Persiapan Ihram', 'الْإِحْرَام', 'KAIN IHRAM KABIN', 1.82, 1.82, -6.4, 1.05, false);
  ihramSign.rotation.y = -Math.PI / 2;
  marker(w, 'plane-ihram', kitProp, 1.38, 1.38, -6.4, { size: .52, reach: 6 });
  hit(w, 'plane-ihram', ihramSign);

  // 3. Cabin Window overlooking wing & clouds (Muhadzah)
  // const winSign = sign(s, 'Garis Miqat Udara', 'مُحَاذَاة الْمِيقَات', 'SEJAJAR DARI UDARA', 2.02, 1.72, -.5, 1.05, false);
  // winSign.rotation.y = -Math.PI / 2;
  // marker(w, 'plane-window', winSign, 1.68, 1.44, -.5, { size: .52, reach: 6 });

  // 4. Player's Seat — Niat Ihram & Talbiyah
  const niatSign = sign(s, 'Niat & Talbiyah', 'لَبَّيْكَ اللَّهُمَّ حَجًّا', 'BERNIAT DI KURSI PESAWAT', 1.82, 1.82, 5.2, 1.12, false);
  niatSign.rotation.y = -Math.PI / 2;
  marker(w, 'plane-niat', niatSign, 1.32, 1.38, 5.2, { size: .55, reach: 6 });

  // Animated 3D Clouds drifting smoothly outside
  const cloudGroup = group(s);
  cloudGroup.userData.dynamic = true;
  const cloudMat = mat('#ffffff', { roughness: 1 });
  const cloudGeo = new T.SphereGeometry(1, 8, 6);
  const clouds = [];
  for (let i = 0; i < 28; i++) {
    const sx = i % 2 ? 1 : -1;
    const z0 = -110 + i * 8.2;
    const x = sx * (12 + (i * 7 % 26));
    const y = -6 + (i * 5 % 14) - 4;
    const c = group(cloudGroup, x, y, z0);
    for (let j = 0; j < 4; j++) {
      const puff = mesh(c, cloudGeo, cloudMat, (j - 1.5) * 2.1, (j % 2) * .7, (j % 3 - 1) * 1.1);
      puff.scale.set(2.8 + (j % 2), 1.35 + (j % 2) * .4, 2.2);
      puff.castShadow = puff.receiveShadow = false;
    }
    clouds.push({ c, z0 });
  }
  w.ambient = t => {
    const shift = (t * 19) % 230;
    for (const item of clouds) {
      let z = item.z0 + shift;
      if (z > 115) z -= 230;
      item.c.position.z = z;
    }
  };

  let checked = false, clothReady = false, intended = false, recited = false;
  let time = 0, announcedBefore = false, ihramDoneAt = null, announcedMiqat = false;
  let announcement = null, disposed = false;
  const stopAnnouncement = () => {
    const a = announcement;
    announcement = null;
    if (!a) return;
    a.pause();
    a.currentTime = 0;
    a.removeAttribute('src');
    a.load();
  };
  const playAnnouncement = (file, onEnded) => {
    if (disposed) return;
    stopAnnouncement();
    const a = new window.Audio(import.meta.env.BASE_URL + 'audio/' + file);
    announcement = a;
    const finish = () => {
      if (announcement === a) announcement = null;
      if (!disposed) onEnded?.();
    };
    a.addEventListener('ended', finish, { once: true });
    a.play().catch(finish);
  };
  w.stopAudio = () => { disposed = true; stopAnnouncement(); };
  w.setAudioPaused = paused => {
    if (!announcement || disposed) return;
    if (paused) announcement.pause();
    else announcement.play().catch(() => {});
  };
  w.dispose = () => { disposed = true; stopAnnouncement(); };
  w.update = dt => {
    if (disposed) return;
    time += dt;
    if (!announcedBefore && time >= 6) {
      announcedBefore = true;
      playAnnouncement('Pilot_announce_before_miqat.mp3', () => { checked = true; });
    }
    if (ihramDoneAt !== null && !announcedMiqat && time - ihramDoneAt >= 5) {
      announcedMiqat = true;
      playAnnouncement('pilot_announce_miqat.mp3');
    }
  };
  w.inspect = id => { if (id === 'plane-announcement') checked = true; };
  w.action = id => ({
    'plane-ihram': {
      label: clothReady ? 'Kain ihram sudah dipakai' : 'Kenakan kain ihram',
      enabled: checked && !clothReady,
      note: checked ? '' : 'Simak pengumuman pilot & layar peta miqat di depan kabin terlebih dahulu.',
      run: () => { clothReady = true; ihramDoneAt = time; },
    },
    'plane-niat': {
      label: recited ? 'Niat dan talbiyah selesai' : intended ? 'Konfirmasi talbiyah' : 'Konfirmasi niat haji',
      enabled: clothReady && !recited,
      ihram: true,
      note: !clothReady ? 'Siapkan dan kenakan kain ihram terlebih dahulu sebelum berniat.' : '',
      run: () => { if (intended) recited = true; else intended = true; },
    },
  }[id]);
  w.status = () => ({
    location: 'Dalam Pesawat',
    steps: [
      ['Simak Pengumuman Pilot', checked],
      ['Pakai Kain Ihram', clothReady],
      ['Niat Haji Sejajar Miqat', intended],
      ['Baca Talbiyah di Kabin', recited],
    ],
    prayer: intended ? 'talbiyah' : 'intention',
    hint: !checked ? 'Dengarkan pengumuman pilot di kabin hingga selesai untuk melanjutkan.' :
      !clothReady ? 'Dekati perlengkapan kain ihram di sisi kiri belakang, lalu tekan E.' :
      !recited ? 'Kembali ke kursi Anda di sisi kiri depan untuk niat haji dan talbiyah.' : '',
    ready: recited,
  });
  w.preview = { x: 0, y: 1.5, z: 2, radius: 5, height: 1.8 };
  return w;
}

// ============================================================================
// MIQAT BIR ALI (DZULHULAIFAH) — PELATARAN MASJID MIQAT
// ============================================================================

const BIR_ALI_CONFIG = {
  sky: '#91c5ce',
  haze: '#ebc79e',
  spawn: [0, 20],
  look: [0, -5],
  bounds: [-28, 28, -29, 25],
  sunPosition: [-26, 32, 19],
  gateTriggerHalfWidth: 3.2,
  gateTriggerZ: -24.65,
};

// Kumpulan material yang dipakai berulang kali di pelataran Bir Ali
function createBirAliMaterials() {
  return {
    sandstone: mat('#d5ac7d'),
    limestone: mat('#f0d7b1'),
    border: mat('#a3714a'),
    timber: mat('#664a32'),
    gold: mat('#b78e56', { metalness: 0.35 }),
    blue: mat('#27666b'),
    cream: mat('#e9dec4'),
    cloth: mat('#fff9ed', { map: surface('cloth', 2) }),
    wall: imageMaterial('tekstur/tembok-miqat.jpg', {
      color: '#fff8ec',
      repeatX: 20,
      repeatY: 1,
      bumpScale: 0.09,
    }),
    wallBorder: imageMaterial('tekstur/tembok-miqat.jpg', {
      color: '#b27d53',
      repeatX: 20,
      repeatY: 0.08,
      offsetY: 0.02,
      bumpScale: 0.04,
    }),
    wallMerlon: imageMaterial('tekstur/tembok-miqat.jpg', {
      color: '#fff3df',
      repeatX: 0.36,
      repeatY: 0.32,
      offsetX: 0.04,
      offsetY: 0.02,
      bumpScale: 0.06,
    }),
  };
}

// 1. Lantai pelataran, jalur marmer tengah, gurun, dan perbukitan luar
function buildBirAliGround(scene) {
  const sandMat = mat('#fff2df', { map: surface('sand', 45) });
  const walkwayMat = mat('#fff0d5', { map: surface('marble', 2, 10) });

  floor(scene, sandMat, 250, 250, -0.06);
  ridges(scene, 97, 21, -2, 15);
  tiles(scene, 55, 51);
  floor(scene, walkwayMat, 5.5, 52, 0.008);
}

// 2. Tembok pembatas sisi kiri dan kanan pelataran beserta hiasan atasnya
function buildPerimeterWalls(worldInstance, materials) {
  const scene = worldInstance.scene;

  for (const wallX of [-27.6, 27.6]) {
    box(scene, materials.wall, wallX, 1.25, -2, 0.65, 2.5, 50);
    box(scene, materials.wallBorder, wallX, 2.49, -2, 0.83, 0.15, 50);
    solid(worldInstance, wallX, -2, 0.65, 50);

    // Ornamen puncak tembok (merlon) berjarak tiap 4 meter
    for (let z = -26; z <= 23; z += 4) {
      box(scene, materials.wallMerlon, wallX, 2.54, z, 0.92, 0.82, 0.9);
      solid(worldInstance, wallX, z, 1, 1);
    }
  }
}

// 3. Koridor lengkung (kolonade), lentera gantung, atap selasar, dan pohon kurma
function buildSideColonnades(worldInstance, materials) {
  const scene = worldInstance.scene;

  for (const sideX of [-19.6, 19.6]) {
    // Deretan lengkungan dan lentera sepanjang koridor
    for (let z = -21; z <= 17; z += 5.4) {
      const archObj = arch(scene, sideX, z, 5.45, 5.8, materials.limestone, materials.border).group;
      archObj.rotation.y = Math.PI / 2;

      solid(worldInstance, sideX, z - 2.72, 0.75, 0.6);
      lantern(scene, sideX, 3.73, z, 0.83, {}, 1.08);
    }

    // Atap & list selasar koridor
    box(scene, materials.sandstone, sideX, 5.75, -2, 5.6, 0.63, 43.4);
    box(scene, materials.border, sideX, 6.09, -2, 5.8, 0.18, 43.4);
    box(scene, materials.limestone, sideX, 5.23, -2, 1.2, 0.34, 43.4);

    // Pot dan pohon kurma di luar koridor
    const palmX = sideX * 1.08;
    for (let z = -19; z < 20; z += 9) {
      const palmHeight = 6 + (z + 20) / 13;
      box(scene, materials.sandstone, palmX, 0.3, z, 1.2, 0.62, 1.2);
      palm(scene, palmX, z, palmHeight);
      solid(worldInstance, palmX, z, 1.2, 1.2);
    }
  }
}

// 4. Dinding utara, Gerbang Keberangkatan Makkah, menara kembar, dan papan batas miqat
function buildDepartureGateAndSign(worldInstance, materials) {
  const scene = worldInstance.scene;

  // Lengkungan dinding sisi kiri dan kanan gerbang utama
  for (const archX of [-22, -15, -8, 8, 15, 22]) {
    arch(scene, archX, -24, 6.9, 7.5, materials.limestone, materials.border);
    box(scene, materials.sandstone, archX, 7.54, -24, 7.1, 0.67, 1.3);
    solid(worldInstance, archX + 3.45, -24, 0.6, 0.92);
  }

  // Gerbang utama di tengah (arah Makkah)
  const gateGroup = arch(scene, 0, -24, 7.2, 8.55, materials.limestone, materials.gold).group;
  box(gateGroup, materials.sandstone, 0, 8.45, 0, 9, 1.34, 1.55);
  box(gateGroup, materials.border, 0, 9.18, 0, 9.35, 0.22, 1.8);

  // Sepasang menara mengapit gerbang utama
  for (const towerX of [-4.28, 4.28]) {
    cyl(scene, materials.limestone, towerX, 5.4, -24, 0.59, 0.73, 10.8, 12);
    cyl(scene, materials.gold, towerX, 10.35, -24, 0.83, 0.83, 0.24, 12);
    cyl(scene, materials.blue, towerX, 11.25, -24, 0.12, 0.76, 1.72, 12);
    solid(worldInstance, towerX, -24, 1.4, 1.4);
  }

  sign(gateGroup, 'Keberangkatan Makkah', 'إلى مكة المكرمة', 'NIAT HAJI & TALBIYAH', 0, 6.15, 0.55, 5.2, false);
  marker(worldInstance, 'gate', gateGroup, 0, 2.28, -23);

  // Papan informasi Batas Miqat Makani di dekat pintu masuk pemain
  const miqatBoard = sign(scene, 'Batas Miqat Makani', 'مِيقَات ذُو الْحُلَيْفَة', 'DZULHULAIFAH · BIR ALI', 5.7, 2.0, 12, 4);
  marker(worldInstance, 'miqat', miqatBoard, 5.7, 3.28, 12.15);
  solid(worldInstance, 5.7, 12, 3.4, 0.27);
}

// 5. Air mancur tempat wudu di tengah pelataran beserta animasi percikan air
function buildWuduFountain(worldInstance, materials) {
  const scene = worldInstance.scene;
  const fountainGroup = group(scene, 0, 0, 1.5);
  const poolWaterMat = mat('#6eafb2', { roughness: 0.22, metalness: 0.3 });

  // Kolam bertingkat dan tiang pancuran
  cyl(fountainGroup, materials.border, 0, 0.12, 0, 3.05, 3.24, 0.24, 12);
  cyl(fountainGroup, materials.cream, 0, 0.38, 0, 2.74, 2.96, 0.36, 12);
  cyl(fountainGroup, poolWaterMat, 0, 0.61, 0, 2.55, 2.55, 0.08, 12);
  cyl(fountainGroup, materials.blue, 0, 0.81, 0, 0.53, 0.86, 0.52, 10);
  cyl(fountainGroup, materials.gold, 0, 1.2, 0, 0.56, 0.3, 0.28, 10);

  worldInstance.obstacles.push({ x: 0, z: 1.5, radius: 3.22 });
  sign(scene, 'Tempat Wudu', 'الْوُضُوء', 'JAGA KEBERSIHAN', 3.1, 1.23, 2, 1.7);

  // Partikel tetesan air (ditandai dynamic agar tidak digabung batchScenery)
  const waterGroup = group(fountainGroup);
  waterGroup.userData.dynamic = true;

  const dropletMat = mat('#97d8df');
  const droplets = [];
  for (let i = 0; i < 28; i++) {
    const dropletGeo = new T.SphereGeometry(0.028, 6, 4);
    droplets.push(mesh(waterGroup, dropletGeo, dropletMat));
  }

  // Fungsi animasi parabola sederhana untuk setiap tetesan air
  return function animateFountainWater(time) {
    droplets.forEach((droplet, index) => {
      const angle = index * 2.397;
      const cycle = (time * 0.73 + index * 0.087) % 1;
      const radius = 0.15 + 1.55 * cycle;
      const height = 1.37 + cycle * (1.85 - 2.64 * cycle);

      droplet.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
    });
  };
}

// 6. Paviliun persiapan ihram: meja kain ihram + model peraga laki-laki & perempuan
function buildIhramPavilion(worldInstance, materials) {
  const scene = worldInstance.scene;
  const pavilionX = -10.1;
  const pavilionZ = 5;
  const pavilion = group(scene, pavilionX, 0, pavilionZ);

  tiles(pavilion, 10.3, 9.3, 0, 0, 0.025);

  // Empat tiang sudut paviliun
  for (const px of [-4.5, 4.5]) {
    for (const pz of [-3.9, 3.9]) {
      box(pavilion, materials.sandstone, px, 1.93, pz, 0.38, 3.86, 0.38);
      box(pavilion, materials.border, px, 3.56, pz, 0.55, 0.29, 0.55);
      solid(worldInstance, pavilionX + px, pavilionZ + pz, 0.52, 0.52);
    }
  }

  // Kisi-kisi kayu dan atap paviliun
  for (let x = -4.75; x <= 4.8; x += 0.52) {
    beam(pavilion, materials.timber, [x, 3.86, -4.5], [x, 3.86, 4.5], 0.095);
  }
  box(pavilion, materials.limestone, 0, 4.03, 0, 10.2, 0.24, 9.4);
  box(pavilion, materials.gold, 0, 4.18, 0, 10.35, 0.11, 9.55);
  sign(pavilion, 'Persiapan Ihram', 'الْإِحْرَام', 'KAIN IHRAM', 0, 3.18, 4.35, 3.35, false);
  lantern(pavilion, 2.6, 3.15, 0, 1, {}, 0.44);

  // Meja kayu berisi tiga tumpukan kain ihram putih
  const table = group(pavilion, 0, 0, -0.8);
  box(table, materials.timber, 0, 0.92, 0, 3, 0.17, 1.55);
  for (const legX of [-1.25, 1.25]) {
    for (const legZ of [-0.6, 0.6]) {
      box(table, materials.timber, legX, 0.46, legZ, 0.17, 0.92, 0.17);
    }
  }
  for (const stackX of [-0.84, 0, 0.84]) {
    for (let layer = 0; layer < 4; layer++) {
      const layerY = 1.05 + layer * 0.084;
      const layerDepth = 1 - layer * 0.075;
      box(table, materials.cloth, stackX, layerY, 0, 0.67, 0.085, layerDepth);
    }
  }
  solid(worldInstance, pavilionX, pavilionZ - 0.8, 3, 1.55);
  marker(worldInstance, 'cloth', table, pavilionX, 1.95, 4.4);

  // Dua model peraga ketentuan pakaian ihram (laki-laki & perempuan)
  const kit = characterKit();
  const mannequins = [
    { id: 'ihram-men', female: false, index: 0, title: 'Ihram Laki-laki', subtitle: 'IZAR & RIDA', x: -12, z: 7.35 },
    { id: 'ihram-women', female: true, index: 1, title: 'Ihram Perempuan', subtitle: 'GAMIS & KHIMAR', x: -8.2, z: 7.35 },
  ];

  for (const mannequin of mannequins) {
    const { root } = buildCharacter(kit, { female: mannequin.female, index: mannequin.index });
    root.position.set(mannequin.x, 0.04, mannequin.z);
    scene.add(root);

    const labelBoard = sign(scene, mannequin.title, '', mannequin.subtitle, mannequin.x, 1.04, mannequin.z - 0.8, 1.72);
    solid(worldInstance, mannequin.x, mannequin.z, 0.64, 0.5);
    marker(worldInstance, mannequin.id, root, mannequin.x, 2.02, mannequin.z + 0.12);
    marker(worldInstance, mannequin.id, labelBoard, mannequin.x, 1.1, mannequin.z - 0.67, { size: 0.7 });
  }
}

// 7. Area karpet salat sunah ihram 2 rakaat di sisi kanan pelataran
function buildSunnahPrayerArea(worldInstance) {
  const prayerArea = group(worldInstance.scene, 9.85, 0, -8.8);
  const rugMat = mat('#fff', { map: carpet(true) });

  for (let row = 0; row < 3; row++) {
    for (let col = -2; col <= 2; col++) {
      floor(prayerArea, rugMat, 1.28, 2.15, 0.018, col * 1.41, row * 2.29);
    }
  }

  sign(prayerArea, 'Salat Sunah Ihram', 'صَلَاة سُنَّة', 'DUA RAKAAT', 0, 1.84, -0.8, 3.4);
  marker(worldInstance, 'prayer', prayerArea, 9.85, 2.85, -9.52);
}

// 8. Logika progres misi di Miqat Bir Ali (cek pakaian -> pakai ihram -> niat & talbiyah -> lewat gerbang)
function setupBirAliGameplay(worldInstance) {
  const progress = {
    checkedRules: false,
    clothReady: false,
    recitedNiat: false,
    recitedTalbiyah: false,
    passedGate: false,
  };

  // Menandai bahwa pemain sudah memeriksa salah satu model peraga pakaian ihram
  worldInstance.inspect = id => {
    if (id === 'ihram-men' || id === 'ihram-women') {
      progress.checkedRules = true;
    }
  };

  // Tahap selesai ketika pemain sudah bertalbiyah lalu berjalan melewati gerbang tengah
  worldInstance.update = (_dt, { position }) => {
    const isInsideGate =
      Math.abs(position.x) < BIR_ALI_CONFIG.gateTriggerHalfWidth &&
      position.z < BIR_ALI_CONFIG.gateTriggerZ;

    if (progress.recitedTalbiyah && !progress.passedGate && isInsideGate) {
      progress.passedGate = true;
    }
  };

  // Tombol aksi di dalam modal Kartu Keterangan [E]
  worldInstance.action = id => {
    if (id === 'cloth') {
      return {
        label: progress.clothReady ? 'Pakaian sudah disiapkan' : 'Pakai kain ihram',
        enabled: progress.checkedRules && !progress.clothReady,
        note: progress.checkedRules ? '' : 'Lihat ketentuan pakaian pada model peraga terlebih dahulu.',
        run: () => {
          progress.clothReady = true;
        },
      };
    }

    if (id === 'gate') {
      const label = progress.recitedTalbiyah
        ? 'Niat dan talbiyah selesai'
        : progress.recitedNiat
          ? 'Konfirmasi talbiyah'
          : 'Konfirmasi niat haji';

      const note = !progress.clothReady
        ? 'Siapkan pakaian di Meja Kain Ihram terlebih dahulu.'
        : progress.recitedTalbiyah
          ? 'Tutup kartu dan berjalanlah melewati gerbang.'
          : '';

      return {
        label,
        enabled: progress.clothReady && !progress.recitedTalbiyah,
        note,
        run: () => {
          if (progress.recitedNiat) {
            progress.recitedTalbiyah = true;
          } else {
            progress.recitedNiat = true;
          }
        },
      };
    }

    return undefined;
  };

  // Status yang dikirim ke HUD setiap frame (daftar langkah, bacaan doa, dan petunjuk)
  worldInstance.status = () => {
    let hint = '';
    if (!progress.checkedRules) {
      hint = 'Dekati salah satu model di paviliun. Tekan E untuk membaca ketentuan pakaian.';
    } else if (progress.recitedTalbiyah && !progress.passedGate) {
      hint = 'Berjalanlah melewati gerbang tengah.';
    }

    return {
      steps: [
        ['Cek Ketentuan Ihram', progress.checkedRules],
        ['Pakai Kain Ihram', progress.clothReady],
        ['Niat & Talbiyah', progress.recitedTalbiyah],
        ['Masuk Gerbang Makkah', progress.passedGate],
      ],
      prayer: progress.recitedNiat ? 'talbiyah' : 'intention',
      hint,
      ready: progress.passedGate,
    };
  };
}

// Fungsi utama perakit scene Miqat Bir Ali
function MiqatBirAliScene() {
  const worldInstance = world({
    sky: BIR_ALI_CONFIG.sky,
    haze: BIR_ALI_CONFIG.haze,
    spawn: BIR_ALI_CONFIG.spawn,
    look: BIR_ALI_CONFIG.look,
    bounds: BIR_ALI_CONFIG.bounds,
  });

  worldInstance.sun.position.set(...BIR_ALI_CONFIG.sunPosition);

  const materials = createBirAliMaterials();

  buildBirAliGround(worldInstance.scene);
  buildPerimeterWalls(worldInstance, materials);
  buildSideColonnades(worldInstance, materials);
  buildDepartureGateAndSign(worldInstance, materials);
  worldInstance.ambient = buildWuduFountain(worldInstance, materials);
  buildIhramPavilion(worldInstance, materials);
  buildSunnahPrayerArea(worldInstance);
  setupBirAliGameplay(worldInstance);

  worldInstance.preview = { x: 0, y: 2.2, z: -7, radius: 32, height: 12 };
  return worldInstance;
}

export function MiqatScene(onProgress, options = {}) {
  if (options.miqatVariant === 'bus') return MiqatBusScene();
  if (options.miqatVariant === 'plane') return MiqatPlaneScene(onProgress);
  return MiqatBirAliScene();
}
