const SESSION_KEY = "oscar_active_session";

export function getActiveSessionId(): number | null {
  const stored = localStorage.getItem(SESSION_KEY);
  if (!stored) return null;
  const id = parseInt(stored, 10);
  return isNaN(id) ? null : id;
}

export function setActiveSessionId(id: number): void {
  localStorage.setItem(SESSION_KEY, String(id));
}

export function clearActiveSession(): void {
  localStorage.removeItem(SESSION_KEY);
}
