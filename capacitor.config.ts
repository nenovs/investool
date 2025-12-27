import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.investool.app',
  appName: 'Investool',
  webDir: 'public',
  server: {
    url: 'https://investool-v1.vercel.app/mobile', // Production Mobile URL
    cleartext: true
  },
  android: {
    allowMixedContent: true
  }
};

export default config;
