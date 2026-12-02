"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";
import { cachedJson, readCache } from "@/lib/clientCache";

type AuthMePayload = { user: unknown } | null;

type SessionContextValue = {
    signedIn: boolean;
    ready: boolean;
    refreshSession: () => Promise<boolean>;
};

const AUTH_TTL_MS = 120_000;

const SessionContext = createContext<SessionContextValue>({
    signedIn: false,
    ready: false,
    refreshSession: async () => false,
});

function userFromCache(): boolean | undefined {
    const hit = readCache<AuthMePayload>("auth-me", AUTH_TTL_MS);
    if (hit === undefined) return undefined;
    return Boolean(hit?.user);
}

export function SessionProvider({ children }: { children: ReactNode }) {
    // Always start false on server + first client paint to avoid hydration mismatch.
    const [signedIn, setSignedIn] = useState(false);
    const [ready, setReady] = useState(false);

    const refreshSession = useCallback(async () => {
        try {
            const data = await cachedJson<AuthMePayload>("auth-me", "/api/auth/me", AUTH_TTL_MS);
            const next = Boolean(data?.user);
            setSignedIn(next);
            setReady(true);
            return next;
        } catch {
            setSignedIn(false);
            setReady(true);
            return false;
        }
    }, []);

    useEffect(() => {
        const hit = userFromCache();
        if (hit !== undefined) {
            setSignedIn(hit);
            setReady(true);
            return;
        }
        void refreshSession();
    }, [refreshSession]);

    const value = useMemo(
        () => ({ signedIn, ready, refreshSession }),
        [signedIn, ready, refreshSession]
    );

    return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
    return useContext(SessionContext);
}
