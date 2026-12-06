import { Howl, Howler } from 'howler';

type SfxKey = 'click' | 'hop' | 'dice' | 'good' | 'bad' | 'bounce' | 'goal';

class AudioManager {
  private bgm: Howl | null = null;
  private sfx: Partial<Record<SfxKey, Howl>> = {};
  private muted = false;
  private unlocked = false;
  private bgmStarted = false;

  init(): void {
    if (this.bgm) return;
    try {
      this.bgm = new Howl({
        src: ['assets/audio/bgm.wav'],
        loop: true,
        volume: 0.24,
        preload: true,
      });

      const sfxDefs: Record<SfxKey, { src: string; vol: number }> = {
        click: { src: 'assets/audio/click.wav', vol: 0.45 },
        hop: { src: 'assets/audio/hop.wav', vol: 0.42 },
        dice: { src: 'assets/audio/dice_roll.wav', vol: 0.5 },
        good: { src: 'assets/audio/good_event.wav', vol: 0.5 },
        bad: { src: 'assets/audio/bad_event.wav', vol: 0.45 },
        bounce: { src: 'assets/audio/bounce.wav', vol: 0.45 },
        goal: { src: 'assets/audio/goal.wav', vol: 0.58 },
      };

      for (const [key, def] of Object.entries(sfxDefs) as Array<[SfxKey, { src: string; vol: number }]>) {
        this.sfx[key] = new Howl({
          src: [def.src],
          volume: def.vol,
          preload: true,
        });
      }
    } catch {
      // Safe fallback if audio decoder unavailable
    }
  }

  unlockAndStartBgm(): void {
    this.init();
    if (!this.unlocked) {
      this.unlocked = true;
      try {
        if (Howler.ctx && Howler.ctx.state === 'suspended') {
          void Howler.ctx.resume();
        }
      } catch {
        // Ignore resume failure
      }
    }
    if (!this.bgmStarted && this.bgm && !this.muted) {
      try {
        this.bgm.play();
        this.bgmStarted = true;
      } catch {
        // Ignore play failure
      }
    }
  }

  play(key: SfxKey): void {
    if (this.muted || !this.unlocked) return;
    try {
      this.sfx[key]?.play();
    } catch {
      // Ignore
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      Howler.mute(this.muted);
    } catch {
      // Ignore
    }
    if (!this.muted && this.unlocked && this.bgm && !this.bgmStarted) {
      try {
        this.bgm.play();
        this.bgmStarted = true;
      } catch {
        // Ignore
      }
    }
    return this.muted;
  }

  isMuted(): boolean {
    return this.muted;
  }
}

export const audio = new AudioManager();
