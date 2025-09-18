import { create } from 'zustand';
import api, { setAuthToken } from '../lib/api';
import { googleSignIn, onAuth, logout } from '../lib/firebase';

interface AuthState {
  user?: { id: string; username: string };
  token?: string;
  error?: string;
  loading?: boolean;
  login: (username?: string) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuth = create<AuthState>((set) => ({
  user: undefined,
  token: undefined,
  error: undefined,
  loading: false,
  login: async (username?: string) => {
    try {
      set({ loading: true, error: undefined });
      let displayName = username;
      if (!displayName) {
        const u = await googleSignIn();
        displayName = u.displayName || 'user';
      }
      const { data } = await api.post('/auth/login', { username: displayName });
      set({ user: data.user, token: data.token, loading: false, error: undefined });
      setAuthToken(data.token);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
    } catch (error: any) {
      console.error('Login error:', error);
      set({ loading: false, error: error.message || 'Login failed. Please try again.' });
    }
  },
  logout: async () => { 
    try {
      await logout(); 
      set({ user: undefined, token: undefined, error: undefined, loading: false }); 
      setAuthToken(undefined); 
      localStorage.clear(); 
    } catch (error: any) {
      console.error('Logout error:', error);
      set({ error: error.message || 'Logout failed' });
    }
  },
  clearError: () => set({ error: undefined })
}));

// bootstrap
const token = localStorage.getItem('token') || undefined;
const user = localStorage.getItem('user');
if (token) setAuthToken(token);
if (user) (useAuth as any).setState({ user: JSON.parse(user), token });

// keep in sync with Firebase auth state
onAuth((u)=>{
  if (!u) return;
  const existing = (useAuth.getState() as any).user;
  if (!existing) {
    (async()=>{
      const res = await api.post('/auth/login', { username: u.displayName });
      setAuthToken(res.data.token);
      (useAuth as any).setState({ user: res.data.user, token: res.data.token });
    })();
  }
});
