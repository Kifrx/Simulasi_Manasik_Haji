const STORAGE_KEY = 'tutorial_completed';

const TOUR_STEPS = [
  {
    targets: null,
    prefer: 'center',
    title: 'Navigasi & Interaksi Lingkungan',
    description:
      'Gunakan tombol W, A, S, D atau Panah untuk berjalan dan Mouse untuk melihat sekitar. Dekati ikon informasi (i) lalu tekan E untuk berinteraksi dengan objek di sekitar.',
  },
  {
    targets: ['#hud-steps'],
    prefer: 'bottom',
    title: 'Panduan Langkah Per Lokasi',
    description:
      'Bar ini menampilkan urutan misi kecil yang harus diselesaikan secara berurutan sebelum melanjutkan ke lokasi haji berikutnya.',
  },
  {
    targets: ['.top-left'],
    prefer: 'bottom',
    title: 'Lokasi & Tahap Saat Ini',
    description:
      'Menampilkan posisi tahapan manasik yang sedang dijalani beserta nama lokasi miqat atau tempat ibadahnya.',
  },
  {
    targets: ['#hud-counter', '.hud-tools'],
    prefer: 'left',
    title: 'Progres Materi & Pengaturan',
    description:
      'Pantau jumlah materi yang sudah dibaca, buka ringkasan keterangan dengan tombol J, atur suara, atau buka menu jeda melalui Esc.',
  },
  {
    targets: ['.journey-bar'],
    prefer: 'left',
    title: 'Peta Alur Manasik Haji',
    description:
      'Menampilkan keseluruhan rangkaian rukun dan wajib haji dari awal hingga selesai beserta status penyelesaiannya.',
  },
  {
    targets: ['.prayer-hud'],
    prefer: 'top',
    title: 'Instruksi Aksi & Panduan Bacaan',
    description:
      'Perhatikan kotak ini untuk petunjuk tindakan berikutnya, lengkap dengan teks bacaan niat/doa beserta tombol R untuk mengulang audio bacaan.',
  },
];

function unionRect(selectors) {
  if (!selectors?.length) return null;
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    left = Math.min(left, r.left);
    top = Math.min(top, r.top);
    right = Math.max(right, r.right);
    bottom = Math.max(bottom, r.bottom);
  }
  if (!Number.isFinite(left)) return null;
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}

export class TutorialTour {
  constructor(onComplete) {
    this.onComplete = onComplete;
    this.layer = document.getElementById('tour-layer');
    this.backdrop = document.getElementById('tour-backdrop');
    this.spotlight = document.getElementById('tour-spotlight');
    this.card = document.getElementById('tour-card');
    this.stepLabel = document.getElementById('tour-step-label');
    this.dots = document.getElementById('tour-dots');
    this.titleEl = document.getElementById('tour-title');
    this.descEl = document.getElementById('tour-desc');
    this.skipBtn = document.getElementById('tour-skip');
    this.nextBtn = document.getElementById('tour-next');
    this.active = false;
    this.index = 0;

    this.skipBtn.addEventListener('click', () => this.skip());
    this.nextBtn.addEventListener('click', () => this.next());
    window.addEventListener('resize', () => { if (this.active) this.position(false); });
  }

  static isCompleted() {
    try { return localStorage.getItem(STORAGE_KEY) === 'true'; } catch { return false; }
  }

  static markCompleted() {
    try { localStorage.setItem(STORAGE_KEY, 'true'); } catch { /* Ignore storage quota errors. */ }
  }

  start() {
    this.active = true;
    this.index = 0;
    this.layer.hidden = false;
    this.render(true);
    requestAnimationFrame(() => {
      if (this.active) {
        this.layer.classList.add('is-visible');
        this.position(false);
        this.nextBtn.focus({ preventScroll: true });
      }
    });
  }

  next() {
    if (!this.active) return;
    if (this.index + 1 < TOUR_STEPS.length) {
      this.index++;
      this.render(false);
    } else {
      this.finish(false);
    }
  }

  skip() {
    if (!this.active) return;
    this.finish(true);
  }

  finish(skipped) {
    this.active = false;
    TutorialTour.markCompleted();
    this.layer.classList.remove('is-visible', 'no-target');
    this.layer.hidden = true;
    this.onComplete?.({ skipped });
  }

  handleKeydown(event) {
    if (!this.active) return false;
    if (event.ctrlKey || event.metaKey || event.altKey) return false;
    if (event.repeat) {
      event.preventDefault();
      return true;
    }
    if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      this.next();
      return true;
    }
    if (event.code === 'Escape') {
      event.preventDefault();
      this.skip();
      return true;
    }
    if (event.code === 'Tab') {
      event.preventDefault();
      const target = document.activeElement === this.nextBtn ? this.skipBtn : this.nextBtn;
      target.focus({ preventScroll: true });
      return true;
    }
    // Blokir seluruh tombol kontrol permainan (WASD, E, R, J, dll.) selama tur aktif.
    event.preventDefault();
    return true;
  }

  render(initial) {
    const step = TOUR_STEPS[this.index];
    const total = TOUR_STEPS.length;
    const isLast = this.index === total - 1;
    this.stepLabel.textContent = `Langkah ${this.index + 1} dari ${total}`;
    this.titleEl.textContent = step.title;
    this.descEl.textContent = step.description;
    this.nextBtn.textContent = isLast ? 'Mulai Simulasi' : 'OK / Lanjut';
    this.dots.innerHTML = TOUR_STEPS.map((_, i) =>
      `<span class="tour-dot${i === this.index ? ' active' : i < this.index ? ' done' : ''}"></span>`
    ).join('');

    if (!initial) {
      this.card.classList.remove('is-switching');
      void this.card.offsetWidth;
      this.card.classList.add('is-switching');
    }
    this.position(true);
    this.nextBtn.focus({ preventScroll: true });
  }

  position(animate) {
    const step = TOUR_STEPS[this.index];
    const vw = window.innerWidth, vh = window.innerHeight;
    const rect = unionRect(step.targets);
    const pad = 8, gap = 16, margin = 14;

    if (!animate) {
      this.spotlight.style.transition = 'none';
      this.card.style.transition = 'none';
    } else {
      this.spotlight.style.transition = '';
      this.card.style.transition = '';
    }

    const cw = this.card.offsetWidth || Math.min(360, vw - 2 * margin);
    const ch = this.card.offsetHeight || 200;

    if (!rect) {
      this.layer.classList.add('no-target');
      this.spotlight.style.left = `${vw / 2}px`;
      this.spotlight.style.top = `${vh / 2}px`;
      this.spotlight.style.width = '0px';
      this.spotlight.style.height = '0px';
      this.card.style.left = `${Math.max(margin, (vw - cw) / 2)}px`;
      this.card.style.top = `${Math.max(margin, (vh - ch) / 2)}px`;
      return;
    }

    const wasNoTarget = this.layer.classList.contains('no-target');
    this.layer.classList.remove('no-target');
    const box = {
      left: Math.max(4, rect.left - pad),
      top: Math.max(4, rect.top - pad),
      right: Math.min(vw - 4, rect.right + pad),
      bottom: Math.min(vh - 4, rect.bottom + pad),
    };
    box.width = box.right - box.left;
    box.height = box.bottom - box.top;

    if (wasNoTarget) {
      this.spotlight.style.transition = 'opacity .26s ease';
    }
    this.spotlight.style.left = `${box.left}px`;
    this.spotlight.style.top = `${box.top}px`;
    this.spotlight.style.width = `${box.width}px`;
    this.spotlight.style.height = `${box.height}px`;
    if (wasNoTarget) {
      void this.spotlight.offsetWidth;
      this.spotlight.style.transition = '';
    }

    // Hitung posisi kartu tooltip secara otomatis dengan auto-flip agar tidak menutupi sorotan.
    const candidates = {
      bottom: {
        left: Math.min(vw - margin - cw, Math.max(margin, box.left + (box.width - cw) / 2)),
        top: box.bottom + gap,
      },
      top: {
        left: Math.min(vw - margin - cw, Math.max(margin, box.left + (box.width - cw) / 2)),
        top: box.top - ch - gap,
      },
      left: {
        left: box.left - cw - gap,
        top: Math.min(vh - margin - ch, Math.max(margin, box.top + (box.height - ch) / 2)),
      },
      right: {
        left: box.right + gap,
        top: Math.min(vh - margin - ch, Math.max(margin, box.top + (box.height - ch) / 2)),
      },
    };

    const fits = p =>
      p.left >= margin &&
      p.top >= margin &&
      p.left + cw <= vw - margin &&
      p.top + ch <= vh - margin;

    const overlaps = p =>
      !(p.left + cw <= box.left - 4 ||
        p.left >= box.right + 4 ||
        p.top + ch <= box.top - 4 ||
        p.top >= box.bottom + 4);

    const order = [step.prefer, 'bottom', 'top', 'left', 'right'].filter((v, i, a) => a.indexOf(v) === i);
    let chosen = null;
    for (const side of order) {
      const p = candidates[side];
      if (p && fits(p) && !overlaps(p)) { chosen = p; break; }
    }
    if (!chosen) {
      // Fallback di layar sempit: pilih sisi yang paling lapang lalu clamp ke viewport.
      const fallback = candidates[step.prefer] || candidates.bottom;
      chosen = {
        left: Math.min(vw - margin - cw, Math.max(margin, fallback.left)),
        top: Math.min(vh - margin - ch, Math.max(margin, fallback.top)),
      };
    }

    this.card.style.left = `${chosen.left}px`;
    this.card.style.top = `${chosen.top}px`;
  }
}
