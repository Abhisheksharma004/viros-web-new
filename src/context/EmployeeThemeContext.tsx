"use client";

import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore } from "react";

export type EmployeeThemeMode = "light" | "dark" | "system";
export type ResolvedEmployeeTheme = "light" | "dark";

const STORAGE_KEY = "viros_employee_theme";

type EmployeeThemeContextValue = {
    mode: EmployeeThemeMode;
    resolvedTheme: ResolvedEmployeeTheme;
    setMode: (next: EmployeeThemeMode) => void;
};

const EmployeeThemeContext = createContext<EmployeeThemeContextValue>({
    mode: "system",
    resolvedTheme: "light",
    setMode: () => {},
});

function readStoredMode(): EmployeeThemeMode {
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

function getSystemThemeSnapshot(): ResolvedEmployeeTheme {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
        return "light";
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getServerSystemSnapshot(): ResolvedEmployeeTheme {
    return "light";
}

function subscribeNoop() {
    return () => {};
}

export function EmployeeThemeProvider({ children }: { children: React.ReactNode }) {
    const isClient = useSyncExternalStore(
        subscribeNoop,
        () => true,
        () => false,
    );
    const [mode, setModeState] = useState<EmployeeThemeMode>(() => readStoredMode());
    const systemTheme = useSyncExternalStore(
        subscribeSystemTheme,
        getSystemThemeSnapshot,
        getServerSystemSnapshot,
    );

    const activeMode: EmployeeThemeMode = isClient ? mode : "system";
    const resolvedTheme: ResolvedEmployeeTheme = !isClient
        ? "light"
        : activeMode === "system"
          ? systemTheme
          : activeMode;

    const setMode = useCallback((next: EmployeeThemeMode) => {
        setModeState(next);
        try {
            window.localStorage.setItem(STORAGE_KEY, next);
        } catch {
            // Ignore storage access errors
        }
    }, []);

    // Sync cross-tab storage changes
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
        <EmployeeThemeContext.Provider value={{ mode: activeMode, resolvedTheme, setMode }}>
            {children}
        </EmployeeThemeContext.Provider>
    );
}

export function useEmployeeTheme() {
    return useContext(EmployeeThemeContext);
}
