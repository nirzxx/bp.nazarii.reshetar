import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const LANGUAGE_STORAGE_KEY = 'tech-elearn-language';

export type AppLanguage = 'uk' | 'sk' | 'en';

export async function getStoredLanguage(): Promise<AppLanguage | null> {
  if (Platform.OS === 'web') {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LANGUAGE_STORAGE_KEY) : null;
    if (raw === 'uk' || raw === 'sk' || raw === 'en') return raw;
    return null;
  }

  const isAvailable = await SecureStore.isAvailableAsync();
  if (!isAvailable) return null;
  const raw = await SecureStore.getItemAsync(LANGUAGE_STORAGE_KEY);
  if (raw === 'uk' || raw === 'sk' || raw === 'en') return raw;
  return null;
}

export async function setStoredLanguage(language: AppLanguage): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    }
    return;
  }

  const isAvailable = await SecureStore.isAvailableAsync();
  if (!isAvailable) return;
  await SecureStore.setItemAsync(LANGUAGE_STORAGE_KEY, language);
}
