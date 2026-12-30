import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.momentum.app',
  appName: 'Momentum',
  webDir: 'dist',
  backgroundColor: '#F9F6FC',
  android: {
    backgroundColor: '#F9F6FC',
    // En Android 15 (edge-to-edge obligatorio) reserva los márgenes de las
    // barras del sistema para que la interfaz no quede bajo el status bar.
    adjustMarginsForEdgeToEdge: 'auto',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_momentum',
      iconColor: '#69449E',
    },
  },
};

export default config;
