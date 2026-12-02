import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.genti.promptlab',
  appName: 'Gemini Prompt Lab',
  webDir: 'dist/gemini-prompt-lab/browser',
  plugins: {
    CapacitorSQLite: {
      androidIsEncryption: false,
    },
  },
};

export default config;
