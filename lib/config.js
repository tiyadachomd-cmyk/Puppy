const REQUIRED = [
  'LINE_CHANNEL_SECRET',
  'LINE_CHANNEL_ACCESS_TOKEN',
  'ANTHROPIC_API_KEY',
  'GOOGLE_SCRIPT_URL',
];

export const missingEnv = () => REQUIRED.filter((name) => !process.env[name]);
