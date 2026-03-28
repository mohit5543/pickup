import { createContext, useContext, useEffect, useState } from "react";
import { getContexts } from "../services/storage";
import { resumeContextsFromNotion, syncManyContexts } from "../services/sync";

const AUTH_KEY = "pickup_local_session";
const AuthContext = createContext(null);

function readStoredSession() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEY)) || null;
  } catch {
    return null;
  }
}

function storeSession(session) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(session));
}

function clearStoredSession() {
  localStorage.removeItem(AUTH_KEY);
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);

  useEffect(() => {
    setSession(readStoredSession());
  }, []);

  const login = async ({ name, email }) => {
    const nextSession = {
      provider: "local",
      displayName: name?.trim() || "User",
      email: email?.trim() || "",
      loggedInAt: new Date().toISOString(),
    };

    storeSession(nextSession);
    setSession(nextSession);

    const localContexts = getContexts();
    await syncManyContexts(localContexts);
    await resumeContextsFromNotion().catch(() => null);

    return nextSession;
  };

  const logout = async () => {
    clearStoredSession();
    setSession(null);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        isAuthenticated: Boolean(session),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
