import { createAudioPlayer, setAudioModeAsync, AudioPlayer } from 'expo-audio';
import { Platform } from 'react-native';

// Require sound assets
const alertSoundAsset = require('../../assets/sounds/order_alert.wav');
const updateSoundAsset = require('../../assets/sounds/order_update.wav');

let alertPlayer: AudioPlayer | null = null;
let updatePlayer: AudioPlayer | null = null;
let isAudioModeConfigured = false;

/**
 * Configure global audio mode (e.g. play in silent mode)
 */
export const initAudio = async () => {
  try {
    if (!isAudioModeConfigured) {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
      });
      isAudioModeConfigured = true;
    }
  } catch (error) {
    console.warn('Could not set audio mode:', error);
  }

  try {
    if (!alertPlayer) {
      alertPlayer = createAudioPlayer(alertSoundAsset);
    }
  } catch (error) {
    console.warn('Could not initialize alert sound player:', error);
  }

  try {
    if (!updatePlayer) {
      updatePlayer = createAudioPlayer(updateSoundAsset);
    }
  } catch (error) {
    console.warn('Could not initialize update sound player:', error);
  }
};

/**
 * Web Audio API synthesizer fallback
 */
const playWebTone = (frequencies: number[], noteDuration = 0.25) => {
  try {
    if (typeof window !== 'undefined' && (window.AudioContext || (window as any).webkitAudioContext)) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      let startTime = ctx.currentTime;

      frequencies.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime + index * 0.12);

        gain.gain.setValueAtTime(0.2, startTime + index * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + index * 0.12 + noteDuration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime + index * 0.12);
        osc.stop(startTime + index * 0.12 + noteDuration);
      });
    }
  } catch (e) {
    console.log('Web audio tone triggered fallback:', e);
  }
};

let lastAlertTime = 0;
let lastUpdateTime = 0;
const SOUND_DEBOUNCE_MS = 400;

/**
 * Play sound track ONLY for NEW orders received (Order Placed)
 */
export const playOrderAlertSound = async () => {
  const now = Date.now();
  if (now - lastAlertTime < 1000) {
    return;
  }
  lastAlertTime = now;

  try {
    await initAudio();
    if (alertPlayer) {
      try {
        await alertPlayer.seekTo(0);
      } catch (_) {}
      alertPlayer.play();
      return;
    }
  } catch (error) {
    console.warn('Error playing alert sound track via expo-audio:', error);
  }

  // Web / fallback synthesis (cheerful 4-note chime: D5, F#5, A5, D6)
  playWebTone([587.33, 739.99, 880.0, 1174.66], 0.35);
};

/**
 * Disabled: Order updates and status transitions should remain silent.
 */
export const playOrderUpdateSound = async () => {
  // Intentionally silent - sounds only play when a new order is received
};

/**
 * Backwards compatible alias for order sound alert
 */
export const playOrderChime = () => {
  playOrderAlertSound();
};

