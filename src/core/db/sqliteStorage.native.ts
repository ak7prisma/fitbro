import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StateStorage } from 'zustand/middleware';

type KvStore = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

let nativeStorePromise: Promise<KvStore> | null = null;

function getNativeStore(): Promise<KvStore> {
  if (!nativeStorePromise) {
    nativeStorePromise = import('expo-sqlite/kv-store').then(
      (module) => module.default as KvStore
    );
  }
  return nativeStorePromise;
}

/**
 * StateStorage backed by SQLite (`expo-sqlite/kv-store`).
 * Native-only implementation.
 */
export const sqliteStateStorage: StateStorage = {
  getItem: async (name) => {
    try {
      const storage = await getNativeStore();
      const value = await storage.getItem(name);
      if (value !== null) return value;
      const legacy = await AsyncStorage.getItem(name).catch(() => null);
      if (legacy !== null) {
        await storage.setItem(name, legacy);
      }
      return legacy;
    } catch {
      return AsyncStorage.getItem(name);
    }
  },

  setItem: async (name, value) => {
    try {
      const storage = await getNativeStore();
      await storage.setItem(name, value);
    } catch {
      await AsyncStorage.setItem(name, value);
    }
  },

  removeItem: async (name) => {
    try {
      const storage = await getNativeStore();
      await storage.removeItem(name);
    } catch {
      await AsyncStorage.removeItem(name);
    }
  },
};
