const BASE = "/api";

let token: string | null = localStorage.getItem("token");

export function setToken(t: string | null) {
  token = t;
  if (t) localStorage.setItem("token", t);
  else localStorage.removeItem("token");
}

export function getToken(): string | null {
  return token;
}

async function authFetch(url: string, options: RequestInit = {}) {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401) {
    setToken(null);
    window.location.href = "/login";
    throw new Error("Unauthorized");
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(err.detail || "Request failed");
  }
  return res;
}

// --- Auth ---

export async function login(username: string, password: string) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Login failed" }));
    throw new Error(err.detail || "Login failed");
  }
  const data = await res.json();
  setToken(data.access_token);
  return data;
}

export async function register(username: string, password: string) {
  const res = await fetch(`${BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Register failed" }));
    throw new Error(err.detail || "Register failed");
  }
  const data = await res.json();
  setToken(data.access_token);
  return data;
}

export async function fetchMe() {
  const res = await authFetch(`${BASE}/auth/me`);
  return res.json();
}

// --- Types ---

export interface Task {
  id: number;
  title: string;
  description: string;
  quadrant: string;
  status: string;
  date: string;
  sort_order: number;
  tag: string;
  priority: string;
  reminders: string;
  start_time: string;
  end_time: string;
  lined: boolean;
  progress: number;
  executor_id: number;
  members: string;
  created_at: string | null;
  updated_at: string | null;
}

export interface Journal {
  id: number;
  date: string;
  content: string;
  created_at: string | null;
  updated_at: string | null;
}

export interface Tag {
  id: number;
  name: string;
  color: string;
}



// --- Users ---

export async function fetchUsers(): Promise<UserResponse[]> {
  const res = await authFetch(`${BASE}/users`);
  return res.json();
}

export interface UserResponse {
  id: number;
  username: string;
}


// --- Tags ---

export async function fetchTags(): Promise<Tag[]> {
  const res = await authFetch(`${BASE}/tags`);
  return res.json();
}

export async function createTag(data: { name: string; color: string }): Promise<Tag> {
  const res = await authFetch(`${BASE}/tags`, {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function updateTag(id: number, data: { name?: string; color?: string }): Promise<Tag> {
  const res = await authFetch(`${BASE}/tags/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function deleteTag(id: number): Promise<void> {
  await authFetch(`${BASE}/tags/${id}`, { method: "DELETE" });
}


// --- Tasks ---

export async function fetchTasks(date: string): Promise<Task[]> {
  const res = await authFetch(`${BASE}/tasks?date=${date}`);
  return res.json();
}

export async function createTask(data: {
  title: string;
  description?: string;
  quadrant: string;
  date: string;
  sort_order?: number;
  tag?: string;
  priority?: string;
  reminders?: string;
  start_time?: string;
  end_time?: string;
  lined?: boolean;
  progress?: number;
  executor_id?: number;
  members?: string;
}): Promise<Task> {
  const res = await authFetch(`${BASE}/tasks`, {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function updateTask(
  id: number,
  data: Partial<Task>
): Promise<Task> {
  const res = await authFetch(`${BASE}/tasks/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function deleteTask(id: number): Promise<void> {
  await authFetch(`${BASE}/tasks/${id}`, { method: "DELETE" });
}

export async function reorderTasks(
  items: { id: number; quadrant: string; sort_order: number }[]
): Promise<void> {
  await authFetch(`${BASE}/tasks/reorder`, {
    method: "PUT",
    body: JSON.stringify(items),
  });
}

// --- Journals ---

export async function fetchJournal(date: string): Promise<Journal> {
  const res = await authFetch(`${BASE}/journals/${date}`);
  if (res.status === 404) {
    return { id: 0, date, content: "", created_at: null, updated_at: null };
  }
  return res.json();
}

export async function saveJournal(
  date: string,
  content: string
): Promise<Journal> {
  const res = await authFetch(`${BASE}/journals/${date}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });
  return res.json();
}
