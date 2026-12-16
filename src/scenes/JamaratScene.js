import * as THREE from 'three';
import { imageMaterial, random, surface } from '../utils/ProceduralTextures.js';
import {
  beam,
  box,
  cyl,
  floor,
  group,
  lit,
  marker,
  mat,
  mesh,
  ridges,
  sign,
  solid,
  tent,
  tentKit,
  tiles,
  world,
} from '../utils/PropBuilders.js';

// ============================================================================
// KONFIGURASI UTAMA JEMBATAN JAMARAT
// ============================================================================

const GRAVITY = 9.81;
const THROWS_REQUIRED = 7;

// Urutan resmi 3 tiang Jumrah dari pintu masuk jembatan (Z besar ke Z kecil)
const JUMRAH_STAGES = [
  { id: 'ula', name: 'Ula', arabic: 'الْجَمْرَة الصُّغْرَى', centerZ: 44 },
  { id: 'wustha', name: 'Wustha', arabic: 'الْجَمْرَة الْوُسْطَى', centerZ: -5 },
  { id: 'aqabah', name: 'Aqabah', arabic: 'جَمْرَة الْعَقَبَة', centerZ: -54 },
];

// Ukuran elips dinding batu Jumrah dan kolam penampung (Marma)
const MARMA_SIZE = {
  wallRadiusX: 4.35,
  wallRadiusZ: 0.72,
  basinRadiusX: 7.9,
  basinRadiusZ: 5.6,
};

// Area kotak kuning di depan tiap Jumrah sebagai posisi sah untuk melontar
const THROW_ZONE = {
  halfWidth: 3.9,
  zNear: 6.9,
  zFar: 8.6,
  margin: 0.2,
};

// Rumus elips: titik (x, z) berada di dalam elips jika (x/rx)^2 + (z/rz)^2 <= 1
function isInsideEllipse(x, z, radiusX, radiusZ) {
  return (x / radiusX) ** 2 + (z / radiusZ) ** 2 <= 1;
}

// Mengecek apakah posisi pemain berada di dalam kotak kuning di depan Jumrah tertentu
function isInsideThrowZone(x, z, centerZ) {
  const withinX = Math.abs(x) <= THROW_ZONE.halfWidth + THROW_ZONE.margin;
  const withinZ =
    z >= centerZ + THROW_ZONE.zNear - THROW_ZONE.margin &&
    z <= centerZ + THROW_ZONE.zFar + THROW_ZONE.margin;
  return withinX && withinZ;
}

// ============================================================================
// GEOMETRI ELIPS & MATERIAL
// ============================================================================

// Membentuk mesh cincin atau corong elips dari daftar profil ring: [rx, rz, tinggiY, koordinatV]
function createOvalBandGeometry(rings, segments = 64, faceInward = false) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (const [radiusX, radiusZ, y, v] of rings) {
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      positions.push(radiusX * Math.cos(angle), y, radiusZ * Math.sin(angle));
      uvs.push(i / segments, v);
    }
  }

  const stride = segments + 1;
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < segments; i++) {
      const topLeft = r * stride + i;
      const topRight = topLeft + 1;
      const bottomLeft = topLeft + stride;
      const bottomRight = bottomLeft + 1;

      if (faceInward) {
        indices.push(topLeft, topRight, bottomRight, topLeft, bottomRight, bottomLeft);
      } else {
        indices.push(topLeft, bottomRight, topRight, topLeft, bottomLeft, bottomRight);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Kumpulan material beton, batu Jumrah, pagar besi, dan atap jembatan
function createJamaratMaterials() {
  return {
    concrete: mat('#b5aea1'),
    rim: mat('#e9e2d2'),
    rails: mat('#82918c', { metalness: 0.47 }),
    stone: imageMaterial('tekstur/dinding-jamarat.jpg', {
      color: '#f4f1ea',
      repeatX: 6,
      repeatY: 2.5,
      roughness: 0.9,
      bumpScale: 0.14,
    }),
    marmaFunnel: imageMaterial('tekstur/beton-marma.jpg', {
      color: '#dcd5c6',
      repeatX: 8,
      repeatY: 1.4,
      roughness: 0.88,
      bumpScale: 0.06,
    }),
    marmaRim: imageMaterial('tekstur/beton-marma.jpg', {
      color: '#ebe4d6',
      repeatX: 10,
      repeatY: 0.45,
      roughness: 0.84,
      bumpScale: 0.05,
    }),
    marmaRib: imageMaterial('tekstur/beton-marma.jpg', {
      color: '#cfc8b9',
      repeatX: 1.2,
      repeatY: 0.6,
      roughness: 0.88,
      bumpScale: 0.05,
    }),
    bumper: mat('#e5ddd0', { map: surface('cloth', 6, 1), roughness: 0.9 }),
    strap: mat('#7a7366', { roughness: 0.85 }),
    pit: mat('#1d1d1b', { roughness: 1 }),
    roof: mat('#f5f1e8', { roughness: 0.75 }),
    beam: mat('#ded7ca', { roughness: 0.82 }),
    lamp: lit('#fff7e2', 0.95),
  };
}

// ============================================================================
// PEMBANGUNAN LINGKUNGAN 3D (LEMBAH MINA, JEMBATAN, EMBUN, & 3 JUMRAH)
// ============================================================================

// 1. Lantai dek jembatan + hamparan lembah Mina, bukit, dan ratusan tenda putih di bawah
function buildMinaValley(worldInstance, materials) {
  const scene = worldInstance.scene;
  const sandMat = mat('#e8dfc8', { map: surface('sand', 45) });

  // Dek jembatan tempat pemain berjalan
  box(scene, materials.concrete, 0, -0.92, 0, 40, 1.75, 180);
  tiles(scene, 39.4, 180);

  // Lembah pasir Mina & perbukitan di bawah jembatan
  floor(scene, sandMat, 315, 315, -12.4);
  ridges(scene, 117, 28, -14, 15);

  // Barisan tenda jemaah Mina di sisi kiri dan kanan bawah jembatan
  const kit = tentKit();
  for (const side of [-1, 1]) {
    for (let x = 30; x <= 72; x += 10) {
      for (let z = -95; z < 94; z += 11) {
        const staggerZ = z + (x % 3) * 2;
        tent(worldInstance, kit, side * x, staggerZ, { interior: false, scale: 0.76, y: -12.38 });
      }
    }
  }
}

// 2. Struktur samping jembatan bertingkat, pagar pengaman, tiang penyangga, dan atap lampu
function buildBridgeStructure(worldInstance, materials) {
  const scene = worldInstance.scene;

  for (const sideX of [-18.2, 18.2]) {
    // Balkon tingkat atas, tingkat bawah, dan pinggiran lantai
    box(scene, materials.concrete, sideX, 7.63, 0, 4.2, 0.59, 180);
    box(scene, materials.concrete, sideX, -6.7, 0, 4.2, 0.65, 180);
    box(scene, materials.rim, sideX * 0.968, 0.13, 0, 0.28, 0.26, 180);
    solid(worldInstance, sideX, 0, 0.28, 180);

    // Rel pagar horizontal di beberapa ketinggian tingkat jembatan
    for (const railY of [0.53, 1.28, 8.42, -5.64]) {
      beam(scene, materials.rails, [sideX, railY, -90], [sideX, railY, 90], 0.047);
    }

    // Tiang-tiang kecil pagar pengaman
    for (let z = -86; z <= 87; z += 4.7) {
      cyl(scene, materials.rails, sideX, 0.76, z, 0.042, 0.06, 1.2, 7);
      cyl(scene, materials.rails, sideX, 8.15, z, 0.044, 0.06, 1.02, 7);
    }

    // Kolom beton besar penyangga jembatan
    for (let z = -79; z < 85; z += 18) {
      box(scene, materials.concrete, sideX, -2.25, z, 1.27, 20, 1.62);
      solid(worldInstance, sideX, z, 1.27, 1.62);
    }
  }

  // Atap beton jembatan
  const roofSlab = box(scene, materials.roof, 0, 7.72, 0, 40.6, 0.36, 180);
  roofSlab.castShadow = false;

  // Balok melintang atap dan deretan lampu penerangan
  for (let z = -85; z <= 85; z += 10) {
    const crossBeam = box(scene, materials.beam, 0, 7.36, z, 39, 0.58, 0.85);
    crossBeam.castShadow = false;

    for (const lampX of [-11, 0, 11]) {
      // Jangan pasang lampu tengah tepat di lubang dinding tiang Jumrah
      const nearPillar = lampX === 0 && JUMRAH_STAGES.some(stage => Math.abs(stage.centerZ - z) < 4);
      if (nearPillar) continue;

      const lamp = box(scene, materials.lamp, lampX, 7.03, z, 4.9, 0.065, 0.36);
      lamp.castShadow = false;
    }
  }
}

// 3. Tiang penyemprot kabut air pendingin (misting poles) beserta animasi partikelnya
function buildMistingSystem(worldInstance, materials) {
  const scene = worldInstance.scene;
  const nozzleTips = [];

  for (const poleX of [-14.5, 14.5]) {
    for (let z = -70; z <= 80; z += 25) {
      const nozzleX = poleX * 0.94;
      cyl(scene, materials.rails, poleX, 2.27, z, 0.058, 0.1, 4.54, 8);
      beam(scene, materials.rails, [poleX, 4.45, z], [nozzleX, 4.45, z], 0.038);
      solid(worldInstance, poleX, z, 0.18, 0.18);
      nozzleTips.push([nozzleX, z]);
    }
  }

  // Setiap nozzle memancarkan 13 butir embun halus
  const rand = random(163);
  const particles = nozzleTips.flatMap(([x, z]) =>
    Array.from({ length: 13 }, () => ({ x, z, phase: rand(), spread: rand() })),
  );

  const mistPositions = new THREE.Float32BufferAttribute(new Float32Array(particles.length * 3), 3);
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', mistPositions);
  mistGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);

  const mistMat = new THREE.PointsMaterial({
    color: '#ebfcfa',
    size: 0.075,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  scene.add(new THREE.Points(mistGeo, mistMat));

  return function animateMist(time) {
    particles.forEach((p, index) => {
      const cycle = (p.phase + 0.53 * time) % 1;
      const px = p.x - Math.sign(p.x) * cycle * (1.4 + p.spread);
      const py = 4.45 - cycle * cycle * 1.8;
      const pz = p.z + (p.spread - 0.5) * cycle * 2;
      mistPositions.setXYZ(index, px, py, pz);
    });
    mistPositions.needsUpdate = true;
  };
}

// Membuat 5 geometri elips sekali saja untuk dipakai bersama oleh ketiga kolam Marma
function createSharedMarmaGeometries() {
  const { wallRadiusX, wallRadiusZ, basinRadiusX, basinRadiusZ } = MARMA_SIZE;

  return {
    outerWall: createOvalBandGeometry([
      [basinRadiusX, basinRadiusZ, 0, 0],
      [basinRadiusX, basinRadiusZ, 1.06, 1],
    ], 64, false),

    topRim: createOvalBandGeometry([
      [7.22, 4.94, 1.12, 0],
      [basinRadiusX + 0.06, basinRadiusZ + 0.06, 1.12, 1],
    ], 64, true),

    rimLip: createOvalBandGeometry([
      [basinRadiusX + 0.06, basinRadiusZ + 0.06, 1.04, 0],
      [basinRadiusX + 0.06, basinRadiusZ + 0.06, 1.12, 1],
    ], 64, false),

    innerFunnel: createOvalBandGeometry([
      [4.7, 1.12, 0.05, 0],
      [5.55, 2.38, 0.34, 0.34],
      [6.45, 3.74, 0.72, 0.68],
      [7.22, 4.94, 1.12, 1],
    ], 64, true),

    ceilingCollar: createOvalBandGeometry([
      [wallRadiusX + 0.15, wallRadiusZ + 0.15, 7.05, 0],
      [wallRadiusX + 1.55, wallRadiusZ + 1.25, 7.55, 1],
    ], 48, false),
  };
}

// Membuat indikator kotak garis kuning di lantai sebagai batas posisi sah melontar
function buildThrowZoneIndicator(parent) {
  const zoneGroup = group(parent);
  zoneGroup.userData.dynamic = true; // Warnanya berubah-ubah tiap frame, jangan digabung static batch

  const borderMat = new THREE.MeshStandardMaterial({
    color: '#f4c842',
    emissive: '#e0a91f',
    emissiveIntensity: 0.65,
    roughness: 0.45,
  });
  const fillMat = new THREE.MeshBasicMaterial({
    color: '#f6cf4c',
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });

  const midZ = (THROW_ZONE.zNear + THROW_ZONE.zFar) / 2;
  const depthZ = THROW_ZONE.zFar - THROW_ZONE.zNear;
  const widthX = THROW_ZONE.halfWidth * 2;

  // Lapisan lantai transparan di dalam kotak
  const fill = floor(zoneGroup, fillMat, widthX - 0.14, depthZ - 0.14, 0.012, 0, midZ);
  fill.receiveShadow = false;

  // Garis tepi depan & belakang
  for (const zEdge of [THROW_ZONE.zNear, THROW_ZONE.zFar]) {
    box(zoneGroup, borderMat, 0, 0.015, zEdge, widthX + 0.14, 0.024, 0.14).castShadow = false;
  }

  // Garis tepi kiri & kanan
  for (const xEdge of [-THROW_ZONE.halfWidth, THROW_ZONE.halfWidth]) {
    box(zoneGroup, borderMat, xEdge, 0.015, midZ, 0.14, 0.024, depthZ).castShadow = false;
  }

  // Patok kecil di keempat sudut kotak
  for (const xCorner of [-THROW_ZONE.halfWidth, THROW_ZONE.halfWidth]) {
    for (const zCorner of [THROW_ZONE.zNear, THROW_ZONE.zFar]) {
      const stud = cyl(zoneGroup, borderMat, xCorner, 0.14, zCorner, 0.06, 0.08, 0.28, 8);
      stud.castShadow = false;
    }
  }

  return { borderMat, fillMat };
}

// 4. Membangun ketiga stasiun Jumrah (Ula, Wustha, Aqabah): kolam Marma, dinding batu, gantry, dan zona lontar
function buildJumrahStations(worldInstance, materials) {
  const scene = worldInstance.scene;
  const marmaGeos = createSharedMarmaGeometries();
  const zoneIndicators = [];

  JUMRAH_STAGES.forEach((stage, index) => {
    const stationGroup = group(scene, 0, 0, stage.centerZ);
    const pillarGroup = group(stationGroup);

    // Dinding luar berbantalan & bibir beton Marma setinggi 1,12 m
    mesh(stationGroup, marmaGeos.outerWall, materials.bumper);
    mesh(stationGroup, marmaGeos.rimLip, materials.marmaRim);
    mesh(stationGroup, marmaGeos.topRim, materials.marmaRim);

    // 32 jahitan/sekat vertikal mengelilingi dinding luar elips
    for (let n = 0; n < 32; n++) {
      const angle = (n / 32) * Math.PI * 2;
      const sx = (MARMA_SIZE.basinRadiusX + 0.02) * Math.cos(angle);
      const sz = (MARMA_SIZE.basinRadiusZ + 0.02) * Math.sin(angle);
      const strap = box(stationGroup, materials.strap, sx, 0.53, sz, 0.045, 1.04, 0.045);
      strap.rotation.y = -angle;
    }

    // Corong cekung bagian dalam Marma & lubang dasar gelap
    mesh(stationGroup, marmaGeos.innerFunnel, materials.marmaFunnel);
    const pit = cyl(stationGroup, materials.pit, 0, 0.035, 0, 1, 1, 0.03, 48);
    pit.scale.set(4.85, 1, 1.28);
    pit.castShadow = false;

    // Sekat-sekat beton melintang di dalam cekungan Marma
    for (const ribX of [-3.1, -1.55, 0, 1.55, 3.1]) {
      const basinSpanZ = 4.94 * Math.sqrt(Math.max(0.08, 1 - (ribX / 7.22) ** 2));
      const wallEdgeZ = MARMA_SIZE.wallRadiusZ * Math.sqrt(Math.max(0, 1 - (ribX / MARMA_SIZE.wallRadiusX) ** 2));
      const ribDepth = Math.max(0.7, basinSpanZ - wallEdgeZ - 0.38);

      for (const side of [-1, 1]) {
        const ribZ = side * (wallEdgeZ + ribDepth * 0.5);
        const rib = box(stationGroup, materials.marmaRib, ribX, 0.42, ribZ, 0.24, 0.54, ribDepth);
        rib.rotation.x = -side * 0.14;
      }
    }

    // Sirip beton pemisah di ujung kiri dan kanan dinding Jumrah
    for (const side of [-1, 1]) {
      box(stationGroup, materials.marmaRib, side * 5.75, 0.44, 0, 2.75, 0.72, 0.22);
    }

    // Dinding batu monolith Jumrah yang menjulang sampai langit-langit
    const monolithWall = cyl(pillarGroup, materials.stone, 0, 3.8, 0, 1, 1, 7.55, 64);
    monolithWall.scale.set(MARMA_SIZE.wallRadiusX, 1, MARMA_SIZE.wallRadiusZ);
    mesh(stationGroup, marmaGeos.ceilingCollar, materials.rim);

    // Registrasi tabrakan elips agar pemain tidak bisa masuk ke dalam kolam Marma
    worldInstance.obstacles.push({
      x: 0,
      z: stage.centerZ,
      rx: MARMA_SIZE.basinRadiusX + 0.26,
      rz: MARMA_SIZE.basinRadiusZ + 0.26,
    });

    // Papan penunjuk jalur gantung (gantry) 14 meter di depan tiap Jumrah
    const gantryZ = stage.centerZ + 14;
    box(scene, materials.concrete, 0, 7.54, gantryZ, 37, 0.29, 0.42);
    for (const hangerX of [-2.28, 2.28]) {
      box(scene, materials.rails, hangerX, 7.29, gantryZ, 0.085, 0.39, 0.13);
    }
    sign(scene, 'Jumrah ' + stage.name, stage.arabic, 'JALUR LONTAR · ' + (index + 1), 0, 6.21, gantryZ, 5.4, false);

    // Zona berdiri garis kuning & penanda info [E]
    zoneIndicators.push(buildThrowZoneIndicator(stationGroup));
    marker(worldInstance, stage.id, pillarGroup, 0, 2.55, stage.centerZ + 1.15, { reach: 16 });
  });

  return zoneIndicators;
}

// ============================================================================
// FISIKA LONTARAN KERIKIL & LOGIKA MANASIK
// ============================================================================

// Cek apakah pemain wajib berdoa dulu (setelah selesai Jumrah Ula atau Wustha)
function isWaitingForPrayer(state) {
  return state.currentIndex > 0 && state.currentIndex < 3 && !state.prayed[state.currentIndex - 1];
}

// Mengubah warna kotak zona kuning sesuai kondisi: hijau (siap), kuning berkedip (aktif), redup (selesai/belum)
function updateZoneHighlights(zoneIndicators, state) {
  const pulseWave = Math.sin(state.pulseTime * 4.2);

  zoneIndicators.forEach((zone, index) => {
    const isCurrent = index === state.currentIndex && !isWaitingForPrayer(state);
    const isCompleted = index < state.currentIndex;

    if (isCurrent && state.playerInZone) {
      zone.borderMat.color.set('#6bf5b0');
      zone.borderMat.emissive.set('#28b872');
      zone.borderMat.emissiveIntensity = 0.85;
      zone.fillMat.color.set('#5ef2a8');
      zone.fillMat.opacity = 0.24;
    } else if (isCurrent) {
      zone.borderMat.color.set('#ffd64a');
      zone.borderMat.emissive.set('#e5a916');
      zone.borderMat.emissiveIntensity = 0.7 + 0.3 * pulseWave;
      zone.fillMat.color.set('#ffd447');
      zone.fillMat.opacity = 0.18 + 0.07 * pulseWave;
    } else if (isCompleted) {
      zone.borderMat.color.set('#5fa886');
      zone.borderMat.emissive.set('#1f5a3e');
      zone.borderMat.emissiveIntensity = 0.25;
      zone.fillMat.color.set('#58c491');
      zone.fillMat.opacity = 0.06;
    } else {
      zone.borderMat.color.set('#b89a4d');
      zone.borderMat.emissive.set('#6e551a');
      zone.borderMat.emissiveIntensity = 0.2;
      zone.fillMat.color.set('#d4b457');
      zone.fillMat.opacity = 0.05;
    }
  });
}

// Fisika parabola sederhana untuk kerikil latar yang dilontarkan NPC (tidak dihitung ke skor pemain)
function updateAmbientStones(ambientStones, dt) {
  for (let i = ambientStones.length - 1; i >= 0; i--) {
    const stone = ambientStones[i];
    const step = Math.min(dt, stone.remaining);

    stone.mesh.position.addScaledVector(stone.velocity, step);
    stone.mesh.position.y -= 0.5 * GRAVITY * step * step;
    stone.velocity.y -= GRAVITY * step;
    stone.remaining -= step;

    if (stone.remaining <= 0) {
      stone.mesh.removeFromParent();
      ambientStones.splice(i, 1);
    }
  }
}

// Memvalidasi posisi & arah bidikan pemain, lalu melontarkan satu kerikil
function handlePlayerThrow({ player, target, audio, voice, notify }, state, pebbleAssets) {
  if (state.currentIndex >= 3 || state.activeStones.length > 0) return;

  if (isWaitingForPrayer(state)) {
    const prevName = JUMRAH_STAGES[state.currentIndex - 1].name;
    notify('Tekan E pada Jumrah ' + prevName + ' untuk menyelesaikan langkah doa.', 'warning');
    return;
  }

  const currentStage = JUMRAH_STAGES[state.currentIndex];
  const cameraPos = player.camera.position;
  const lookDir = player.camera.getWorldDirection(new THREE.Vector3());

  // 1. Pastikan pemain berdiri di dalam kotak garis kuning di depan Jumrah aktif
  if (!isInsideThrowZone(cameraPos.x, cameraPos.z, currentStage.centerZ)) {
    const standingZoneIdx = JUMRAH_STAGES.findIndex(stage => isInsideThrowZone(cameraPos.x, cameraPos.z, stage.centerZ));
    const message = standingZoneIdx >= 0 && standingZoneIdx !== state.currentIndex
      ? 'Urutan saat ini adalah Jumrah ' + currentStage.name + '. Pindah ke area garis kuning di depan Jumrah ' + currentStage.name + '.'
      : 'Masuk ke dalam area garis kuning di depan Jumrah ' + currentStage.name + ' untuk bisa melontar.';

    notify(message, 'warning');
    return;
  }

  // 2. Pastikan pemain menghadap atau membidik ke arah dinding batu Jumrah aktif
  const isFacingPillar = -cameraPos.x * lookDir.x + (currentStage.centerZ - cameraPos.z) * lookDir.z > 0;
  const aimedIndex = JUMRAH_STAGES.findIndex(stage => stage.id === target?.id);
  if (!isFacingPillar && aimedIndex !== state.currentIndex) {
    notify('Arahkan bidikan ke dinding batu Jumrah ' + currentStage.name + '.', 'warning');
    return;
  }

  // 3. Buat kerikil di depan kamera dengan kecepatan awal melengkung ke atas
  const pebbleMesh = mesh(pebbleAssets.container, pebbleAssets.geometry, pebbleAssets.material);
  pebbleMesh.position.copy(cameraPos).addScaledVector(lookDir, 0.39);

  const velocity = lookDir.clone().multiplyScalar(10.8);
  velocity.y += 3.55;

  state.activeStones.push({
    mesh: pebbleMesh,
    velocity,
    targetIndex: state.currentIndex,
    bounced: false,
    age: 0,
  });

  audio.play('throw');
  voice?.replay();
  notify('Lontarkan satu kerikil sambil bertakbir.');
}

// Simulasi gerak parabola kerikil pemain, pantulan dinding batu elips, dan cek jatuh ke kolam Marma
function updatePlayerStones(dt, state, { audio, notify }) {
  const { activeStones } = state;

  for (let i = activeStones.length - 1; i >= 0; i--) {
    const pebble = activeStones[i];
    const pos = pebble.mesh.position;
    const centerZ = JUMRAH_STAGES[pebble.targetIndex].centerZ;

    // Bagi langkah waktu (sub-stepping <= 7ms) supaya kerikil tidak menembus dinding tipis
    const subSteps = Math.max(1, Math.ceil(dt / 0.007));
    const stepDt = dt / subSteps;
    let landed = false;

    for (let step = 0; step < subSteps && !landed; step++) {
      const prevX = pos.x;
      const prevZ = pos.z;

      pebble.age += stepDt;
      pebble.velocity.y -= GRAVITY * stepDt;
      pos.addScaledVector(pebble.velocity, stepDt);

      // Cek pantulan jika kerikil mengenai dinding batu elips Jumrah
      const hitWallHeight = pos.y > 0.08 && pos.y < 7.45;
      if (hitWallHeight && !pebble.bounced && isInsideEllipse(pos.x, pos.z - centerZ, MARMA_SIZE.wallRadiusX, MARMA_SIZE.wallRadiusZ)) {
        // Vektor normal permukaan elips: gradien dari (x/rx)^2 + (z/rz)^2
        const normal = new THREE.Vector3(
          prevX / MARMA_SIZE.wallRadiusX ** 2,
          0,
          (prevZ - centerZ) / MARMA_SIZE.wallRadiusZ ** 2,
        ).normalize();

        const inwardSpeed = pebble.velocity.dot(normal);
        if (inwardSpeed < 0) {
          pebble.velocity.addScaledVector(normal, -1.25 * inwardSpeed);
          pebble.velocity.y *= 0.52;
          pos.x = prevX;
          pos.z = prevZ;
          pebble.bounced = true;
          audio.play('stone');
        }
      }

      // Lanjut terbang selama belum menyentuh dasar kolam dan belum kedaluwarsa
      if (pos.y > 0.108 && pebble.age < 5) continue;

      landed = true;
      activeStones.splice(i, 1);

      // Validasi: apakah kerikil jatuh di dalam kolam elips Marma yang sedang aktif?
      const landedInsideBasin = isInsideEllipse(pos.x, pos.z - centerZ, MARMA_SIZE.basinRadiusX, MARMA_SIZE.basinRadiusZ);
      if (pebble.targetIndex === state.currentIndex && landedInsideBasin) {
        pos.y = 0.09;
        audio.play('stone');
        state.counts[state.currentIndex]++;

        const stageName = JUMRAH_STAGES[state.currentIndex].name;
        if (state.counts[state.currentIndex] === THROWS_REQUIRED) {
          state.currentIndex++;
          if (state.currentIndex < 3) {
            const nextName = JUMRAH_STAGES[state.currentIndex].name;
            audio.play('complete');
            notify('Jumrah ' + stageName + ' selesai. Menepi untuk berdoa, lalu lanjut ke ' + nextName + '.');
          }
        } else {
          notify('Kerikil masuk marma · ' + stageName + ' ' + state.counts[state.currentIndex] + '/' + THROWS_REQUIRED);
        }
      } else {
        pebble.mesh.removeFromParent();
        state.misses++;
        notify('Lontaran belum dihitung. Dekati garis kuningan dan arahkan bidikan ke dinding. Kerikil latihan diganti.', 'warning');
      }
    }
  }
}

// Aksi tombol di modal [E] untuk konfirmasi sunah berdoa setelah Ula & Wustha
function createJumrahAction(id, state) {
  const stageIndex = JUMRAH_STAGES.findIndex(stage => stage.id === id);
  // Sunah berdoa hanya setelah Ula (0) dan Wustha (1); setelah Aqabah (2) langsung berlalu
  if (stageIndex < 0 || stageIndex > 1) return null;

  return {
    label: state.prayed[stageIndex]
      ? 'Doa selesai'
      : 'Selesaikan doa setelah Jumrah ' + JUMRAH_STAGES[stageIndex].name,
    enabled: isWaitingForPrayer(state) && stageIndex === state.currentIndex - 1,
    note: 'Menepi menghadap kiblat untuk berdoa setelah tujuh lontaran.',
    run: () => {
      state.prayed[stageIndex] = true;
    },
  };
}

// Menyusun data progres, banner petunjuk, dan bacaan untuk HUD
function buildJamaratStatus(state) {
  const waitingPrayer = isWaitingForPrayer(state);
  const allDone = state.currentIndex === 3;
  const activeIdx = waitingPrayer ? state.currentIndex - 1 : Math.min(state.currentIndex, 2);
  const activeName = JUMRAH_STAGES[activeIdx].name;
  const currentCount = state.counts[activeIdx];

  let banner;
  if (allDone) {
    banner = {
      kicker: 'SELESAI · 3 JUMRAH',
      badge: '✓ Semua Lontaran Selesai',
      tone: 'ready',
      count: THROWS_REQUIRED,
      total: THROWS_REQUIRED,
      action: 'Alhamdulillah, lontaran Jumrah Ula, Wustha, dan Aqabah telah selesai.',
    };
  } else if (waitingPrayer) {
    banner = {
      kicker: 'JUMRAH ' + activeName.toUpperCase() + ' · JALUR ' + (activeIdx + 1) + '/3',
      badge: 'Sunah Berdoa',
      tone: 'pray',
      count: THROWS_REQUIRED,
      total: THROWS_REQUIRED,
      action: 'Bidik dinding Jumrah ' + activeName + ' lalu tekan E untuk berdoa.',
    };
  } else {
    banner = {
      kicker: 'JUMRAH ' + activeName.toUpperCase() + ' · JALUR ' + (activeIdx + 1) + '/3',
      badge: state.playerInZone ? '✓ Di Area Garis Kuning' : 'Masuk Area Garis Kuning',
      tone: state.playerInZone ? 'ready' : 'warn',
      count: currentCount,
      total: THROWS_REQUIRED,
      action: state.playerInZone
        ? 'Arahkan ke dinding batu Jumrah ' + activeName + ' lalu Klik Kiri untuk melontar.'
        : 'Berdiri di dalam kotak garis kuning di depan Jumrah ' + activeName + ' agar bisa melontar.',
    };
  }

  return {
    steps: [
      ['Jumrah Ula (7x)', state.counts[0] === THROWS_REQUIRED],
      ['Doa Setelah Ula', state.prayed[0]],
      ['Jumrah Wustha (7x)', state.counts[1] === THROWS_REQUIRED],
      ['Doa Setelah Wustha', state.prayed[1]],
      ['Jumrah Aqabah (7x)', state.counts[2] === THROWS_REQUIRED],
    ],
    prayer: waitingPrayer ? 'mercy' : 'takbir',
    counter: allDone ? 'Selesai 7/7' : activeName + ' ' + currentCount + '/' + THROWS_REQUIRED,
    banner,
    ready: allDone,
    hint: banner.action,
    detail: state.misses ? 'Ulangan ' + state.misses : '',
  };
}

// ============================================================================
// FUNGSI UTAMA SCENE JAMARAT
// ============================================================================

export function JamaratScene() {
  const worldInstance = world({
    sky: '#b4d1d3',
    haze: '#e0c4a6',
    fog: [42, 185],
    spawn: [0, 69],
    look: [0, 45],
    bounds: [-18.6, 18.6, -89, 89],
  });

  worldInstance.sun.position.set(-42, 60, 22);
  worldInstance.jumrahCenters = JUMRAH_STAGES.map(stage => stage.centerZ);

  const materials = createJamaratMaterials();

  // 1. Bangun seluruh lingkungan 3D Jamarat
  buildMinaValley(worldInstance, materials);
  buildBridgeStructure(worldInstance, materials);
  worldInstance.ambient = buildMistingSystem(worldInstance, materials);

  const guideSign = sign(worldInstance.scene, 'Tata Cara Melontar', 'رَمْي الْجَمَرَات', 'ULA  ·  WUSTHA  ·  AQABAH', -5.8, 1.86, 65, 4);
  marker(worldInstance, 'jamarat-sign', guideSign, -5.8, 3, 65.2);

  const zoneIndicators = buildJumrahStations(worldInstance, materials);

  // 2. Siapkan aset kerikil & state permainan
  const pebbleAssets = {
    container: group(worldInstance.scene),
    geometry: new THREE.IcosahedronGeometry(0.073, 1),
    material: mat('#a28669', { flatShading: true }),
  };

  const state = {
    counts: [0, 0, 0],
    prayed: [false, false],
    currentIndex: 0,
    misses: 0,
    playerInZone: false,
    pulseTime: 0,
    activeStones: [],
    ambientStones: [],
  };

  // 3. Hubungkan callback NPC, aksi [E], lontaran [Klik Kiri], loop update, dan HUD
  worldInstance.throwAmbientStone = (handPos, centerZ) => {
    const duration = 0.85 + Math.random() * 0.25;
    const landingPos = new THREE.Vector3(handPos.x * 0.45, 0.11, centerZ + 2.4 + Math.random());
    const stoneMesh = mesh(pebbleAssets.container, pebbleAssets.geometry, pebbleAssets.material);
    stoneMesh.position.copy(handPos);

    // Hitung kecepatan awal parabola agar kerikil mendarat tepat di target dalam durasi tertentu
    const velocity = landingPos.sub(handPos).divideScalar(duration);
    velocity.y += 0.5 * GRAVITY * duration;

    state.ambientStones.push({ mesh: stoneMesh, velocity, remaining: duration });
  };

  worldInstance.action = id => createJumrahAction(id, state);
  worldInstance.shoot = context => handlePlayerThrow(context, state, pebbleAssets);

  worldInstance.update = (dt, { position, audio, notify }) => {
    state.pulseTime += dt;
    state.playerInZone =
      state.currentIndex < 3 &&
      !isWaitingForPrayer(state) &&
      isInsideThrowZone(position.x, position.z, JUMRAH_STAGES[state.currentIndex].centerZ);

    updateZoneHighlights(zoneIndicators, state);
    updateAmbientStones(state.ambientStones, dt);
    updatePlayerStones(dt, state, { audio, notify });
  };

  worldInstance.status = () => buildJamaratStatus(state);

  worldInstance.dispose = () => {
    pebbleAssets.geometry.dispose();
    pebbleAssets.material.dispose();
  };

  worldInstance.preview = { x: 0, y: 2.3, z: 44, radius: 15.5, height: 5.9 };
  return worldInstance;
}
