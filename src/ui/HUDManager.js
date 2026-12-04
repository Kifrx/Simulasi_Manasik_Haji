import { byId, landmarks, prayers, references, stages } from '../data/manasikContent.js';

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

  unlockStages(unlocked) {
    for (const tile of get('journey-stages').querySelectorAll('button')) {
      tile.disabled = !unlocked(Number(tile.dataset.value));
    }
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

  load(index, value) {
    get('loading-title').textContent = index === 4 ? 'Memuat Masjidil Haram' : 'Menyiapkan lingkungan';
    get('loading-label').textContent = stages[index].name + (value === undefined ? '' : ' · ' + value + '%');
    const progress = get('loading-progress');
    if (value === undefined || value === 100) progress.removeAttribute('value');
    else progress.value = value;
  }

  update(index, status, seen, locked, ihram) {
    const stage = stages[index];
    this.set('hud-stage', 'TAHAP ' + number(index) + ' / 06');
    this.set('hud-title', stage.name);
    this.set('hud-location', stage.location + (ihram ? ' · Ihram aktif' : ''));
    this.set('hud-counter', (status.counter || 'Keterangan ' + seen + '/' + landmarks.length) + (status.detail ? '<small>' + status.detail + '</small>' : ''));
    this.set('hud-hint', status.hint || '');
    const key = status.prayer ?? stage.prayer;
    this.set('hud-reading-title', prayers[key][0]);
    this.set('hud-prayer', reading(key, true));
    const active = status.steps.findIndex(([, done]) => !done);
    this.set('hud-steps', status.steps.map(([label, done], step) =>
      '<li class="' + (done ? 'done' : step === active ? 'active' : '') + '"' +
      (step === active ? ' aria-current="step"' : '') + '><b>' + (done ? '&#10003;' : step + 1) +
      '</b> ' + label + '</li>').join(''));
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

  select(returnToGame, unlocked) {
    const choices = stages.map((stage, i) => {
      const next = stages[i + 1];
      const destination = next
        ? `<small>Berikutnya · Tahap ${number(i + 1)}</small><strong>${next.name}</strong><span>(${next.location})</span>`
        : '<small>Ringkasan ibadah</small><span>Alhamdulillah, simulasi manasik haji telah berhasil dilaksanakan.</span>';
      return `<button type="button" data-command="choose" data-value="${i}" class="stage-tile" ${unlocked(i) ? '' : 'disabled'}>
        <span class="stage-tag">Tahap ${number(i)}</span>
        <span class="stage-heading"><strong>${stage.name}</strong><img src="/ilustrasi/tahap-${i + 1}.webp" alt=""></span>
        <span class="stage-insight">${stage.insight}</span>
        <span class="stage-destination">${destination}</span><small class="stage-access">${unlocked(i) ? 'Masuki tahap' : 'Terkunci'}</small>
      </button>`;
    }).join('');
    this.show('PILIH TAHAP', 'Alur Simulasi Manasik Haji',
      '<p class="stage-subtitle">6 tahapan utama yang dipelajari dalam perjalanan ini</p><div class="stage-grid">' + choices + '</div>',
      button('close', returnToGame ? 'Kembali ke simulasi' : 'Kembali ke menu'));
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

  pause() {
    this.show('SIMULASI DIJEDA', 'Menu Simulasi',
      '<p>Gunakan E untuk membaca kartu pada objek yang dibidik. Gerakkan tetikus atau usap touchpad untuk melihat sekitar. Keypad 4/6 menoleh ke kiri/kanan dan 8/2 melihat ke atas/bawah. Klik area 3D untuk mengunci tetikus dan berputar tanpa batas tepi layar.</p>' +
      '<div class="tabs">' + button('journal', 'Ensiklopedia') + button('select', 'Pilih Tahap') + button('guide', 'Panduan Haji') +
      button('replay-reading', 'Ulangi Bacaan <kbd>R</kbd>', 'chrome-button') + button('mute-reading', '<span data-reading-mute></span>', 'chrome-button') +
      button('mute', '<span data-sound-label>Suara aktif</span>', 'chrome-button') + '</div>',
      button('home', 'Menu Utama') + button('resume', 'Lanjutkan', 'primary'));
  }

  resetProgress() {
    for (const id of ['hud-steps', 'hud-counter', 'finish-stages', 'finish-learned']) this.set(id, '');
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
