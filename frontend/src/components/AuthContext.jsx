import { createContext, useContext, useEffect, useState } from "react";
import { buildOwnerKey, getContexts, migrateGuestContextsToOwner } from "../services/storage";
import { resumeContextsFromNotion, syncManyContexts } from "../services/sync";

const AUTH_KEY = "pickup_local_session";
const AuthContext = createContext(null);

function readStoredSession() {
  try {
    const session = JSON.parse(localStorage.getItem(AUTH_KEY)) || null;
    if (!session) return null;
    if (session.ownerKey) return session;
    return {
      ...session,
      ownerKey: buildOwnerKey({
        email: session.email,
        displayName: session.displayName,
      }),
    };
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
    const ownerKey = buildOwnerKey({ name, email, displayName: name });
    const nextSession = {
      provider: "local",
      displayName: name?.trim() || "User",
      email: email?.trim() || "",
      ownerKey,
      loggedInAt: new Date().toISOString(),
    };

    migrateGuestContextsToOwner(ownerKey, nextSession.displayName);
    storeSession(nextSession);
    setSession(nextSession);

    const localContexts = getContexts(ownerKey);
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
