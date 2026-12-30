import { registerSW } from 'virtual:pwa-register';

registerSW({ immediate: true });

// If the app is opened from an installed shortcut while offline, make sure
// the hash router has a sensible default.
if (!window.location.hash) {
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#/hoy`);
}
