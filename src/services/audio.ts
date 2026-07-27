import { Sound } from '../types';

class SynthesizerEngine {
  private ctx: AudioContext | null = null;
  private activeSounds: Record<string, {
    gainNode: GainNode;
    sources: (AudioBufferSourceNode | OscillatorNode | BiquadFilterNode)[];
    volume: number;
    intervalId?: any;
    lfo?: OscillatorNode;
  }> = {};

  private initContext() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(type: 'white' | 'brown'): AudioBuffer {
    const ctx = this.initContext();
    const bufferSize = ctx.sampleRate * 4; // 4 second loop
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'white') {
        data[i] = white;
      } else {
        // Brown noise
        data[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = data[i];
        data[i] *= 3.5; // Amplify deep frequencies
      }
    }
    return buffer;
  }

  public play(soundId: string, type: string, volume: number = 0.5) {
    try {
      const ctx = this.initContext();
      this.stop(soundId);

      const mainGain = ctx.createGain();
      mainGain.gain.setValueAtTime(volume, ctx.currentTime);
      mainGain.connect(ctx.destination);

      const sources: any[] = [];
      let intervalId: any = undefined;

      const lowerType = type.toLowerCase();

      if (lowerType.includes('rain')) {
        // Rain is a deep low brown noise floor + crackles
        const brownNoise = ctx.createBufferSource();
        brownNoise.buffer = this.createNoiseBuffer('brown');
        brownNoise.loop = true;

        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.setValueAtTime(800, ctx.currentTime);

        brownNoise.connect(lowpass);
        lowpass.connect(mainGain);
        brownNoise.start();
        sources.push(brownNoise, lowpass);

        // Crackles (drops hitting leaves)
        intervalId = setInterval(() => {
          if (!this.ctx || mainGain.gain.value === 0) return;
          const dropTime = this.ctx.currentTime;
          
          // Tiny pulse bandpass noise click
          const clickSrc = this.ctx.createBufferSource();
          clickSrc.buffer = this.createNoiseBuffer('white');
          
          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(2000 + Math.random() * 3000, dropTime);
          bp.Q.setValueAtTime(8, dropTime);

          const clickGain = this.ctx.createGain();
          // Short decay
          clickGain.gain.setValueAtTime(0, dropTime);
          clickGain.gain.linearRampToValueAtTime(0.08 * Math.random(), dropTime + 0.005);
          clickGain.gain.exponentialRampToValueAtTime(0.0001, dropTime + 0.04);

          clickSrc.connect(bp);
          bp.connect(clickGain);
          clickGain.connect(mainGain);
          
          clickSrc.start(dropTime);
          // Auto cleanup of the temporary source node after 0.1s
          setTimeout(() => {
            try { clickSrc.stop(); } catch(e){}
          }, 100);
        }, 120);

      } else if (lowerType.includes('ocean') || lowerType.includes('wave')) {
        // Ocean is white noise sweep with slow LFO
        const whiteNoise = ctx.createBufferSource();
        whiteNoise.buffer = this.createNoiseBuffer('white');
        whiteNoise.loop = true;

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(350, ctx.currentTime);

        // Slow modulation of lowpass frequency to mimic wave swell
        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.12, ctx.currentTime); // 1 cycle per ~8 seconds

        const lfoGain = ctx.createGain();
        lfoGain.gain.setValueAtTime(180, ctx.currentTime); // sweep range

        lfo.connect(lfoGain);
        lfoGain.connect(lp.frequency);
        
        whiteNoise.connect(lp);
        lp.connect(mainGain);

        lfo.start();
        whiteNoise.start();
        sources.push(whiteNoise, lp, lfo);

      } else if (lowerType.includes('bowl') || lowerType.includes('bell') || lowerType.includes('zen')) {
        // Bell or singing bowls at 220Hz with soft detuned harmonics
        const frequencies = [220, 440, 660, 882, 1100, 1540];
        const oscList: OscillatorNode[] = [];

        frequencies.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f + (Math.random() * 2 - 1), ctx.currentTime);

          const subGain = ctx.createGain();
          const amp = idx === 0 ? 0.4 : 0.15 / idx; // Lower volume for higher harmonics
          subGain.gain.setValueAtTime(amp, ctx.currentTime);

          osc.connect(subGain);
          subGain.connect(mainGain);
          osc.start();
          oscList.push(osc);
        });

        // Trigger singing bowl chime periodically (every 10 seconds)
        intervalId = setInterval(() => {
          if (!this.ctx || mainGain.gain.value === 0) return;
          const strikeTime = this.ctx.currentTime;
          
          frequencies.forEach((f, idx) => {
            const osc = this.ctx!.createOscillator();
            osc.type = 'sine';
            // Slow detuned sweep
            osc.frequency.setValueAtTime(f + (Math.random() * 1.5 - 0.75), strikeTime);

            const bowlGain = this.ctx!.createGain();
            const amp = idx === 0 ? 0.35 : 0.1 / idx;

            bowlGain.gain.setValueAtTime(0, strikeTime);
            bowlGain.gain.linearRampToValueAtTime(amp, strikeTime + 0.1);
            // Long ringing decay
            bowlGain.gain.exponentialRampToValueAtTime(0.0001, strikeTime + 8 + (idx * 2));

            osc.connect(bowlGain);
            bowlGain.connect(mainGain);
            osc.start(strikeTime);

            setTimeout(() => {
              try { osc.stop(); } catch(e){}
            }, 15000);
          });
        }, 12000);

        sources.push(...oscList);

      } else if (lowerType.includes('forest') || lowerType.includes('nature') || lowerType.includes('birds')) {
        // Forest wind/brown noise + birds chirping at random times
        const wind = ctx.createBufferSource();
        wind.buffer = this.createNoiseBuffer('brown');
        wind.loop = true;

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(500, ctx.currentTime);

        wind.connect(lp);
        lp.connect(mainGain);
        wind.start();
        sources.push(wind, lp);

        // Birds chirping
        intervalId = setInterval(() => {
          if (!this.ctx || mainGain.gain.value === 0 || Math.random() > 0.6) return;
          const chirpTime = this.ctx.currentTime;

          const baseF = 1500 + Math.random() * 1200;
          const chirpCount = 2 + Math.floor(Math.random() * 3);

          let relativeStart = 0;
          for (let i = 0; i < chirpCount; i++) {
            const osc = this.ctx!.createOscillator();
            osc.type = 'sine';
            
            // Chirpy upward frequency sweep
            osc.frequency.setValueAtTime(baseF, chirpTime + relativeStart);
            osc.frequency.exponentialRampToValueAtTime(baseF + 600, chirpTime + relativeStart + 0.08);

            const chirpGain = this.ctx!.createGain();
            chirpGain.gain.setValueAtTime(0, chirpTime + relativeStart);
            chirpGain.gain.linearRampToValueAtTime(0.05, chirpTime + relativeStart + 0.01);
            chirpGain.gain.exponentialRampToValueAtTime(0.0001, chirpTime + relativeStart + 0.08);

            osc.connect(chirpGain);
            chirpGain.connect(mainGain);
            osc.start(chirpTime + relativeStart);

            setTimeout(() => {
              try { osc.stop(); } catch(e){}
            }, (relativeStart + 0.15) * 1000);

            relativeStart += 0.15 + Math.random() * 0.1;
          }
        }, 4000);

      } else if (lowerType.includes('binaural') || lowerType.includes('study') || lowerType.includes('alpha')) {
        // Binaural beats (L: 120Hz, R: 128Hz -> 8.0Hz Alpha wave for calm focus)
        const merger = ctx.createChannelMerger(2);

        // Left Channel
        const oscL = ctx.createOscillator();
        oscL.type = 'sine';
        oscL.frequency.setValueAtTime(120, ctx.currentTime);
        const gainL = ctx.createGain();
        gainL.gain.setValueAtTime(0.5, ctx.currentTime);
        oscL.connect(gainL);
        gainL.connect(merger, 0, 0);

        // Right Channel
        const oscR = ctx.createOscillator();
        oscR.type = 'sine';
        oscR.frequency.setValueAtTime(128, ctx.currentTime); // 8Hz beat
        const gainR = ctx.createGain();
        gainR.gain.setValueAtTime(0.5, ctx.currentTime);
        oscR.connect(gainR);
        gainR.connect(merger, 0, 1);

        // Soft sub-rumble brown background
        const brown = ctx.createBufferSource();
        brown.buffer = this.createNoiseBuffer('brown');
        brown.loop = true;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(150, ctx.currentTime);
        const brownGain = ctx.createGain();
        brownGain.gain.setValueAtTime(0.4, ctx.currentTime);

        brown.connect(lp);
        lp.connect(brownGain);
        brownGain.connect(mainGain);

        merger.connect(mainGain);
        
        oscL.start();
        oscR.start();
        brown.start();
        
        sources.push(oscL, oscR, gainL, gainR, brown, lp, brownGain);

      } else {
        // Fallback: standard deep brown noise (Zen meditation floor)
        const fallback = ctx.createBufferSource();
        fallback.buffer = this.createNoiseBuffer('brown');
        fallback.loop = true;
        
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(300, ctx.currentTime);

        fallback.connect(lp);
        lp.connect(mainGain);
        fallback.start();
        sources.push(fallback, lp);
      }

      this.activeSounds[soundId] = {
        gainNode: mainGain,
        sources,
        volume,
        intervalId
      };
    } catch (e) {
      console.error('Synthesizer playback error:', e);
    }
  }

  public setVolume(soundId: string, volume: number) {
    const sound = this.activeSounds[soundId];
    if (sound) {
      sound.volume = volume;
      const targetGain = sound.gainNode.gain;
      if (this.ctx) {
        targetGain.linearRampToValueAtTime(volume, this.ctx.currentTime + 0.1);
      } else {
        targetGain.setValueAtTime(volume, 0);
      }
    }
  }

  public stop(soundId: string) {
    const sound = this.activeSounds[soundId];
    if (sound) {
      if (sound.intervalId) {
        clearInterval(sound.intervalId);
      }
      sound.sources.forEach(source => {
        try {
          (source as any).stop();
        } catch (e) {
          // Some might be filter nodes, or already stopped
        }
      });
      try {
        sound.gainNode.disconnect();
      } catch (e) {}
      delete this.activeSounds[soundId];
    }
  }

  public stopAll() {
    Object.keys(this.activeSounds).forEach(soundId => this.stop(soundId));
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.suspend();
    }
  }
}

export const audioEngine = new SynthesizerEngine();
