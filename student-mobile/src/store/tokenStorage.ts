import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

type StoredAuth = {
  accessToken: string | null;
  refreshToken: string | null;
};

const AUTH_STORAGE_KEY = 'tech-elearn.auth.tokens';

function parseStored(raw: string | null): StoredAuth | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredAuth;
    return {
      accessToken: parsed.accessToken || null,
      refreshToken: parsed.refreshToken || null,
    };
  } catch (_err) {
    return null;
  }
}

export async function loadStoredAuthTokens(): Promise<StoredAuth | null> {
  if (Platform.OS === 'web') {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(AUTH_STORAGE_KEY) : null;
    return parseStored(raw);
  }

  const isAvailable = await SecureStore.isAvailableAsync();
  if (!isAvailable) return null;
  const raw = await SecureStore.getItemAsync(AUTH_STORAGE_KEY);
  return parseStored(raw);
}

export async function saveStoredAuthTokens(tokens: StoredAuth): Promise<void> {
  const value = JSON.stringify(tokens);

  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AUTH_STORAGE_KEY, value);
    }
    return;
  }

  const isAvailable = await SecureStore.isAvailableAsync();
  if (!isAvailable) return;
  await SecureStore.setItemAsync(AUTH_STORAGE_KEY, value);
}

export async function clearStoredAuthTokens(): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
    return;
  }

  const isAvailable = await SecureStore.isAvailableAsync();
  if (!isAvailable) return;
  await SecureStore.deleteItemAsync(AUTH_STORAGE_KEY);
}
