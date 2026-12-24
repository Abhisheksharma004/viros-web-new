"use client";

import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore } from "react";

export type AdminThemeMode = "light" | "dark" | "system";
export type ResolvedAdminTheme = "light" | "dark";

const STORAGE_KEY = "viros_admin_theme";

type AdminThemeContextValue = {
    mode: AdminThemeMode;
    resolvedTheme: ResolvedAdminTheme;
    setMode: (next: AdminThemeMode) => void;
};

const AdminThemeContext = createContext<AdminThemeContextValue>({
    mode: "system",
    resolvedTheme: "light",
    setMode: () => {},
});

function readStoredMode(): AdminThemeMode {
    if (typeof window === "undefined") return "system";
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw === "light" || raw === "dark" || raw === "system") return raw;
    } catch {
        // Ignore storage access errors
    }
    return "system";
}

function subscribeSystemTheme(callback: () => void) {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
        return () => {};
    }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", callback);
    return () => mq.removeEventListener("change", callback);
}

function getSystemThemeSnapshot(): ResolvedAdminTheme {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
        return "light";
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getServerSystemSnapshot(): ResolvedAdminTheme {
    return "light";
}

function subscribeNoop() {
    return () => {};
}

export function AdminThemeProvider({ children }: { children: React.ReactNode }) {
    const isClient = useSyncExternalStore(
        subscribeNoop,
        () => true,
        () => false,
    );
    const [mode, setModeState] = useState<AdminThemeMode>(() => readStoredMode());
    const systemTheme = useSyncExternalStore(
        subscribeSystemTheme,
        getSystemThemeSnapshot,
        getServerSystemSnapshot,
    );

    const activeMode: AdminThemeMode = isClient ? mode : "system";
    const resolvedTheme: ResolvedAdminTheme = !isClient
        ? "light"
        : activeMode === "system"
          ? systemTheme
          : activeMode;

    const setMode = useCallback((next: AdminThemeMode) => {
        setModeState(next);
        try {
            window.localStorage.setItem(STORAGE_KEY, next);
        } catch {
            // Ignore storage access errors
        }
    }, []);

    useEffect(() => {
        const onStorage = (e: StorageEvent) => {
            if (e.key === STORAGE_KEY) {
                setModeState(readStoredMode());
            }
        };
        window.addEventListener("storage", onStorage);
        return () => window.removeEventListener("storage", onStorage);
    }, []);

    return (
        <AdminThemeContext.Provider value={{ mode: activeMode, resolvedTheme, setMode }}>
            {children}
        </AdminThemeContext.Provider>
    );
}

export function useAdminTheme() {
    return useContext(AdminThemeContext);
}
