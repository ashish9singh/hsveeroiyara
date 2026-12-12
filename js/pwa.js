/**
 * ============================================================================
 * SARASWATI VIDYA NIKETAN, DHANARUA — PWA INSTALL & OFFLINE CONTROLLER
 * ============================================================================
 * Handles:
 *  1. Service Worker registration (/sw.js)
 *  2. Install prompt capture (beforeinstallprompt) for Chrome / Edge / Android
 *  3. iOS Safari Add-to-Home-Screen guide modal (#iosInstallModal)
 *  4. Online / Offline status banner (#offlineStatusBanner)
 */

let deferredPwaPrompt = null;

function isRunningStandalone() {
  return (
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true
  );
}

function isIosSafariDevice() {
  const ua = window.navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  const isWebKit = /WebKit/i.test(ua);
  const isCriOS = /CriOS|FxiOS|OPiOS|EdgiOS/i.test(ua);
  return isIos && isWebKit && !isCriOS;
}

function setPwaInstallButtonsVisible(visible) {
  const desktopBtn = document.getElementById('pwaInstallBtn');
  const mobileBtn = document.getElementById('pwaInstallBtnMobile');

  if (desktopBtn) {
    if (visible) {
      desktopBtn.classList.remove('hidden');
      desktopBtn.classList.add('inline-flex');
    } else {
      desktopBtn.classList.add('hidden');
      desktopBtn.classList.remove('inline-flex');
    }
  }

  if (mobileBtn) {
    if (visible) {
      mobileBtn.classList.remove('hidden');
      mobileBtn.classList.add('flex');
    } else {
      mobileBtn.classList.add('hidden');
      mobileBtn.classList.remove('flex');
    }
  }
}

function updateOfflineBanner() {
  const banner = document.getElementById('offlineStatusBanner');
  if (!banner) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }
}

function openIosInstallModal() {
  const modal = document.getElementById('iosInstallModal');
  if (!modal) return;
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeIosInstallModal() {
  const modal = document.getElementById('iosInstallModal');
  if (!modal) return;
  modal.classList.add('hidden');
  document.body.style.overflow = '';
}

async function triggerPwaInstall() {
  if (isRunningStandalone()) {
    setPwaInstallButtonsVisible(false);
    return;
  }

  if (deferredPwaPrompt) {
    try {
      deferredPwaPrompt.prompt();
      const choiceResult = await deferredPwaPrompt.userChoice;
      deferredPwaPrompt = null;
      if (choiceResult && choiceResult.outcome === 'accepted') {
        setPwaInstallButtonsVisible(false);
      }
    } catch (_err) {
      deferredPwaPrompt = null;
    }
    return;
  }

  if (isIosSafariDevice()) {
    openIosInstallModal();
  }
}

function initPwaFeatures() {
  // 1. Register Service Worker for offline shell & installability
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
        // Non-fatal in restricted preview environments
      });
    });
  }

  // 2. Listen for browser installability prompt
  if (!isRunningStandalone()) {
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      deferredPwaPrompt = event;
      setPwaInstallButtonsVisible(true);
    });

    // On iOS Safari, beforeinstallprompt is not fired — offer the guided modal
    if (isIosSafariDevice()) {
      setPwaInstallButtonsVisible(true);
    }
  } else {
    setPwaInstallButtonsVisible(false);
  }

  // 3. Hide install buttons once app is installed
  window.addEventListener('appinstalled', () => {
    deferredPwaPrompt = null;
    setPwaInstallButtonsVisible(false);
    closeIosInstallModal();
  });

  // 4. Online / Offline detection
  window.addEventListener('online', updateOfflineBanner);
  window.addEventListener('offline', updateOfflineBanner);
  updateOfflineBanner();
}
