import { byId, landmarks, miqatScenarios, prayers, references, stages } from '../data/manasikContent.js';

const get = id => document.getElementById(id);
const number = i => String(i + 1).padStart(2, '0');
const button = (command, label, kind = 'secondary', value = '') =>
  '<button type="button" class="' + kind + '" data-command="' + command + '" data-value="' + value + '">' + label + '</button>';

function reading(key, compact = false) {
  const [title, arabic, latin, translation] = prayers[key];
  const text = '<p class="arabic" lang="ar" dir="rtl">' + arabic + '</p><p class="latin">' + latin + '</p><p class="translation">' + translation + '</p>';
  return compact ? text : '<section class="reading"><div class="reading-header"><span>' + title +
    '</span>' + button('copy', 'Salin bacaan', 'chrome-button', key) + '</div>' + text + '</section>';
}

export class HUDManager {
  constructor() {
    this.menu = get('menu');
    this.hud = get('game-hud');
    this.overlay = get('overlay');
    this.panel = get('panel');
    this.body = get('panel-body');
    this.footer = get('panel-footer');
    this.loading = get('loading');
    this.transition = get('stage-transition');
    this.curtain = get('transition-curtain');
    this.loadProgress = get('transition-progress');
    this.finishScreen = get('finish-screen');
    this.notifyTimer = 0;
    this.state = new Map();
    get('journey-stages').innerHTML = stages.map((stage, i) =>
      button('choose', '<img alt="" src="/ilustrasi/tahap-' + (i + 1) + '.webp"><small>' + number(i) + '</small><strong>' + stage.short + '</strong>', 'journey-tile', i)).join('');
  }

  set(id, text) {
    if (this.state.get(id) === text) return;
    get(id).innerHTML = text;
    this.state.set(id, text);
  }

  view(mode) {
    this.menu.hidden = mode !== 'menu';
    this.hud.hidden = mode !== 'play' && mode !== 'feedback';
    this.hud.inert = mode !== 'play';
    this.loading.hidden = mode !== 'loading';
    this.transition.hidden = mode !== 'transition';
    if (this.transition.hidden) this.transitionOpacity(0);
    this.finishScreen.hidden = mode !== 'done';
    if (mode !== 'play') this.aim();
  }

  load(index, value, miqatVariant) {
    const scenario = index === 0 && miqatScenarios.find(s => s.id === miqatVariant);
    get('loading-title').textContent = index === 4 ? 'Memuat Masjidil Haram' : 'Menyiapkan lingkungan';
    get('loading-label').textContent = (scenario ? scenario.name : stages[index].name) + (value === undefined ? '' : ' · ' + value + '%');
    const progress = get('loading-progress');
    if (value === undefined || value === 100) progress.removeAttribute('value');
    else progress.value = value;
  }

  update(index, status, seen, locked, ihram, completed = new Set()) {
    const stage = stages[index];
    this.set('hud-stage', 'TAHAP ' + number(index) + ' / 06');
    this.set('hud-title', stage.name);
    this.set('hud-location', (status.location || stage.location) + (ihram ? ' · Ihram aktif' : ''));
    this.set('hud-counter', (status.counter || 'Keterangan ' + seen + '/' + landmarks.length) + (status.detail ? '<small>' + status.detail + '</small>' : ''));
    const bannerEl = get('hud-banner');
    if (status.banner) {
      const b = status.banner;
      const dots = Array.from({ length: b.total }, (_, d) =>
        '<span class="banner-dot' + (d < b.count ? ' filled' : '') + '"></span>').join('');
      bannerEl.dataset.tone = b.tone || '';
      this.set('hud-banner',
        '<div class="banner-top"><span class="banner-kicker">' + b.kicker + '</span>' +
        '<span class="banner-badge">' + b.badge + '</span></div>' +
        '<div class="banner-main"><strong class="banner-count">' + b.count + '<small>/' + b.total + '</small></strong>' +
        '<div class="banner-dots" aria-hidden="true">' + dots + '</div></div>' +
        '<p class="banner-action">' + b.action + '</p>');
      bannerEl.hidden = false;
    } else {
      bannerEl.hidden = true;
    }
    this.set('hud-hint', status.hint || '');
    const key = status.prayer ?? stage.prayer;
    this.set('hud-reading-title', prayers[key][0]);
    this.set('hud-prayer', reading(key, true));
    const active = status.steps.findIndex(([, done]) => !done);
    this.set('hud-steps', status.steps.map(([label, done], step) =>
      '<li class="' + (done ? 'done' : step === active ? 'active' : '') + '"' +
      (step === active ? ' aria-current="step"' : '') + '><b>' + (done ? '&#10003;' : step + 1) +
      '</b> ' + label + '</li>').join(''));
    const stageDone = stages.map((_, i) => completed.has(i) || i < index);
    this.set('hud-journey-count', stageDone.filter(Boolean).length + '/' + stages.length);
    this.set('hud-journey', stages.map((item, i) => {
      const state = stageDone[i] ? 'done' : i === index ? 'active' : '';
      return '<li class="' + state + '"' + (i === index ? ' aria-current="step"' : '') + '><b>' +
        (stageDone[i] ? '&#10003;' : i + 1) + '</b><span>' + item.short + '</span>' +
        (stageDone[i] ? '<span class="sr-only"> (selesai)</span>' : '') + '</li>';
    }).join(''));
    this.set('mouse-help', locked ? 'Lihat sekitar: tetikus atau numpad 4/6/8/2' : 'Gerakkan tetikus atau gunakan numpad 4/6/8/2 · Klik untuk mode FPS');
  }

  readingStatus(message) {
    const status = get('reading-status');
    this.set('reading-status', message);
    status.hidden = !message;
  }

  aim(id) {
    get('inspect-prompt').hidden = !id;
    get('crosshair').classList.toggle('target', Boolean(id));
    if (id) {
      this.set('inspect-name', id.startsWith('ihram-') ? 'Ketentuan Pakaian Ihram' : byId[id].title);
    }
  }

  notify(message, tone) {
    const box = get('notification');
    clearTimeout(this.notifyTimer);
    box.textContent = message || '';
    box.hidden = !message;
    box.classList.toggle('warning', tone === 'warning');
    if (message) this.notifyTimer = setTimeout(() => { box.hidden = true; }, 3900);
  }

  sound(muted) {
    for (const button of document.querySelectorAll('[data-command="mute"]')) {
      button.setAttribute('aria-pressed', String(muted));
      button.setAttribute('aria-label', muted ? 'Nyalakan suara' : 'Matikan suara');
      button.querySelector('[data-sound-label]').textContent = muted ? 'Suara mati' : 'Suara aktif';
    }
  }

  show(kicker, title, content, footer = '') {
    get('panel-kicker').textContent = kicker;
    get('panel-title').textContent = title;
    this.body.innerHTML = content;
    this.footer.innerHTML = footer;
    this.body.scrollTop = 0;
    this.overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    this.panel.focus({ preventScroll: true });
  }

  close() {
    this.overlay.hidden = true;
    document.body.style.overflow = '';
  }

  card(id, action, fromJournal = false) {
    const entry = byId[id];
    this.show('KARTU KETERANGAN  /  ' + stages[entry.stage].short.toLocaleUpperCase('id'),
      entry.title, '<p><span class="badge">' + entry.badge + '</span></p>' +
      entry.paragraphs.map(p => '<p>' + p + '</p>').join('') + '<h3>Tata Cara &amp; Adab Jemaah</h3><ul>' +
      entry.etiquette.map(p => '<li>' + p + '</li>').join('') + '</ul><h3>Bacaan Doa &amp; Zikir</h3>' +
      entry.readings.map(key => reading(key)).join(''));
    this.cardFooter(action, fromJournal);
  }

  cardFooter(action, fromJournal = false) {
    if (fromJournal) {
      this.footer.innerHTML = button('journal-back', 'Kembali ke Ensiklopedia', 'primary');
      return;
    }
    this.footer.innerHTML = (action?.note ? '<p class="note">' + action.note + '</p>' : '') +
      button('close', '<kbd>E</kbd> Lanjut menjelajah', action?.enabled ? 'secondary' : 'primary') +
      (action ? '<button type="button" class="primary" data-command="ritual"' + (action.enabled ? '' : ' disabled') + '>' + action.label + '</button>' : '');
    if (action?.repeat && action.enabled) this.footer.querySelector('[data-command="ritual"]').focus({ preventScroll: true });
  }

  journal(seen, selected) {
    const tabs = ['Semua tahap', ...stages.map(stage => stage.short)].map((name, i) =>
      '<button type="button" class="tab' + (selected === i - 1 ? ' active' : '') + '" aria-pressed="' +
      (selected === i - 1) + '" data-command="journal-tab" data-value="' + (i - 1) + '">' + name + '</button>').join('');
    const entries = landmarks.filter(entry => selected < 0 || selected === entry.stage).map(entry => {
      const known = seen.has(entry.id);
      return '<button type="button" class="info-row' + (known ? ' discovered' : '') + '" data-command="read" data-value="' +
        entry.id + '" ' + (known ? '' : 'disabled') + '><span class="row-number">' + number(entry.stage) +
        '</span><span><strong>' + entry.title + '</strong><small>' + stages[entry.stage].short +
        '</small></span><span class="row-mark">' + (known ? 'Dilihat' : 'Belum dilihat') + '</span></button>';
    }).join('');
    this.show('BUKU PANDUAN', 'Ensiklopedia Manasik',
      '<p><span class="badge">Keterangan Dilihat: ' + seen.size + ' / ' + landmarks.length + '</span></p>' +
      '<p>Arahkan bidikan ke penanda atau objek 3D dan tekan <kbd>E</kbd>. Buka kembali kartu yang sudah dilihat di sini.</p>' +
      '<div class="tabs" aria-label="Saring menurut tahap">' + tabs + '</div><div class="info-list">' + entries + '</div>',
      button('close', '<kbd>J</kbd> Tutup ensiklopedia', 'primary'));
  }

  miqatSelect(activeVariant = '') {
    const pinIcon = '<svg class="miqat-pin" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 1.4a4.6 4.6 0 0 0-4.6 4.6c0 3.2 4.6 8.6 4.6 8.6s4.6-5.4 4.6-8.6A4.6 4.6 0 0 0 8 1.4Zm0 6.3a1.75 1.75 0 1 1 0-3.5 1.75 1.75 0 0 1 0 3.5Z"/></svg>';
    const wave = '<svg class="miqat-wave" viewBox="0 0 400 36" preserveAspectRatio="none" aria-hidden="true"><path d="M0,10 C130,0 280,2 400,32 L400,36 L0,36 Z"/></svg>';
    const choices = miqatScenarios.map((item, i) => {
      const current = item.id === activeVariant;
      return `<button type="button" data-command="choose-miqat" data-value="${item.id}" class="miqat-card${current ? ' is-active' : ''}">
        <span class="miqat-card-media">
          <img src="${item.image}" alt="${item.name}">
          <span class="miqat-opsi">Opsi ${number(i)}</span>
        </span>
        <span class="miqat-card-body">
          ${wave}
          <strong class="miqat-card-title">${item.name}</strong>
          <span class="miqat-card-desc">${item.description}</span>
          <span class="miqat-card-route">${pinIcon}<span>${item.route}</span></span>
          <span class="miqat-card-cta"><span>${current ? 'Sedang Aktif · Muat Ulang' : 'Pilih Skenario Ini'}</span><span aria-hidden="true">→</span></span>
        </span>
      </button>`;
    }).join('');
    this.show('Tahap 01 · Miqat & Niat Ihram', 'Pilih Lokasi Miqat',
      `<div class="miqat-picker"><p class="miqat-subtitle">Pilih 1 dari 3 skenario miqat untuk memulai ihram menuju Makkah</p><div class="miqat-grid">${choices}</div></div>`,
      button('close', 'Kembali', 'miqat-back'));
  }

  select() {
    const choices = stages.map((stage, i) => {
      const next = stages[i + 1];
      const destination = next
        ? `<small>Berikutnya · Tahap ${number(i + 1)}</small><strong>${next.name}</strong><span>(${next.location})</span>`
        : '<small>Ringkasan ibadah</small><span>Alhamdulillah, simulasi manasik haji telah berhasil dilaksanakan.</span>';
      return `<button type="button" data-command="choose" data-value="${i}" class="stage-tile">
        <span class="stage-tag">Tahap ${number(i)}</span>
        <span class="stage-heading"><strong>${stage.name}</strong><img src="/ilustrasi/tahap-${i + 1}.webp" alt=""></span>
        <span class="stage-insight">${stage.insight}</span>
        <span class="stage-destination">${destination}</span><small class="stage-access">Masuki tahap</small>
      </button>`;
    }).join('');
    this.show('PILIH TAHAP', 'Alur Simulasi Manasik Haji',
      '<p class="stage-subtitle">6 tahapan utama yang dipelajari dalam perjalanan ini</p><div class="stage-grid">' + choices + '</div>',
      button('close', 'Kembali ke menu'));
  }

  guide() {
    const links = references.map(([title, url]) => '<li><a href="' + url + '" target="_blank" rel="noopener noreferrer">' + title + '</a></li>').join('');
    this.show('BUKU PANDUAN', 'Rukun &amp; Wajib Haji',
      '<h3>Rukun haji</h3><p>Ihram dengan niat, wukuf di Arafah, tawaf ifadah, sa’i, mencukur atau memendekkan rambut, dan tertib sesuai ketentuan. Haji tidak sah jika rukun ditinggalkan.</p>' +
      '<h3>Wajib haji</h3><p>Di antaranya berihram dari miqat, mabit di Muzdalifah dan Mina, melontar jumrah, serta tawaf wada’ bagi yang berkewajiban. Kekurangan pada wajib haji memiliki ketentuan dam dan keringanan yang diuraikan dalam tuntunan manasik.</p>' +
      '<h3>Sunah dan adab</h3><p>Talbiyah, zikir, tata cara menyentuh penanda tawaf, dan doa sesudah Ula dan Wustha memperkaya ibadah. Dahulukan keselamatan, ikuti petugas, dan beri ruang bagi jemaah lain.</p>' +
      '<h3>Urutan latihan</h3><p>Simulasi merangkum beberapa hari menjadi enam tahap. Pada Hari Nahr (10 Zulhijah), jemaah melontar Aqabah saja. Urutan Ula, Wustha, Aqabah pada permainan mewakili hari Tasyrik. Bacaan tawaf di layar adalah contoh doa pada setiap putaran.</p>' +
      '<h3>Rujukan manasik</h3><ul>' + links + '</ul>',
      button('journal', 'Buka Ensiklopedia', 'primary') + button('close', 'Tutup panduan'));
  }

  credits() {
    this.show('SIMULASI MANASIK HAJI 3D', 'Kredit &amp; Lisensi Aset',
      '<h3>Model Masjid al-Haram</h3><p>Model Ka’bah dan arsitektur Masjidil Haram menggunakan <a href="https://sketchfab.com/3d-models/free-masjid-al-haram-kaaba-578a772545214cc383167d9223866558" target="_blank" rel="noopener noreferrer">Free Masjid al-Haram (kaaba)</a> karya <a href="https://sketchfab.com/mostafaebrahiem1998" target="_blank" rel="noopener noreferrer">Mostafa Ebrahim</a> di Sketchfab.</p>' +
      '<p class="attribution">Dokumen proyek mencatat lisensi CC BY. Lisensi untuk salinan yang digunakan belum dapat dikonfirmasi dari metadata publik Sketchfab.</p>' +
      '<p>Adaptasi simulasi meliputi optimisasi GLB, penyesuaian skala dan penempatan detail, serta penambahan penanda latihan.</p>' +
      '<h3>Kredit Audio Bacaan</h3>' +
      '<p>Delapan bacaan Arab, termasuk Al-Baqarah 2:158 dan 2:201, menggunakan suara sintetis Microsoft <strong>ar-SA-HamedNeural</strong>. MP3 dibuat melalui layanan baca nyaring Microsoft Edge dengan alat <a href="https://github.com/rany2/edge-tts" target="_blank" rel="noopener noreferrer">edge-tts</a> dan diputar dari berkas lokal.</p>' +
      '<h3>Lingkungan dan efek suara</h3><p>Lingkungan tambahan, tekstur, dan efek suara permainan dibuat secara prosedural. Game menggunakan Three.js dan Vite.</p>',
      button('close', 'Tutup', 'primary'));
  }

  pause(speed, currentStage = -1) {
    this.show('SIMULASI DIJEDA', 'Pengaturan & Jeda Simulasi',
      `<label for="camera-speed">Sensitivitas kamera</label>
       <div class="sensitivity"><input id="camera-speed" type="range" min="0.24" max="2.4" step="0.04" value="${speed}">
       <output id="camera-speed-value" for="camera-speed">${speed}×</output></div>` +
      '<div class="tabs">' + button('mute-reading', '<span data-reading-mute></span>') +
      button('mute', '<span data-sound-label>Suara aktif</span>') + button('journal', 'Ensiklopedia') +
      button('guide', 'Panduan Haji') + button('replay-reading', 'Ulangi bacaan') +
      button('replay-tutorial', 'Ulangi Tutorial') +
      (currentStage === 0 ? button('miqat-select', 'Ganti Lokasi Miqat') : '') + '</div>',
      button('home', 'Kembali ke Halaman Utama') + button('resume', 'Resume', 'primary'));
  }

  resetProgress() {
    for (const id of ['hud-steps', 'hud-counter', 'hud-banner', 'finish-stages', 'finish-learned']) this.set(id, '');
    get('hud-banner').hidden = true;
  }

  startTransition(from, to) {
    const previous = stages[from], next = stages[to];
    this.set('transition-badge', 'Tahap ' + number(from));
    this.set('transition-from', previous.name);
    this.set('transition-insight', previous.insight);
    this.set('transition-next-step', 'Berikutnya · Tahap ' + number(to));
    this.set('transition-to', next.name);
    this.set('transition-location', next.location);
    get('transition-art').src = '/ilustrasi/tahap-' + (from + 1) + '.webp';
    this.transitionOpacity(0);
    this.transitionProgress(0);
    this.view('transition');
  }

  transitionOpacity(opacity) {
    this.curtain.style.opacity = opacity;
  }

  transitionProgress(progress) {
    this.loadProgress.value = Math.round(progress * 100);
  }

  history(learned) {
    const entries = [...learned].map(id => '<li>' + byId[id].title + '</li>').join('');
    this.show('RIWAYAT PERJALANAN', 'Keterangan yang dipelajari',
      entries ? '<ol>' + entries + '</ol>' : '<p>Belum ada Kartu Keterangan yang dibuka dalam perjalanan ini.</p>',
      button('close', 'Kembali ke ringkasan'));
  }

  finish(completed, learned) {
    this.set('finish-stages', stages.map((stage, i) => {
      const done = completed.has(i);
      return '<li class="' + (done ? 'done' : '') + '"><span class="finish-tick" aria-label="' +
        (done ? 'Selesai' : 'Belum selesai') + '">' + (done ? '&#10003;' : '○') + '</span>' + stage.name + '</li>';
    }).join(''));
    this.set('finish-learned', '<strong>' + learned + ' / ' + landmarks.length + '</strong> keterangan dipelajari dalam perjalanan ini');
    this.view('done');
    get('finish-title').focus({ preventScroll: true });
  }

  error(message, retry) {
    this.show('PEMUATAN LINGKUNGAN', 'Lingkungan belum dapat dibuka',
      '<p>' + message + '</p>', button('home', 'Menu Utama') + (retry ? button('retry', 'Coba lagi', 'primary') : ''));
  }

  async copy(key, control) {
    const [, arabic, latin, meaning] = prayers[key];
    const text = [arabic, latin, meaning].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      control.textContent = 'Tersalin';
    } catch {
      const range = document.createRange();
      range.setStartBefore(control.closest('.reading').querySelector('.arabic'));
      range.setEndAfter(control.closest('.reading').querySelector('.translation'));
      const selection = window.getSelection();
      selection.removeAllRanges(); selection.addRange(range);
      control.textContent = 'Tekan Ctrl+C';
    }
  }
}
