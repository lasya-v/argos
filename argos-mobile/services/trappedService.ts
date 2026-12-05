import { Vibration } from 'react-native';

let strobeInterval: ReturnType<typeof setInterval> | null = null;

// SOS Morse pattern (short-short-short, long-long-long)
const SOS_PATTERN = [200, 150, 200, 150, 200, 400, 500, 150, 500, 150, 500, 600];

/**
 * Start Trapped Mode:
 * - Toggles the rear camera torch on/off every 450ms for a visible SOS strobe
 * - Vibrates in a repeating SOS Morse pattern
 */
export async function startTrappedMode(onTorchToggle: (enabled: boolean) => void) {
  let torchOn = false;
  strobeInterval = setInterval(() => {
    torchOn = !torchOn;
    onTorchToggle(torchOn);
  }, 450);

  Vibration.vibrate(SOS_PATTERN, true);
}

/** Stop Trapped Mode flashlight strobe and SOS vibration. */
export async function stopTrappedMode(onTorchToggle: (enabled: boolean) => void) {
  if (strobeInterval) {
    clearInterval(strobeInterval);
    strobeInterval = null;
  }
  onTorchToggle(false);
  Vibration.cancel();
}
