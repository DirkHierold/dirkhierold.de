import { applyDeadzone } from '@/game/math';
import { TiltReference } from '@/game/tilt';

/** iOS 13+ exposes a permission request on DeviceOrientationEvent that is not in the DOM typings. */
type DeviceOrientationEventWithPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

/** Turns device tilt, relative to the position at game start, into an acceleration for the player ball. */
export class DeviceOrientationController {
  private gamma = 0; // left/right tilt in degrees, relative to the rest position
  private beta = 0; // front/back tilt in degrees, relative to the rest position
  private reference = new TiltReference();
  private deadzone: number;
  private isActive = false;
  private permissionGranted = false;

  constructor(deadzone = 5) {
    this.deadzone = deadzone;
  }

  /** Must be called from a user gesture: iOS shows its permission dialog only then. */
  async requestPermission(): Promise<boolean> {
    if (!('DeviceOrientationEvent' in window)) return false;

    const event = DeviceOrientationEvent as DeviceOrientationEventWithPermission;
    if (typeof event.requestPermission === 'function') {
      try {
        if ((await event.requestPermission()) !== 'granted') return false;
      } catch (error) {
        console.error('Error requesting DeviceOrientation permission:', error);
        return false;
      }
    }

    this.permissionGranted = true;
    this.start();
    return true;
  }

  private start(): void {
    if (this.isActive) return;
    window.addEventListener('deviceorientation', this.handleOrientation);
    this.isActive = true;
  }

  stop(): void {
    if (!this.isActive) return;
    window.removeEventListener('deviceorientation', this.handleOrientation);
    this.isActive = false;
  }

  private handleOrientation = (event: DeviceOrientationEvent): void => {
    if (event.gamma !== null && event.beta !== null) {
      const tilt = this.reference.tilt(event.beta, event.gamma);
      this.gamma = applyDeadzone(tilt.x, this.deadzone);
      this.beta = applyDeadzone(tilt.y, this.deadzone);
    }
  };

  /** The next reading becomes the rest position, so the game can be played sitting or lying down. */
  recalibrate(): void {
    this.reference.reset();
    this.gamma = 0;
    this.beta = 0;
  }

  getAcceleration(): { x: number; y: number } {
    const maxTilt = 45; // degrees for full acceleration
    const accelerationScale = 500; // pixels per second squared
    return {
      x: (this.gamma / maxTilt) * accelerationScale,
      y: (this.beta / maxTilt) * accelerationScale,
    };
  }

  isPermissionGranted(): boolean {
    return this.permissionGranted;
  }
}
