import { create } from 'zustand';
import { api } from '../lib/api';

interface User {
  id: string;
  username: string;
  email?: string;
  isAdmin: boolean;
}

interface UserState {
  currentUser: User | null;
  /** True once we've asked the server whether a session exists. */
  initialized: boolean;
  /** True when no accounts exist yet and the first-run setup screen should show. */
  needsSetup: boolean;
  initUser: () => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  setupAdmin: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const useUserStore = create<UserState>()((set) => ({
  currentUser: null,
  initialized: false,
  needsSetup: false,

  initUser: async () => {
    try {
      const user = await api.me();
      set({ currentUser: user, initialized: true, needsSetup: false });
    } catch {
      // Not signed in — find out if this is a fresh install
      try {
        const { needsSetup } = await api.getAuthStatus();
        set({ currentUser: null, initialized: true, needsSetup });
      } catch {
        set({ currentUser: null, initialized: true, needsSetup: false });
      }
    }
  },

  login: async (username, password) => {
    const user = await api.login({ username, password });
    set({ currentUser: user, needsSetup: false });
  },

  setupAdmin: async (username, password) => {
    const user = await api.setup({ username, password });
    set({ currentUser: user, needsSetup: false });
  },

  logout: async () => {
    try {
      await api.logout();
    } finally {
      set({ currentUser: null });
    }
  },
}));
