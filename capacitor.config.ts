import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.investool.app',
  appName: 'Investool',
  webDir: 'public', // Placeholder, we rely on server url
  server: {
    url: 'https://investool-v1.vercel.app/mobile', // Point directly to Mobile Route
    cleartext: true
  },
  android: {
    allowMixedContent: true
  }
};

export default config;
