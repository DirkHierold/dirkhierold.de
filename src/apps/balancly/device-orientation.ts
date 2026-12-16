import { applyDeadzone } from '@/game/math';

/** iOS 13+ exposes a permission request on DeviceOrientationEvent that is not in the DOM typings. */
type DeviceOrientationEventWithPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

/** Turns device tilt into an acceleration for the player ball. */
export class DeviceOrientationController {
  private gamma = 0; // left/right tilt (-90 to 90)
  private beta = 0; // front/back tilt (-180 to 180)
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
      this.gamma = applyDeadzone(event.gamma, this.deadzone);
      this.beta = applyDeadzone(event.beta, this.deadzone);
    }
  };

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
