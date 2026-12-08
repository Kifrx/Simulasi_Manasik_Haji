import * as T from 'three';
import { buildCharacter, characterKit } from '../utils/CharacterBuilder.js';
import { carpet, surface } from '../utils/ProceduralTextures.js';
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

function MiqatPlaneScene() {
  const w = world({ sky: '#3d82c7', haze: '#c4e1f7', fog: [35, 220], spawn: [0, 4.2], look: [0, -7.2], bounds: [-.66, .66, -6.1, 6.4] });
  w.customNPCs = true;
  const s = w.scene;
  w.sun.position.set(-28, 40, 12);
  const hull = mat('#eef2f5', { roughness: .52 }), panel = mat('#d9e1e6', { roughness: .62 });
  const carpetMat = mat('#17352e', { map: surface('sand', 4), roughness: .92 });
  const seatFab = mat('#1d4466', { roughness: .85 }), frame = mat('#333e47'), head = mat('#f7f4ec');
  const gold = mat('#c8a35d', { metalness: .42 }), cloth = mat('#fff9ed', { map: surface('cloth', 2) });
  const wingMat = mat('#dfe6ec', { metalness: .38, roughness: .42 }), accentMat = mat('#1b634b', { roughness: .45 });
  const glass = new T.MeshPhysicalMaterial({ color: '#d8f0ff', transparent: true, opacity: .18, roughness: .1, metalness: .1, side: T.DoubleSide, depthWrite: false });
  const cove = lit('#f2f8ff', 1.4), floorGlow = lit('#6df7be', .95);

  // Cabin floor & glowing emergency aisle strips
  floor(s, carpetMat, 3.8, 16.4, 0, 0, -.2);
  for (const sx of [-1, 1]) {
    box(s, floorGlow, sx * .62, .014, -.2, .025, .016, 14.8);
    // Lower fuselage wall & upper curved wall
    box(s, panel, sx * 1.9, .45, -.2, .12, .9, 16.4);
    box(s, hull, sx * 1.9, 2.02, -.2, .12, .72, 16.4);
    // Overhead luggage bins
    const bin = box(s, hull, sx * 1.28, 2.06, -.2, .96, .48, 14.8);
    bin.rotation.z = sx * .16;
    box(s, gold, sx * .82, 1.88, -.2, .035, .04, 14.8);
    // Ceiling cove lights
    box(s, cove, sx * .58, 2.44, -.2, .12, .04, 15.2);
    // Fuselage window ribs & oval-framed cabin windows
    for (let z = -6.6; z <= 6.8; z += 1.5) {
      box(s, hull, sx * 1.88, 1.32, z, .14, .88, .66);
      if (z < 6.5) {
        const wz = z + .75;
        box(s, frame, sx * 1.86, 1.0, wz, .1, .08, .86);
        box(s, frame, sx * 1.86, 1.66, wz, .1, .08, .86);
        const pane = mesh(s, new T.PlaneGeometry(.82, .62), glass, sx * 1.85, 1.33, wz);
        pane.rotation.y = sx * Math.PI / 2;
        pane.castShadow = false;
      }
    }
  }
  // Curved ceiling & front/rear bulkheads
  box(s, hull, 0, 2.54, -.2, 3.7, .12, 16.6);
  box(s, panel, 0, 1.28, -7.8, 3.9, 2.56, .16);
  box(s, panel, 0, 1.28, 7.6, 3.9, 2.56, .16);
  // Forward cockpit door & Miqat/Seatbelt indicator lights
  box(s, frame, -.95, 1.05, -7.68, .86, 2.04, .06);
  box(s, lit('#ffb94a', 1.7), -.28, 2.34, -7.66, .34, .11, .05);
  box(s, lit('#4cf59b', 1.7), .28, 2.34, -7.66, .34, .11, .05);

  // Warm cabin lighting
  for (const z of [-5.2, -.8, 3.8]) {
    const l = new T.PointLight('#f6f9ff', 5.6, 11, 1.6);
    l.position.set(0, 2.32, z);
    s.add(l);
  }

  // Airline seat rows (2+2) & seated pilgrim NPCs
  const kit = characterKit();
  const rows = [-4.4, -2.8, -1.2, .4, 2.0, 3.6, 5.2];
  let idx = 0;
  for (const [r, z] of rows.entries()) {
    for (const sx of [-1, 1]) {
      for (const offset of [.92, 1.48]) {
        const x = sx * offset;
        buildSeat(s, seatFab, frame, head, x, z, .48);
        const skipIhram = r === 0 && sx === 1 && offset === .92;
        const skipPlayer = r === 5 && sx === 1 && offset === .92;
        if (!skipIhram && !skipPlayer && (idx % 6 !== 5)) {
          seatPilgrim(s, kit, x, z + .05, idx, idx % 3 === 1, Math.PI);
        }
        idx++;
      }
    }
  }

  // Standing Cabin Crew / Pembimbing near forward galley
  const crew = buildCharacter(kit, { female: false, index: 0 });
  crew.root.position.set(-.45, 0, -6.5);
  crew.arms[1].rotation.x = -.65;
  crew.elbows[1].rotation.x = -.8;
  s.add(crew.root);

  // 1. Forward In-Flight Map & Pilot Announcement Screen
  const mapScreen = sign(s, 'Pengumuman Pilot', 'مِيقَات يَلَمْلَم · جَوًّا', 'SEJAJAR GARIS MIQAT UDARA', .25, 1.72, -7.66, 1.75, false);
  marker(w, 'plane-announcement', mapScreen, .25, 1.72, -7.1, { size: .6, reach: 7 });
  hit(w, 'plane-announcement', crew.root);

  // 2. Ihram Preparation Kit on forward-right seat/counter
  const kitProp = group(s, .92, .5, -4.4);
  for (let layer = 0; layer < 4; layer++) box(kitProp, cloth, 0, .05 + layer * .06, 0, .38, .055, .36);
  const ihramSign = sign(s, 'Persiapan Ihram', 'الْإِحْرَام', 'KAIN IHRAM KABIN', 1.76, 1.88, -4.4, 1.08, false);
  ihramSign.rotation.y = -Math.PI / 2;
  marker(w, 'plane-ihram', kitProp, .92, 1.24, -4.4, { size: .55, reach: 6 });
  hit(w, 'plane-ihram', ihramSign);

  // 3. Cabin Window overlooking wing & clouds (Muhadzah)
  const winSign = sign(s, 'Garis Miqat Udara', 'مُحَاذَاة الْمِيقَات', 'SEJAJAR DARI UDARA', -1.76, 1.88, .4, 1.08, false);
  winSign.rotation.y = Math.PI / 2;
  marker(w, 'plane-window', winSign, -1.48, 1.44, .4, { size: .55, reach: 6 });

  // 4. Player's Seat — Niat Ihram & Talbiyah
  const niatSign = sign(s, 'Niat & Talbiyah', 'لَبَّيْكَ اللَّهُمَّ حَجًّا', 'BERNIAT DI KURSI PESAWAT', 1.76, 1.88, 3.6, 1.15, false);
  niatSign.rotation.y = -Math.PI / 2;
  marker(w, 'plane-niat', niatSign, 1.12, 1.38, 3.6, { size: .58, reach: 6 });

  // Aircraft Wings & Jet Engines visible outside both sides
  for (const sx of [-1, 1]) {
    const wing = box(s, wingMat, sx * 9.5, .28, .8, 15.2, .16, 3.4);
    wing.rotation.y = -sx * .22;
    wing.castShadow = false;
    const tip = box(s, accentMat, sx * 16.7, .98, 2.4, .18, 1.5, 1.1);
    tip.rotation.z = -sx * .18;
    const engine = cyl(s, wingMat, sx * 5.8, -.15, -.7, .72, .66, 2.6, 14);
    engine.rotation.x = Math.PI / 2;
  }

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
  w.inspect = id => { if (id === 'plane-announcement') checked = true; };
  w.action = id => ({
    'plane-ihram': {
      label: clothReady ? 'Kain ihram sudah dipakai' : 'Kenakan kain ihram',
      enabled: checked && !clothReady,
      note: checked ? '' : 'Simak pengumuman pilot & layar peta miqat di depan kabin terlebih dahulu.',
      run: () => { clothReady = true; },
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
    location: 'Dalam Pesawat · Sejajar Miqat Yalamlam',
    steps: [
      ['Simak Pengumuman Pilot', checked],
      ['Pakai Kain Ihram', clothReady],
      ['Niat Haji Sejajar Miqat', intended],
      ['Baca Talbiyah di Kabin', recited],
    ],
    prayer: intended ? 'talbiyah' : 'intention',
    hint: !checked ? 'Maju ke bagian depan kabin dan tekan E pada layar Pengumuman Pilot.' :
      !clothReady ? 'Dekati perlengkapan kain ihram di sisi kanan depan, lalu tekan E.' :
      !recited ? 'Kembali ke kursi Anda di sisi kanan belakang untuk niat haji dan talbiyah.' : '',
    ready: recited,
  });
  w.preview = { x: 0, y: 1.5, z: 2, radius: 5, height: 1.8 };
  return w;
}

export function MiqatScene(_, options = {}) {
  if (options.miqatVariant === 'bus') return MiqatBusScene();
  if (options.miqatVariant === 'plane') return MiqatPlaneScene();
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
