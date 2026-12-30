"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Pin, Plus, Sparkles, ToggleLeft, ToggleRight, Trash2 } from "lucide-react";

type ThoughtItem = {
    id: number;
    quote: string;
    author: string;
    category: string;
    pinnedDate: string | null;
    isActive: boolean;
    date: string;
};

export default function DailyThoughtsManager() {
    const [thoughts, setThoughts] = useState<ThoughtItem[]>([]);
    const [activeTodayId, setActiveTodayId] = useState<number | null>(null);
    const [todayDate, setTodayDate] = useState<string>("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [busyId, setBusyId] = useState<number | null>(null);
    const [feedback, setFeedback] = useState("");

    const [quote, setQuote] = useState("");
    const [author, setAuthor] = useState("");
    const [category, setCategory] = useState("Motivation");
    const [pinToday, setPinToday] = useState(true);

    const loadAll = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/daily-thought?all=1", { cache: "no-store" });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                setThoughts(Array.isArray(data.thoughts) ? (data.thoughts as ThoughtItem[]) : []);
                setActiveTodayId(data.thought?.id ?? null);
                setTodayDate(data.thought?.date ?? "");
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const t = window.setTimeout(() => void loadAll(), 0);
        return () => window.clearTimeout(t);
    }, [loadAll]);

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!quote.trim() || saving) return;
        setSaving(true);
        setFeedback("");
        try {
            const res = await fetch("/api/daily-thought", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    quote: quote.trim(),
                    author: author.trim() || "VIROS Desk",
                    category: category.trim() || "Inspiration",
                    pinnedDate: pinToday && todayDate ? todayDate : null,
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(typeof data.message === "string" ? data.message : "Failed to save");
            setQuote("");
            setAuthor("");
            setFeedback(pinToday ? "Thought added & pinned for today!" : "Thought added to rotation pool.");
            await loadAll();
        } catch (err) {
            setFeedback(err instanceof Error ? err.message : "Failed to save");
        } finally {
            setSaving(false);
        }
    };

    const handleToggleActive = async (item: ThoughtItem) => {
        setBusyId(item.id);
        try {
            await fetch("/api/daily-thought", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: item.id, isActive: !item.isActive }),
            });
            await loadAll();
        } finally {
            setBusyId(null);
        }
    };

    const handlePinToday = async (item: ThoughtItem) => {
        setBusyId(item.id);
        try {
            const isAlreadyPinnedToday = item.pinnedDate === todayDate;
            await fetch("/api/daily-thought", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: item.id,
                    pinnedDate: isAlreadyPinnedToday ? null : todayDate,
                }),
            });
            await loadAll();
        } finally {
            setBusyId(null);
        }
    };

    const handleDelete = async (id: number) => {
        setBusyId(id);
        try {
            await fetch(`/api/daily-thought?id=${id}`, { method: "DELETE" });
            await loadAll();
        } finally {
            setBusyId(null);
        }
    };

    return (
        <section className="mt-8 rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3.5">
                <div>
                    <h2 className="text-base font-bold text-[#04163b] flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-[#0078D4]" aria-hidden />
                        Daily Thoughts Manager (Website, Admin &amp; Employee Dashboards)
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                        Add custom quotes or pin a specific thought for today ({todayDate || "IST"}). Unpinned active thoughts rotate automatically every day.
                    </p>
                </div>
            </div>

            {feedback ? (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-700">
                    {feedback}
                </p>
            ) : null}

            {/* Add Thought Form */}
            <form onSubmit={(e) => void handleAdd(e)} className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-gray-50/80 p-4 rounded-xl border border-gray-200/70 text-xs">
                <div className="sm:col-span-6">
                    <label className="block text-[11px] font-semibold text-gray-700 mb-1">Quote / Thought *</label>
                    <input
                        type="text"
                        required
                        placeholder="Enter an inspiring daily thought..."
                        value={quote}
                        onChange={(e) => setQuote(e.target.value)}
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 outline-none focus:border-[#0078D4]"
                    />
                </div>
                <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-gray-700 mb-1">Author</label>
                    <input
                        type="text"
                        placeholder="e.g. VIROS Desk"
                        value={author}
                        onChange={(e) => setAuthor(e.target.value)}
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 outline-none focus:border-[#0078D4]"
                    />
                </div>
                <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-gray-700 mb-1">Category</label>
                    <input
                        type="text"
                        placeholder="e.g. Teamwork"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 outline-none focus:border-[#0078D4]"
                    />
                </div>
                <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={pinToday}
                            onChange={(e) => setPinToday(e.target.checked)}
                            className="h-4 w-4 rounded border-gray-300 text-[#0078D4]"
                        />
                        Pin as today&apos;s Thought of the Day immediately
                    </label>
                    <button
                        type="submit"
                        disabled={saving || !quote.trim()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0078D4] hover:bg-[#106ebe] px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                    >
                        {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                        Add Thought
                    </button>
                </div>
            </form>

            {/* Thoughts List */}
            {loading ? (
                <div className="flex items-center gap-2 py-6 justify-center text-xs text-gray-500">
                    <Loader2 className="h-4 w-4 animate-spin text-[#0078D4]" />
                    Loading thoughts…
                </div>
            ) : (
                <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                    {thoughts.map((t) => {
                        const isToday = t.id === activeTodayId;
                        const isPinnedToday = Boolean(todayDate && t.pinnedDate === todayDate);
                        const busy = busyId === t.id;
                        return (
                            <div
                                key={t.id}
                                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
                                    isToday
                                        ? "border-[#0078D4]/40 bg-[#EEF5FC]/70"
                                        : "border-gray-200/80 bg-white"
                                }`}
                            >
                                <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {isToday ? (
                                            <span className="rounded-full bg-[#04163b] text-[#38bdf8] px-2 py-0.5 text-[10px] font-semibold">
                                                Showing Today
                                            </span>
                                        ) : null}
                                        {isPinnedToday ? (
                                            <span className="rounded-full bg-[#0078D4]/15 text-[#0078D4] px-2 py-0.5 text-[10px] font-semibold">
                                                Pinned
                                            </span>
                                        ) : null}
                                        <span className="rounded-full bg-gray-100 text-gray-600 px-2 py-0.5 text-[10px] font-medium">
                                            {t.category}
                                        </span>
                                    </div>
                                    <p className="font-medium text-gray-900">&ldquo;{t.quote}&rdquo;</p>
                                    <p className="text-[11px] text-gray-500">— {t.author}</p>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => void handlePinToday(t)}
                                        title={isPinnedToday ? "Unpin from today" : "Pin for today"}
                                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                                            isPinnedToday
                                                ? "border-[#0078D4] bg-[#0078D4] text-white"
                                                : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                                        }`}
                                    >
                                        <Pin className="h-3 w-3" />
                                        {isPinnedToday ? "Pinned" : "Pin Today"}
                                    </button>
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => void handleToggleActive(t)}
                                        title={t.isActive ? "Disable" : "Enable"}
                                        className="p-1.5 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 cursor-pointer disabled:opacity-50"
                                    >
                                        {t.isActive ? (
                                            <ToggleRight className="h-4 w-4 text-emerald-600" />
                                        ) : (
                                            <ToggleLeft className="h-4 w-4 text-gray-400" />
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => void handleDelete(t.id)}
                                        title="Delete thought"
                                        className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer disabled:opacity-50"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
