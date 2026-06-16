import { create } from 'zustand';
import type { SystemSettings } from '@/types';
import { getSettings, saveSettings } from '@/utils/storage';
import { generateId } from '@/utils/id';

interface SettingsStore {
  settings: SystemSettings;
  loadSettings: () => void;
  updateSettings: (updates: Partial<SystemSettings>) => void;
}

const defaultSettings: SystemSettings = {
  id: '',
  stockWarningThreshold: 10,
  expiryWarningDays: 7,
  updatedAt: '',
};

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  settings: defaultSettings,

  loadSettings: () => {
    const saved = getSettings();
    if (saved) {
      set({ settings: saved });
    } else {
      const newSettings: SystemSettings = {
        ...defaultSettings,
        id: generateId(),
        updatedAt: new Date().toISOString(),
      };
      saveSettings(newSettings);
      set({ settings: newSettings });
    }
  },

  updateSettings: (updates) => {
    const { settings } = get();
    const updated: SystemSettings = {
      ...settings,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    saveSettings(updated);
    set({ settings: updated });
  },
}));
