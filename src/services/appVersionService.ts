import { Platform } from 'react-native';
import api from './api';
import { CONFIG } from '../config';

export type UpdateType = 'force' | 'optional' | 'none';

export interface AppVersionCheckResponse {
  platform: string;
  currentVersion: string | null;
  latestVersion: string | null;
  minSupportedVersion: string | null;
  updateRequired: boolean;
  forceUpdate: boolean;
  optionalUpdate: boolean;
  updateType: UpdateType;
  title: string | null;
  message: string | null;
  storeUrl: string | null;
}

export async function checkAppVersion(): Promise<AppVersionCheckResponse | null> {
  try {
    const response = await api.get<AppVersionCheckResponse>('/app-version/check', {
      params: {
        platform: Platform.OS,
        version: CONFIG.APP_VERSION,
      },
    });
    return response.data;
  } catch (error) {
    console.warn('Failed to check app version:', error);
    return null;
  }
}
