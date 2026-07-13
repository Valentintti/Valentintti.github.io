import { create } from 'zustand';
import { migrateUserConfig, type AppSettings, type UserConfig } from '../types/config';
import type { LabReport } from '../types/report';
import type { Session } from '../types/training';
import {
  clearDatabase,
  deleteReport,
  deleteSession,
  getReports,
  getSessions,
  putReport,
  putSession,
} from '../storage/indexedDb';

const CONFIG_KEY = 'tt-aiming:user-config:v2';
const LEGACY_CONFIG_KEY = 'tt-aiming:user-config:v1';
const SETTINGS_KEY = 'tt-aiming:settings:v1';
const read = <T>(key: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
};
const readUserConfig = () =>
  migrateUserConfig(read<unknown>(CONFIG_KEY) ?? read<unknown>(LEGACY_CONFIG_KEY));
interface AppState {
  hydrated: boolean;
  userConfig: UserConfig | null;
  settings: AppSettings;
  sessions: Session[];
  reports: LabReport[];
  setUserConfig(config: UserConfig): void;
  setSettings(settings: AppSettings): void;
  addSession(session: Session): void;
  addReport(report: LabReport): void;
  clearRuntime(): void;
  hydrate(): Promise<void>;
  removeSession(id: string): Promise<void>;
  removeReport(id: string): Promise<void>;
  clearAll(): Promise<void>;
}
export const useAppStore = create<AppState>((set) => ({
  hydrated: false,
  userConfig: typeof localStorage === 'undefined' ? null : readUserConfig(),
  settings:
    typeof localStorage === 'undefined'
      ? { reducedMotion: false, soundEnabled: true }
      : (read<AppSettings>(SETTINGS_KEY) ?? { reducedMotion: false, soundEnabled: true }),
  sessions: [],
  reports: [],
  setUserConfig: (userConfig) => {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(userConfig));
    set({ userConfig });
  },
  setSettings: (settings) => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    set({ settings });
  },
  addSession: (session) => {
    void putSession(session);
    set((state) => ({
      sessions: [...state.sessions.filter((item) => item.id !== session.id), session],
    }));
  },
  addReport: (report) => {
    void putReport(report);
    set((state) => ({
      reports: [...state.reports.filter((item) => item.id !== report.id), report],
    }));
  },
  clearRuntime: () => set({ sessions: [], reports: [] }),
  hydrate: async () => {
    try {
      const [sessions, reports] = await Promise.all([getSessions(), getReports()]);
      set({ sessions, reports, hydrated: true });
    } catch {
      set({ hydrated: true });
    }
  },
  removeSession: async (id) => {
    await deleteSession(id);
    set((state) => ({ sessions: state.sessions.filter((item) => item.id !== id) }));
  },
  removeReport: async (id) => {
    await deleteReport(id);
    set((state) => ({ reports: state.reports.filter((item) => item.id !== id) }));
  },
  clearAll: async () => {
    await clearDatabase();
    set({ sessions: [], reports: [] });
  },
}));
