import { createContext, useCallback, useContext, useState } from 'react';

const AuthContext = createContext(null);
const key = 'medislot.session';

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
  });
  const login = useCallback(({ user, token }) => {
    const value = { user, token, role: user.role };
    sessionStorage.setItem(key, JSON.stringify(value));
    setSession(value);
  }, []);
  const logout = useCallback(() => {
    sessionStorage.removeItem(key);
    setSession(null);
  }, []);
  return <AuthContext.Provider value={{ user: session?.user, token: session?.token, role: session?.role, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
