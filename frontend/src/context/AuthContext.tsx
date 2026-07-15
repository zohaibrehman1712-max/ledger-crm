import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import api from "../api/client";
import type { User } from "../types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  registerBusiness: (name: string, email: string, password: string, companyName: string, trn?: string) => Promise<void>;
  registerEmployee: (name: string, email: string, password: string, joinCode: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("crm_user");
    const token = localStorage.getItem("crm_token");
    if (stored && token) {
      setUser(JSON.parse(stored));
    }
    setLoading(false);
  }, []);

  function persist(userData: User, token: string) {
    localStorage.setItem("crm_token", token);
    localStorage.setItem("crm_user", JSON.stringify(userData));
    setUser(userData);
  }

  async function login(email: string, password: string) {
    const { data } = await api.post("/auth/login", { email, password });
    persist(data.user, data.token);
  }

  async function registerBusiness(name: string, email: string, password: string, companyName: string, trn?: string) {
    const { data } = await api.post("/auth/register-business", { name, email, password, companyName, trn });
    persist(data.user, data.token);
  }

  async function registerEmployee(name: string, email: string, password: string, joinCode: string) {
    const { data } = await api.post("/auth/register-employee", { name, email, password, joinCode });
    persist(data.user, data.token);
  }

  function logout() {
    localStorage.removeItem("crm_token");
    localStorage.removeItem("crm_user");
    setUser(null);
  }

  async function refreshUser() {
    const { data } = await api.get("/users/me");
    localStorage.setItem("crm_user", JSON.stringify(data));
    setUser(data);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, registerBusiness, registerEmployee, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
