import { createContext, useContext } from 'react';
import { DEFAULT_SETTINGS, type Settings } from './storage';

export interface SettingsCtx {
  settings: Settings;
  setSettings: (s: Settings) => void;
  /** Hash-router navigation, e.g. navigate('/codex'). */
  navigate: (path: string) => void;
  /** Opens one of the app dialogs from anywhere (footer, pages). */
  openDialog: (d: 'help' | 'stats' | 'settings') => void;
}

export const SettingsContext = createContext<SettingsCtx>({
  settings: DEFAULT_SETTINGS,
  setSettings: () => {},
  navigate: () => {},
  openDialog: () => {},
});

export const useSettings = () => useContext(SettingsContext);
