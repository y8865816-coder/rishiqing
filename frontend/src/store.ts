import { create } from "zustand";
import type { Task, Journal } from "./api";

export type ViewType = "quadrant" | "kanban" | "journal";

interface User {
  id: number;
  username: string;
}

interface AppState {
  currentDate: string;
  view: ViewType;
  tasks: Task[];
  journal: Journal | null;
  loading: boolean;
  user: User | null;
  authChecked: boolean;

  setCurrentDate: (date: string) => void;
  setView: (view: ViewType) => void;
  setTasks: (tasks: Task[] | ((prev: Task[]) => Task[])) => void;
  setJournal: (journal: Journal | null) => void;
  setLoading: (loading: boolean) => void;
  setUser: (user: User | null) => void;
  setAuthChecked: (checked: boolean) => void;
}

export const useStore = create<AppState>((set) => ({
  currentDate: new Date().toISOString().slice(0, 10),
  view: "quadrant",
  tasks: [],
  journal: null,
  loading: false,
  user: null,
  authChecked: false,

  setCurrentDate: (date) => set({ currentDate: date }),
  setView: (view) => set({ view }),
  setTasks: (tasks) => set((state) => ({ tasks: typeof tasks === "function" ? (tasks as (prev: Task[]) => Task[])(state.tasks) : tasks })),
  setJournal: (journal) => set({ journal }),
  setLoading: (loading) => set({ loading }),
  setUser: (user) => set({ user }),
  setAuthChecked: (authChecked) => set({ authChecked }),
}));
