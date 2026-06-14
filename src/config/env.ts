export interface EnvConfig {
  BACKEND_URL: string;
  API_VERSION: string;
  SYNC_INTERVAL: number; // in milliseconds
}

export const ENV: EnvConfig = {
  BACKEND_URL: 'https://api.gbacinku.com', // replace with actual URL
  API_VERSION: 'v1',
  SYNC_INTERVAL: 5 * 60 * 1000, // 5 minutes
};
