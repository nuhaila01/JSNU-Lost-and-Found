import { createContext, useContext, useEffect, useState } from 'react';
import api from './api';
const AuthContext = createContext(null);
export function AuthProvider({children}) {
  const [user,setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('jsnu_user') || 'null'); } catch { return null; }
  });
  const [loading,setLoading] = useState(false);
  async function login(studentId,password) {
    setLoading(true);
    try {
      const {data} = await api.post('/auth/login',{studentId,password});
      const token = data.token || data.accessToken || data.jwt;
      if (!token) throw new Error('Login response did not contain a token. Check AuthResponse field names.');
      localStorage.setItem('jsnu_token',token);
      const profile = await api.get('/users/me');
      const current = profile.data;
      localStorage.setItem('jsnu_user',JSON.stringify(current));
      setUser(current);
      return current;
    } finally { setLoading(false); }
  }
  async function register(values) {
    setLoading(true);
    try { return (await api.post('/auth/register',values)).data; }
    finally { setLoading(false); }
  }
  function logout() { localStorage.removeItem('jsnu_token'); localStorage.removeItem('jsnu_user'); setUser(null); }
  return <AuthContext.Provider value={{user,login,register,logout,loading}}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);