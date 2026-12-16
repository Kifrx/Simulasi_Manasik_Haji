export const recordings = {
  miqat_niat: '01_niat_ihram.mp3',
  talbiyah: '02_talbiyah.mp3',
  doa_wukuf: '03_doa_wukuf_arafah.mp3',
  muzdalifah: '04_zikir_muzdalifah.mp3',
  takbir_jumrah: '05_takbir_jumrah.mp3',
  doa_tawaf: '06_doa_tawaf_sapu_jagat.mp3',
  doa_sai_shafa: '07_ayat_sai_shafa.mp3',
  doa_tahallul: '08_doa_tahallul.mp3',
  pilot_before_miqat: 'Pilot_announce_before_miqat.mp3',
  pilot_miqat: 'pilot_announce_miqat.mp3',
};

const prayerTracks = {
  intention: 'miqat_niat',
  talbiyah: 'talbiyah',
  tawhid: 'doa_wukuf',
  muzdalifah: 'muzdalifah',
  takbir: 'takbir_jumrah',
  rabbana: 'doa_tawaf',
  safa: 'doa_sai_shafa',
  tahallul: 'doa_tahallul',
};

const missing = 'File audio rekaman belum tersedia (taruh di public/audio/)';

export class AudioManager {
  constructor(effects, setStatus) {
    this.effects = effects;
    this.setStatus = setStatus;
    this.unavailable = new Set();
    this.muted = false;
    this.context = null;
    this.id = null;
  }

  select(prayer, stage) {
    const context = stage + '|' + prayer;
    if (this.context === context) return;
    this.context = context;
    this.id = prayerTracks[prayer] ?? null;
    void this.replay();
  }

  stop() {
    const clip = this.clip;
    this.clip = null;
    if (!clip) return;
    clip.pause();
    clip.currentTime = 0;
    clip.removeAttribute('src');
    clip.load();
  }

  setPaused(paused) {
    if (!this.clip || this.muted) return;
    if (paused) this.clip.pause();
    else void this.clip.play().catch(() => {});
  }

  clear() {
    this.stop();
    this.context = null;
    this.id = null;
    this.setStatus('');
  }

  completeStage(final) {
    this.clear();
    this.effects.play(final ? 'finish' : 'complete');
  }

  reset() {
    this.clear();
    this.unavailable.clear();
    this.muted = false;
    this.effects.reset();
  }

  toggle() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stop();
      this.setStatus('Suara bacaan dibisukan.');
    } else void this.replay();
  }

  async replay(retryMissing = false) {
    this.stop();
    const id = this.id;
    if (this.muted) {
      this.setStatus('Suara bacaan dibisukan.');
      return;
    }
    if (!id) {
      this.setStatus(this.context ? 'Bacaan ini tersedia dalam teks.' : '');
      return;
    }
    if (!retryMissing && this.unavailable.has(id)) {
      this.setStatus(missing);
      return;
    }
    this.setStatus('');
    const clip = new window.Audio(import.meta.env.BASE_URL + 'audio/' + recordings[id]);
    this.clip = clip;
    const handleError = () => {
      if (this.clip !== clip) return;
      this.unavailable.add(id);
      this.setStatus(missing);
      this.stop();
    };
    clip.addEventListener('error', handleError, { once: true });
    try {
      await clip.play();
      if (this.clip === clip) this.unavailable.delete(id);
    } catch (error) {
      if (this.clip !== clip) return;
      if (error.name === 'NotAllowedError') {
        this.setStatus('Tekan R atau pilih Putar / Ulangi untuk memulai rekaman.');
        this.stop();
      } else handleError();
    }
  }
}
