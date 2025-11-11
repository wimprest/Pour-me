import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api } from '../lib/api';

interface User {
  id: string;
  username: string;
  email?: string;
}

interface UserState {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  initUser: () => Promise<void>;
  logout: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      currentUser: null,

      setCurrentUser: (user) => set({ currentUser: user }),

      initUser: async () => {
        const state = get();

        // If user already exists in store, we're done
        if (state.currentUser) {
          return;
        }

        try {
          // Try to get users from API
          const users = await api.getUsers();

          if (users && users.length > 0) {
            // Use first user (in a real app, you'd have login)
            set({ currentUser: users[0] });
          } else {
            // Create a default user
            const newUser = await api.createUser({
              username: 'default',
              email: 'user@pourme.app',
            });
            set({ currentUser: newUser });
          }
        } catch (error) {
          console.error('Failed to initialize user:', error);
          // Create offline-first user
          set({
            currentUser: {
              id: 'offline-user',
              username: 'Offline User',
            },
          });
        }
      },

      logout: () => set({ currentUser: null }),
    }),
    {
      name: 'pour-me-user',
    }
  )
);
