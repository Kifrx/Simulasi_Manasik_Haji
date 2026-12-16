import * as T from 'three';

export function random(seed = 17) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function paint(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function surface(kind, repeatX = 1, repeatZ = repeatX) {
  const texture = paint(512, 512, (c, w, h) => {
    const rand = random(421);
    const colors = { marble: ['#ddd6c5', '#f5efdf'], sand: ['#c59661', '#eecb91'], gravel: ['#615951', '#938475'], rock: ['#806249', '#c19a73'], cloth: ['#e8e4da', '#fffdf6'] }[kind];
    c.fillStyle = colors[0];
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 18500; i++) {
      c.globalAlpha = rand() * (kind === 'cloth' ? .16 : .52);
      c.fillStyle = rand() > .23 ? colors[1] : '#392f2a';
      const x = rand() * w, y = rand() * h;
      c.fillRect(x, y, 1 + rand() * (kind === 'gravel' ? 5 : 2), 1 + rand() * 2);
    }
    c.globalAlpha = 1;
    if (kind === 'marble') {
      for (let tile = 0; tile < 4; tile++) {
        const x = (tile % 2) * 256, y = Math.floor(tile / 2) * 256;
        c.save();
        c.beginPath(); c.rect(x, y, 256, 256); c.clip();
        const wash = c.createLinearGradient(x, y, x + 256, y + 256);
        wash.addColorStop(0, '#f7f2e5d9'); wash.addColorStop(1, '#ece3ce80');
        c.fillStyle = wash; c.fillRect(x, y, 256, 256);
        for (let vein = 0; vein < 22; vein++) {
          const offset = rand() * 520 - 255;
          c.strokeStyle = vein < 8 ? '#a6907e33' : '#fffaf380';
          c.lineWidth = rand() * 2 + .3;
          c.beginPath(); c.moveTo(x + offset, y - 10);
          c.bezierCurveTo(x + offset - 35, y + 76, x + offset + 135, y + 138, x + offset + 155, y + 265);
          c.stroke();
        }
        c.restore();
        c.strokeStyle = '#a59a855f'; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, 254, 254);
      }
    }
    if (kind === 'rock' || kind === 'sand') {
      for (let i = 0; i < 260; i++) {
        const x = rand() * w, y = rand() * h;
        c.strokeStyle = kind === 'rock' ? '#48342d26' : '#fbdfa338';
        c.lineWidth = rand() * 3;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 20, y - rand() * 12, x + 45, y + rand() * 9); c.stroke();
      }
    }
  });
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(repeatX, repeatZ);
  return texture;
}

export function carpet(green = false) {
  return paint(384, 512, (c, w, h) => {
    const base = green ? '#194d3d' : '#792f2d';
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (const [pad, color, width] of [[7, '#d5a967', 7], [19, '#34282b', 13], [34, '#d5a967', 3], [43, '#251e22', 5]]) {
      c.strokeStyle = color; c.lineWidth = width; c.strokeRect(pad, pad, w - 2 * pad, h - 2 * pad);
    }
    c.strokeStyle = '#dbb67e';
    for (let x = 68; x < w - 68; x += 82) {
      c.beginPath(); c.moveTo(x - 34, h - 65); c.lineTo(x - 34, 172);
      c.quadraticCurveTo(x - 44, 125, x, 89); c.quadraticCurveTo(x + 44, 125, x + 34, 172);
      c.lineTo(x + 34, h - 65); c.closePath(); c.stroke();
      for (let y = 191; y < h - 83; y += 30) {
        c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x + 6, y); c.lineTo(x, y + 8); c.lineTo(x - 6, y); c.closePath(); c.stroke();
      }
    }
    c.lineWidth = 1; c.strokeStyle = '#e3ddc027';
    for (let y = 0; y < h; y += 3) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  });
}

export function signTexture(title, arabic, subtitle = '', palette = 'green') {
  return paint(1024, 448, (c, w, h) => {
    c.fillStyle = palette === 'sand' ? '#412f23' : '#143c31'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#d8b479'; c.lineWidth = 5; c.strokeRect(18, 18, w - 36, h - 36);
    c.textAlign = 'center'; c.fillStyle = '#e4c68c';
    c.font = '600 92px Georgia, serif'; c.fillText(arabic, w / 2, 157, w - 88);
    c.fillStyle = '#fff3dd'; c.font = 'bold 72px Arial'; c.fillText(title, w / 2, 275, w - 88);
    c.fillStyle = '#e4c68c'; c.font = '36px Arial'; c.fillText(subtitle, w / 2, 356, w - 88);
  });
}

export function markerTexture() {
  return paint(128, 128, (c) => {
    const glow = c.createRadialGradient(64, 64, 30, 64, 64, 63);
    glow.addColorStop(0, '#51ffc066'); glow.addColorStop(1, '#51ffc000');
    c.fillStyle = glow; c.fillRect(0, 0, 128, 128);
    c.beginPath(); c.arc(64, 64, 34, 0, Math.PI * 2); c.fillStyle = '#073a2d'; c.fill();
    c.strokeStyle = '#efd39a'; c.lineWidth = 4; c.stroke();
    c.fillStyle = '#fff2ce'; c.font = 'italic bold 54px Georgia'; c.textAlign = 'center'; c.fillText('i', 63, 82);
  });
}

export function goldTrim() {
  return paint(512, 128, (c, w, h) => {
    c.fillStyle = '#171918'; c.fillRect(0, 0, w, h); c.strokeStyle = '#bc8c49'; c.lineWidth = 3;
    c.strokeRect(3, 9, w - 6, h - 18);
    c.strokeRect(10, 17, w - 20, h - 34);
    for (const x of [56, 456]) {
      c.beginPath(); c.moveTo(x - 22, 64); c.lineTo(x, 34); c.lineTo(x + 22, 64); c.lineTo(x, 94); c.closePath(); c.stroke();
    }
    c.direction = 'rtl'; c.textAlign = 'center';
    c.font = 'bold 60px Georgia, serif'; c.fillStyle = '#dbb77a';
    c.fillText('الْكِسْوَة', w / 2, 81, w - 170);
  });
}

// Muat gambar tekstur eksternal lalu olah di Three.js menjadi albedo (sRGB) + bump/roughness map.
const imageLoader = new T.TextureLoader();

function deriveReliefMaps(image, repeatX, repeatY, offsetX, offsetY) {
  const size = 512;
  const bumpCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  bumpCanvas.width = roughCanvas.width = size;
  bumpCanvas.height = roughCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  bCtx.drawImage(image, 0, 0, size, size);
  const src = bCtx.getImageData(0, 0, size, size);
  const bOut = bCtx.createImageData(size, size);
  const rOut = rCtx.createImageData(size, size);
  const d = src.data, bd = bOut.data, rd = rOut.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
    // Perkuat kontras nat & ukiran batu untuk bump map, balikkan untuk roughness (nat lebih kasar).
    const h = Math.max(0, Math.min(255, Math.round(((lum - 0.5) * 1.85 + 0.5) * 255)));
    const r = Math.max(150, Math.min(248, Math.round((1 - (lum - 0.5) * 0.65) * 215)));
    bd[i] = bd[i + 1] = bd[i + 2] = h; bd[i + 3] = 255;
    rd[i] = rd[i + 1] = rd[i + 2] = r; rd[i + 3] = 255;
  }
  bCtx.putImageData(bOut, 0, 0);
  rCtx.putImageData(rOut, 0, 0);
  const setup = canvas => {
    const t = new T.CanvasTexture(canvas);
    t.colorSpace = T.NoColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.offset.set(offsetX, offsetY);
    t.anisotropy = 8;
    return t;
  };
  return { bumpMap: setup(bumpCanvas), roughnessMap: setup(roughCanvas) };
}

export function imageMaterial(path, {
  color = '#fff8ee',
  repeatX = 1,
  repeatY = 1,
  offsetX = 0,
  offsetY = 0,
  roughness = .88,
  bumpScale = .085,
} = {}) {
  const material = new T.MeshStandardMaterial({ color, roughness, bumpScale });
  const texture = imageLoader.load(import.meta.env.BASE_URL + path, loaded => {
    const { bumpMap, roughnessMap } = deriveReliefMaps(loaded.image, repeatX, repeatY, offsetX, offsetY);
    material.bumpMap = bumpMap;
    material.roughnessMap = roughnessMap;
    material.needsUpdate = true;
  });
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.offset.set(offsetX, offsetY);
  texture.anisotropy = 8;
  material.map = texture;
  return material;
}

export function busTexture(kind, repeatX = 1, repeatY = repeatX) {
  const texture = paint(512, 512, (c, w, h) => {
    const rand = random(kind.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 73));
    if (kind === 'luggage') {
      // Tekstur nilon/kanvas koper netral (bisa diwarnai ulang lewat material.color)
      c.fillStyle = '#d4d4d4';
      c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 4) {
        c.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)';
        c.fillRect(0, y, w, 2);
      }
      for (let x = 0; x < w; x += 4) {
        c.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';
        c.fillRect(x, 0, 2, h);
      }
      c.strokeStyle = 'rgba(25, 25, 25, 0.45)';
      c.lineWidth = 8;
      c.strokeRect(18, 18, w - 36, h - 36);
      c.fillStyle = 'rgba(30, 30, 30, 0.55)';
      c.fillRect(0, h * .48, w, 12);
      c.setLineDash([6, 6]);
      c.strokeStyle = 'rgba(240, 240, 240, 0.65)';
      c.lineWidth = 3;
      c.beginPath(); c.moveTo(0, h * .48 + 6); c.lineTo(w, h * .48 + 6); c.stroke();
      c.setLineDash([]);
    } else if (kind === 'asphalt') {
      // Aspal jalan raya berbutir dengan jalur bekas ban
      c.fillStyle = '#363b40';
      c.fillRect(0, 0, w, h);
      for (const x of [w * .24, w * .76]) {
        const track = c.createLinearGradient(x - 48, 0, x + 48, 0);
        track.addColorStop(0, 'rgba(18,20,22,0)');
        track.addColorStop(.5, 'rgba(18,20,22,0.28)');
        track.addColorStop(1, 'rgba(18,20,22,0)');
        c.fillStyle = track;
        c.fillRect(x - 48, 0, 96, h);
      }
      for (let i = 0; i < 18000; i++) {
        const v = rand();
        c.fillStyle = v > .65 ? 'rgba(145,150,152,0.22)' : v > .25 ? 'rgba(20,22,25,0.34)' : 'rgba(190,175,148,0.14)';
        c.fillRect(rand() * w, rand() * h, 1 + rand() * 2.5, 1 + rand() * 2.5);
      }
    }
  });
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return texture;
}
