import Phaser from 'phaser';
export class ResizeManager {
  private static instance: ResizeManager;
  private currentScene: Phaser.Scene | null = null;
  private resizeCallback: (() => void) | null = null;
  private resizeHandler: (() => void) | null = null;
  private orientationHandler: (() => void) | null = null;
  private isListenerSetup: boolean = false;

  static getInstance(): ResizeManager {
    if (!ResizeManager.instance) {
      ResizeManager.instance = new ResizeManager();
    }
    return ResizeManager.instance;
  }

  initialize(scene: Phaser.Scene, callback?: () => void) {
    this.currentScene = scene;
    this.resizeCallback = callback || null;
    this.setupResizeListener();
    this.handleResize(); // Initial resize
  }

  updateScene(scene: Phaser.Scene, callback?: () => void) {
    this.currentScene = scene;
    this.resizeCallback = callback || null;
  }



  private setupResizeListener() {
    if (this.isListenerSetup) {
      return; // Already setup
    }

    this.resizeHandler = () => {
      this.handleResize();
    };

    window.addEventListener('resize', this.resizeHandler);
    this.orientationHandler = () => {
      setTimeout(() => this.handleResize(), 100);
    };
    window.addEventListener('orientationchange', this.orientationHandler);
    this.isListenerSetup = true;
  }

  private handleResize() {
    if (!this.currentScene) return;

    this.currentScene.scale.refresh();

    if (this.resizeCallback) {
      this.resizeCallback();
    }
  }

  triggerResize() {
    this.handleResize();
  }

  destroy() {
    if (this.resizeHandler && this.isListenerSetup) {
      window.removeEventListener('resize', this.resizeHandler);
      if (this.orientationHandler) window.removeEventListener('orientationchange', this.orientationHandler);
      this.isListenerSetup = false;
    }
    this.currentScene = null;
    this.resizeCallback = null;
    this.resizeHandler = null;
    this.orientationHandler = null;
  }
}