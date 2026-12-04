# AGENTS.md — 3D Educational Hajj Simulation Game (Three.js FPS)

## 1. Project Overview

Build an immersive, detail-rich **3D First-Person (FPS) Educational Hajj Simulation Game** ("Simulasi Manasik Haji 3D") using **Vite**, **Vanilla JavaScript (ES Modules)**, and **Three.js**.

- **Core Philosophy (Explore, See Inside, & Learn):**
  - Do NOT build empty, minimal, or closed-box environments. Players must be able to walk inside open tents, inspect detailed architectural landmarks up close, and view rich historical/fiqh explanations ("Kartu Keterangan") for every important object in every stage.
- **Language:** All in-game UI, menus, landmark descriptions, historical notes, and instructions must be written in clear, natural **Bahasa Indonesia**, paired with **Arabic script + Latin transliteration + Indonesian meaning** for all prayers (_doa_), _talbiyah_, and _takbir_.

---

## 2. Tech Stack & Project Structure

- **Build Tool:** Vite (`vanilla` template), Node.js.
- **3D Engine:** `three` (latest stable) with built-in addons:
  - `three/addons/controls/PointerLockControls.js`
  - `three/addons/loaders/GLTFLoader.js`
  - `three/addons/loaders/DRACOLoader.js`
- **Modular Directory Layout (`src/`):**
  - `src/main.js` — Renderer setup (shadows, ACESFilmicToneMapping, SRGBColorSpace), main loop, state & stage switching.
  - `src/core/PlayerController.js` — FPS movement (`WASD` / Arrows, `Shift` to jog), `PointerLockControls`, eye height `y = 1.65m`, lightweight cylinder/AABB collision, and dual center-screen `Raycaster` (detecting both 3D landmarks and floating Info Hotspots).
  - `src/core/SceneManager.js` — Clean lifecycle management (`init`, `update`, `dispose`) to free geometries, materials, and textures when switching stages.
  - `src/scenes/` — 6 stage builders (`MiqatScene.js`, `ArafahScene.js`, `MuzdalifahScene.js`, `JamaratScene.js`, `TawafScene.js`, `SaiScene.js`).
  - `src/data/manasikContent.js` — Comprehensive encyclopedia database of every landmark, historical background, fiqh ruling (_Rukun / Wajib / Sunnah_), etiquette (_adab_), and prayer texts in Bahasa Indonesia.
  - `src/ui/HUDManager.js` — Crosshair, look-at tooltip, interactive **Kartu Keterangan Modal** (`[E]`), stage objective tracker, **Buku Panduan / Ensiklopedia Terbuka (`[J]`)**, stage selector, and credits modal.
  - `src/utils/ProceduralTextures.js` — HTML5 `<canvas>` (`CanvasTexture`) generators for patterned marble tiles, woven prayer rugs/carpets, rocky stone bump/color textures, sand/gravel ground, Kiswah-style gold calligraphy trims, and green directional signboards.
  - `src/utils/PropBuilders.js` — Reusable composite 3D builders (enterable pilgrim tents with interior carpets & lanterns, layered rocky hills, palm trees, arched colonnades, glass-railed rock enclosures, and glowing info hotspot markers).

---

## 3. Existing `kaaba.glb` Asset Pipeline & Visual Preservation

The user already exported the Masjid al-Haram 3D model from Blender as a `.glb` file in the project workspace.

1. **Locate & Optimize:**
   - Find the existing Ka'bah `.glb` file (`kaaba.glb` or `kaaba_mentah.glb`) and ensure the optimized version is saved at `public/models/kaaba.glb`.
   - If larger than `40 MB`, compress it using:
     `npx @gltf-transform/cli optimize <input.glb> public/models/kaaba.glb --texture-size 1024 --simplify false`
   - Copy `node_modules/three/examples/jsm/libs/draco/` to `public/draco/` and configure `DRACOLoader`.
2. **Selective Cleanup (Keep Architectural Details Intact):**
   - When loading `kaaba.glb` in `TawafScene.js`, ONLY hide blocking atmosphere volumes (`fog`) and embedded Blender cameras/lights (`obj.visible = false` if `name` matches `/^fog$|^instance$|camera|light/i`).
   - **Preserve all architectural sub-meshes** (Ka'bah walls, Kiswah textures, golden door, _Hijr Ismail_ semi-circular wall, _Maqam Ibrahim_ brass/glass shrine, _Hajar Aswad_ corner, colonnade arches, and minarets) with `castShadow = true` and `receiveShadow = true`.
   - Normalize model scale and vertical offset so the Mataf marble floor sits accurately at `y = 0` relative to the `1.65m` player eye height.
3. **Attribution:** Include a **Credits / Lisensi Aset** modal crediting the Masjid al-Haram 3D model under **Creative Commons Attribution (CC-BY)**.

---

## 4. Interactive Inspection & "Kartu Keterangan" System (Mandatory)

Players must be able to inspect objects and read detailed explanations in every scene, independent of linear quest steps:

1. **Visual Hotspot Markers (`InfoHotspot`):**
   - Place subtle, glowing emerald-and-gold floating **`(i)` Info Markers** with vertical light beams slightly above or beside key landmarks so players immediately spot points of interest from afar.
2. **Direct Landmark Raycasting:**
   - Both the floating `(i)` marker AND the actual 3D landmark mesh (within `6 meters`) respond to the center crosshair.
   - Hovering displays a clean bottom prompt: **`[E] Lihat Keterangan: <Nama Objek>`**.
3. **Kartu Keterangan Modal (`[E]`):**
   - Pressing `[E]` smoothly unlocks the cursor and opens a well-formatted Indonesian educational card containing:
     - **Judul & Badge Hukum:** e.g., `Hajar Aswad` — `[Sunnah Muakkadah • Titik Awal Tawaf]`.
     - **Deskripsi & Sejarah Singkat:** 2–3 informative paragraphs explaining what the object is, its visual features, and its historical/religious significance.
     - **Tata Cara & Adab Jemaah:** Bullet points explaining what pilgrims do at this exact spot.
     - **Bacaan Doa / Zikir:** Styled box with **Arabic script**, **Latin transliteration**, and **Indonesian translation** (plus a Web Audio gentle tone or copy/read helper).
     - **Tombol Tutup (`[E]` / `[ESC]` / Klik Lanjut):** Resumes FPS pointer lock seamlessly.
4. **Ensiklopedia Manasik (`[J]` Key):**
   - Pressing `[J]` opens a pocket guide listing all landmarks across the 6 stages, showing which ones the player has inspected (`Keterangan Dilihat: X / 24`) and allowing them to re-read any discovered explanation anytime.

---

## 5. Detailed Scene Specifications & Mandatory Inspectable POIs

Build all 6 sequential stages with rich composite 3D geometry (no flat single-color boxes) and enterable interiors where applicable:

### Stage 1: Miqat & Niat Ihram (`MiqatScene.js`)

- **Visual Details:** Open-air Miqat mosque courtyard (inspired by Masjid Dzulhulaifah / Bir Ali) with arched colonnades, tiled ablution (_wudhu_) fountain area, open-sided Ihram preparation pavilion containing folded white Ihram cloth tables, palm trees, desert perimeter walls, and warm morning sunlight.
- **Inspectable POIs (Min. 4):**
  1. `Batas Miqat Makani` (Explanation of Miqat boundaries & rules).
  2. `Meja Kain Ihram` (Interactive: equips Ihram state + explains 2-piece unstitched white cloth rules for men & covered dress for women).
  3. `Area Shalat Sunnah Ihram` (Explanation of 2-rakaat sunnah prayer before Niat).
  4. `Gerbang Keberangkatan Makkah` (Interactive: recites _Niat Haji_ & _Talbiyah_ to unlock Stage 2).

### Stage 2: Wukuf di Padang Arafah (`ArafahScene.js`)

- **Visual Details:** Expansive golden-sand desert valley (`300m x 300m`) surrounded by rocky desert ridges. Build **enterable white pilgrim tents** (open front flaps, internal support poles, patterned red/green woven carpets on the floor, hanging warm lanterns, and water coolers inside so players can walk right in). Include **Jabal Rahmah** (layered rocky hill with walkable stone steps leading up to the iconic white concrete pillar/obelisk at the summit).
- **Inspectable POIs (Min. 4):**
  1. `Tenda Jemaah Arafah (Interior)` (Walk inside to inspect; explains Wukuf time from Zawal until Maghrib on 9 Dzulhijjah).
  2. `Jabal Rahmah & Tugu Puncak` (Historical significance of Prophet Adam & Hawa and Prophet Muhammad's Farewell Sermon / _Khutbah Wada'_).
  3. `Papan Batas Tanah Haram / Arafah` (Explains why stepping outside Arafah boundary invalidates Wukuf).
  4. `Mimbar & Titik Doa Wukuf` (Interactive: completes guided Wukuf reflection & _Doa Wukuf_ to advance).

### Stage 3: Mabit di Muzdalifah (`MuzdalifahScene.js`)

- **Visual Details:** Atmospheric starry night desert (`#091024` sky, crescent moon, cool silver directional moonlight, warm camp lanterns) with gravelly terrain, low stone resting areas, and scattered 3D pebble clusters.
- **Inspectable POIs (Min. 4 + Gameplay):**
  1. `Area Mabit Terbuka Muzdalifah` (Explains overnight stay after sunset from Arafah and _Jamak Qashar_ Maghrib-Isya prayer).
  2. `Tumpukan Kerikil Jamarat` (Interactive collection: aim & press `[E]`/Click to gather **21 pebbles**; explains recommended pebble size—like a chickpea/hazelnut—and why washing/oversized stones aren't required).
  3. `Lampu Penunjuk Arah Mina` (Explains departure toward Mina after Fajr/midnight).
  4. `Pos Edukasi Persiapan Hari Nahr` (Explains the 4 rituals of 10 Dzulhijjah: Aqabah throw, Hadyu sacrifice, Tahallul, Tawaf Ifadah).

### Stage 4: Lempar Jumrah di Kompleks Jamarat, Mina (`JamaratScene.js`)

- **Visual Details:** Detailed modern multi-tier Jamarat concrete bridge corridor (`180m` long) with open skylight ventilation shafts, misting water poles, green overhead Arabic/Indonesian directional gantries, side safety railings overlooking an exterior valley filled with **rows of white Mina tents and rugged hills**, and **3 sequential elliptical stone pillars** inside oval marble collection basins (_Marma_):
  1. **Jumrah Ula** (_Sughra_)
  2. **Jumrah Wustha**
  3. **Jumrah Aqabah** (_Kubra_)
- **Gameplay & Inspectable POIs (Min. 4):**
  - Parabolic pebble throwing (`Left Click`) with gravity physics, collision bounce off the elliptical stone wall, and landing validation inside the oval basin (`(dx/rx)^2 + (dz/rz)^2 <= 1`).
  - Strict sequence enforcement (`Ula -> Wustha -> Aqabah`, 7 pebbles each) with `"Bismillahi Allahu Akbar"` feedback and manasik corrections on misses or wrong order.
  - Inspectable POIs on each of the 3 pillars + `Papan Tata Cara & Sunnah Berdoa` (explaining why pilgrims pause to pray facing Qibla after Ula & Wustha, but leave immediately after Aqabah).

### Stage 5: Tawaf Ifadah di Masjidil Haram (`TawafScene.js`)

- **Visual Details:** Loaded `public/models/kaaba.glb` enhanced with crisp sunlight, glowing green LED alignment line extending from the Hajar Aswad corner across the Mataf floor, subtle floating counter-clockwise directional markers, and interactive highlights on key Ka'bah landmarks.
- **Gameplay & Inspectable POIs (Min. 6):**
  - 7 counter-clockwise laps validated via 4 sequential invisible quadrant triggers around the Ka'bah, displaying lap-specific prayers (`Putaran 1/7` to `7/7`).
  - Inspectable POIs with rich historical & architectural descriptions:
    1. `Hajar Aswad & Garis Lampu Hijau` (Start/end point of each lap, _Istilam_ gesture & _"Bismillahi Allahu Akbar"_).
    2. `Pintu Ka'bah & Multazam` (Area between Hajar Aswad and Ka'bah door, prime spot for supplication).
    3. `Maqam Ibrahim` (Golden glass enclosure housing the stone with Prophet Ibrahim's footprints; interactive 2-rakaat sunnah prayer after 7 laps).
    4. `Hijr Ismail (Al-Hatim)` (Semi-circular white marble wall; explains why pilgrims must walk _outside_ it for Tawaf to be valid because it is part of the original Ka'bah foundation).
    5. `Rukun Yamani` (Southwestern corner; sunnah to touch/wave without kissing, and _Rabbana atina fid-dunya hasanah..._ prayer between Rukun Yamani and Hajar Aswad).
    6. `Kiswah & Mizab (Talang Emas)` (Details of the black silk cloth embroidered with gold Quranic verses and the golden rainspout above Hijr Ismail).

### Stage 6: Sa'i (Shafa – Marwah) & Tahallul (`SaiScene.js`)

- **Visual Details:** Grand enclosed marble _Mas'a_ corridor (`140m` scaled length) featuring double-row arched columns, polished veined marble floors, dual-lane dividers, **natural jagged rocky outcrops of Bukit Shafa and Bukit Marwah** visible inside octagonal glass-and-brass enclosures at each end, Arabic/Indonesian wall plaques, and **bright green fluorescent ceiling/pillar light bands** marking the middle _Raml_ jogging zone.
- **Gameplay & Inspectable POIs (Min. 5):**
  - 7 sequential trips (`Shafa -> Marwah` = 1, ending at `Marwah` = 7) with automatic zone prompts to jog (`Shift`) inside the green-lit area.
  - Inspectable POIs:
    1. `Bukit Shafa (Batu Asli dalam Kaca)` (History of Siti Hajar, starting prayer facing Ka'bah).
    2. `Zona Lampu Hijau (Raml / Lari-Lari Kecil)` (Explains the valley dip where Siti Hajar ran and sunnah jogging for men).
    3. `Bukit Marwah (Titik Akhir Putaran ke-7)` (Arrival point after 7 trips).
    4. `Area Tahallul (Gunting Rambut)` (Interactive: press `[E]` on Trip 7 completion to symbolically trim hair, releasing Ihram restrictions and displaying the Hajj completion summary).
    5. `Kisah Sejarah Sa'i & Sumur Zamzam` (Educational plaque connecting Siti Hajar's struggle with the spring of Zamzam).

---

## 6. UI / HUD & Polish

- **Main Menu:** Live orbiting 3D camera preview behind a clean title overlay with **Mulai Simulasi Lengkap**, **Pilih Tahap (Stage Select)**, **Panduan Rukun & Wajib Haji**, and **Credits**.
- **Clean HUD:** Uncluttered layout—top-left shows current stage & objective checklist; top-right shows counter (`Kerikil`, `Lemparan`, `Putaran`, or `Lintasan`) + `[J] Keterangan` + `[ESC] Menu`; bottom shows current recommended prayer banner and `[E]` inspection prompt.
- **Procedural Audio (Web Audio API):** Gentle synthesized audio cues (footsteps, pebble throw & stone clack, soft completion chime) with a mute button—zero external audio files needed.

---

## 7. Verification Before Completion

1. Run `npm install` and `npm run build` and verify zero build or bundling errors.
2. Confirm `public/models/kaaba.glb` and `public/draco/` load cleanly with all Ka'bah details visible and `fog` mesh hidden.
3. Verify every stage has working enterable/detailed geometry, functioning `[E]` **Kartu Keterangan** modals with Indonesian descriptions + Arabic/Latin prayers, and smooth stage-to-stage progression.

- **Audit & Acceptance Criteria:** Always cross-check implementation completeness against `GOALS.md` before concluding any task.
