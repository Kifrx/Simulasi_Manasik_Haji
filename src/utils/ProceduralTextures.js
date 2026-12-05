import * as T from 'three';

export function random(seed = 17) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function paint(w, h, draw, waitForFonts = false) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  if (waitForFonts && document.fonts?.ready) {
    document.fonts.ready.then(() => {
      ctx.clearRect(0, 0, w, h);
      draw(ctx, w, h);
      texture.needsUpdate = true;
    });
  }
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
    const bg = c.createLinearGradient(0, 0, 0, h);
    if (palette === 'sand') {
      bg.addColorStop(0, '#36291f');
      bg.addColorStop(1, '#261d16');
    } else {
      bg.addColorStop(0, '#14382c');
      bg.addColorStop(1, '#0e2820');
    }
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // Subtle architectural top accent bar & crisp inset border
    c.fillStyle = '#c8a15a';
    c.fillRect(0, 0, w, 10);
    c.strokeStyle = 'rgba(200, 161, 90, 0.55)';
    c.lineWidth = 3;
    c.strokeRect(20, 26, w - 40, h - 46);

    // Arabic headline in Amiri Naskh
    c.textAlign = 'center';
    c.fillStyle = '#e7c98f';
    c.font = '700 84px "Amiri", "Traditional Arabic", Georgia, serif';
    c.fillText(arabic, w / 2, 148, w - 104);

    // Hairline brass divider
    c.fillStyle = 'rgba(200, 161, 90, 0.42)';
    c.fillRect(w / 2 - 96, 178, 192, 2);

    // Latin main title in Plus Jakarta Sans
    c.fillStyle = '#f8f4eb';
    c.font = '700 66px "Plus Jakarta Sans", system-ui, sans-serif';
    c.fillText(title, w / 2, 272, w - 104);

    // Subtitle in crisp tracked sans/mono
    if (subtitle) {
      c.fillStyle = '#cbb384';
      c.font = '600 30px "IBM Plex Mono", "Plus Jakarta Sans", monospace';
      c.fillText(subtitle.toUpperCase(), w / 2, 348, w - 104);
    }
  }, true);
}

export function markerTexture() {
  return paint(128, 128, (c) => {
    const glow = c.createRadialGradient(64, 64, 24, 64, 64, 60);
    glow.addColorStop(0, 'rgba(200, 161, 90, 0.42)');
    glow.addColorStop(1, 'rgba(200, 161, 90, 0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, 128, 128);
    c.beginPath();
    c.arc(64, 64, 32, 0, Math.PI * 2);
    c.fillStyle = '#181816';
    c.fill();
    c.strokeStyle = '#d7b36c';
    c.lineWidth = 3.5;
    c.stroke();
    c.fillStyle = '#f8f3e8';
    c.font = '600 44px "Newsreader", Georgia, serif';
    c.textAlign = 'center';
    c.fillText('i', 64, 79);
  }, true);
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
    c.font = '700 60px "Amiri", "Traditional Arabic", Georgia, serif'; c.fillStyle = '#dbb77a';
    c.fillText('الْكِسْوَة', w / 2, 81, w - 170);
  }, true);
}
