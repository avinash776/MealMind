import { create } from 'zustand';

interface Item { name: string; qty: number; unit: string; notes?: string[] }
interface GroceryState {
  items: Item[];
  add: (item: Item) => void;
  addMany: (items: Item[]) => void;
  remove: (name: string) => void;
  clear: () => void;
  hydrate: () => void;
}

const KEY = 'grocery.items.v1';

export const useGrocery = create<GroceryState>((set, get) => ({
  items: JSON.parse(localStorage.getItem(KEY) || '[]'),
  hydrate: () => set({ items: JSON.parse(localStorage.getItem(KEY) || '[]') }),
  add: (item) => {
    const list = [...get().items];
    const idx = list.findIndex(i => i.name.toLowerCase() === item.name.toLowerCase() && (i.unit||'')===(item.unit||''));
    if (idx >= 0) {
      list[idx] = { ...list[idx], qty: Number((list[idx].qty + (item.qty||1)).toFixed(2)), notes: Array.from(new Set([...(list[idx].notes||[]), ...(item.notes||[])])) };
    } else {
      list.push(item);
    }
    localStorage.setItem(KEY, JSON.stringify(list));
    set({ items: list });
  },
  addMany: (items) => {
    items.forEach(it => get().add(it));
  },
  remove: (name) => {
    const list = get().items.filter(i => i.name.toLowerCase() !== name.toLowerCase());
    localStorage.setItem(KEY, JSON.stringify(list));
    set({ items: list });
  },
  clear: () => { localStorage.setItem(KEY, '[]'); set({ items: [] }); }
}));
