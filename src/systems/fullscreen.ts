export interface FullscreenState {
  isNativeFullscreen: boolean;
  isZenMode: boolean;
  isActive: boolean;
  isNativeSupported: boolean;
  isTouchEnvironment: boolean;
}

type FullscreenListener = (state: FullscreenState) => void;

interface WebkitDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface WebkitElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

class FullscreenManager {
  private zenMode = false;
  private readonly listeners = new Set<FullscreenListener>();

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('fullscreenchange', this.emit);
      document.addEventListener('webkitfullscreenchange', this.emit);
    }
  }

  public isTouchDevice(): boolean {
    if (typeof window === 'undefined') return false;
    return (
      navigator.maxTouchPoints > 0 || window.matchMedia?.('(pointer: coarse)').matches === true
    );
  }

  public isNativeFullscreen(): boolean {
    if (typeof document === 'undefined') return false;
    const doc = document as WebkitDocument;
    return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
  }

  public isNativeSupported(): boolean {
    if (typeof document === 'undefined') return false;
    const doc = document as WebkitDocument;
    const root = doc.documentElement as WebkitElement;
    // Note: iPadOS Safari in non-standalone mode often lacks fullscreenEnabled or silently rejects
    return Boolean(
      doc.fullscreenEnabled ||
      doc.webkitFullscreenEnabled ||
      (typeof root.requestFullscreen === 'function' && !this.isIosSafariTab()),
    );
  }

  private isIosSafariTab(): boolean {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    const isIpadOrIos =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isStandalone =
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true ||
      window.matchMedia?.('(display-mode: standalone)').matches === true;
    return isIpadOrIos && !isStandalone;
  }

  public getState(): FullscreenState {
    const isNative = this.isNativeFullscreen();
    return {
      isNativeFullscreen: isNative,
      isZenMode: this.zenMode,
      isActive: isNative || this.zenMode,
      isNativeSupported: this.isNativeSupported(),
      isTouchEnvironment: this.isTouchDevice(),
    };
  }

  public subscribe(listener: FullscreenListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit = (): void => {
    const state = this.getState();
    for (const l of this.listeners) {
      l(state);
    }
  };

  public async toggle(): Promise<{ mode: 'native' | 'zen' | 'off'; iosHint?: boolean }> {
    if (typeof document === 'undefined') return { mode: 'off' };

    // Exit active fullscreen or zen mode
    if (this.isNativeFullscreen()) {
      const doc = document as WebkitDocument;
      try {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } catch {
        // ignore exit errors
      }
      this.zenMode = false;
      this.emit();
      return { mode: 'off' };
    }

    if (this.zenMode) {
      this.zenMode = false;
      this.emit();
      return { mode: 'off' };
    }

    // Try native Fullscreen API first when not blocked by iPadOS tab browser
    if (this.isNativeSupported()) {
      const root = document.documentElement as WebkitElement;
      try {
        if (root.requestFullscreen) {
          await root.requestFullscreen({ navigationUI: 'hide' });
          this.emit();
          return { mode: 'native' };
        }
        if (root.webkitRequestFullscreen) {
          await root.webkitRequestFullscreen();
          this.emit();
          return { mode: 'native' };
        }
      } catch {
        // Fall through cleanly to Zen Mode
      }
    }

    // iPadOS / fallback Zen Mode
    this.zenMode = true;
    this.emit();
    return { mode: 'zen', iosHint: this.isIosSafariTab() };
  }

  public exitZen(): void {
    if (!this.zenMode) return;
    this.zenMode = false;
    this.emit();
  }
}

export const fullscreenManager = new FullscreenManager();
