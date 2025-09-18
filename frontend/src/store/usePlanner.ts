import { create } from 'zustand';
import dayjs from 'dayjs';
import api from '../lib/api';

export type SlotName = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type DaySlots = Partial<Record<SlotName, string | string[]>>;

interface PlannerState {
  weekStartISO: string;
  slots: Record<string, DaySlots>;
  setWeekStart: (iso: string) => void;
  setSlots: (slots: Record<string, DaySlots>) => void;
  save: () => Promise<void>;
  load: () => Promise<void>;
}

export const usePlanner = create<PlannerState>((set, get) => ({
  weekStartISO: dayjs().startOf('week').format('YYYY-MM-DD'),
  slots: {},
  setWeekStart: (iso) => set({ weekStartISO: iso }),
  setSlots: (slots) => set({ slots }),
  save: async () => {
    const { weekStartISO, slots } = get();
    await api.post('/user/mealplan', { weekStartISO, slots });
  },
  load: async () => {
    const { data } = await api.get('/user/mealplan');
    const week = get().weekStartISO;
    set({ slots: data[week] || {} });
  }
}));
