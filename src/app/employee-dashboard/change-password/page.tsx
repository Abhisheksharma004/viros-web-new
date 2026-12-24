"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Shield } from "lucide-react";

const inputClassName =
    "w-full px-3.5 py-2.5 pr-11 rounded-[6px] border border-gray-200 text-sm text-[#1a1a1a] outline-none focus:ring-2 focus:ring-[#0078D4]/20 focus:border-[#0078D4] bg-white transition-colors";

function PasswordField({
    id,
    label,
    value,
    onChange,
    autoComplete,
    show,
    onToggleShow,
}: {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    autoComplete: string;
    show: boolean;
    onToggleShow: () => void;
}) {
    return (
        <div>
            <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-wider text-[#616161] mb-1.5">
                {label}
            </label>
            <div className="relative">
                <input
                    id={id}
                    type={show ? "text" : "password"}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    required
                    autoComplete={autoComplete}
                    className={inputClassName}
                />
                <button
                    type="button"
                    onClick={onToggleShow}
                    className="absolute inset-y-0 right-0 flex items-center justify-center w-11 text-[#616161] hover:text-[#0078D4] transition-colors cursor-pointer"
                    aria-label={show ? "Hide password" : "Show password"}
                >
                    {show ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                </button>
            </div>
        </div>
    );
}

export default function EmployeeChangePasswordPage() {
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setMessage(null);

        if (newPassword.length < 6) {
            setMessage({ type: "error", text: "New password must be at least 6 characters." });
            return;
        }

        if (newPassword !== confirmPassword) {
            setMessage({ type: "error", text: "New passwords do not match." });
            return;
        }

        setIsSubmitting(true);
        try {
            const response = await fetch("/api/employee/change-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ currentPassword, newPassword }),
            });

            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to update password");
            }

            setMessage({ type: "success", text: "Password updated successfully." });
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setShowCurrentPassword(false);
            setShowNewPassword(false);
            setShowConfirmPassword(false);
        } catch (error) {
            setMessage({
                type: "error",
                text: error instanceof Error ? error.message : "Failed to update password",
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const allVisible = showCurrentPassword && showNewPassword && showConfirmPassword;
    const meetsLength = newPassword.length >= 6;
    const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

    return (
        <div className="space-y-2.5 sm:space-y-3">
            <div className="relative overflow-hidden rounded-[10px] bg-[#04163b] px-3.5 py-3.5 sm:px-5 sm:py-4 shadow-xs">
                <div
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_0%,rgba(0,120,212,0.34),transparent_55%)]"
                    aria-hidden
                />
                <div className="relative z-10 flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3.5 min-w-0">
                        <div className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-[8px] border border-white/20 bg-[#0078D4] text-white shadow-sm">
                            <KeyRound className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden />
                        </div>
                        <div className="min-w-0">
                            <span className="inline-flex items-center rounded-full border border-[#38bdf8]/30 bg-[#0078D4]/25 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                Account Security
                            </span>
                            <h2 className="mt-1 text-lg sm:text-xl font-semibold text-white leading-snug">
                                Update portal password
                            </h2>
                            <p className="mt-0.5 text-xs sm:text-sm text-white/75">
                                Use a strong password to keep your account secure
                            </p>
                        </div>
                    </div>

                    <Link
                        href="/employee-dashboard/profile"
                        className="inline-flex w-fit items-center gap-1.5 rounded-[6px] border border-white/20 bg-white/10 px-3.5 py-2 text-xs sm:text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                        <span>Back to profile</span>
                    </Link>
                </div>
            </div>

            <div className="rounded-[8px] border border-gray-200/80 bg-white p-3.5 sm:p-4 shadow-xs">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <form onSubmit={handleSubmit} className="space-y-3.5 lg:col-span-7">
                        <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-3">
                            <div>
                                <h3 className="text-sm font-semibold text-[#1a1a1a]">Password credentials</h3>
                                <p className="text-xs text-[#616161]">Verify your current password and choose a new one</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    const next = !allVisible;
                                    setShowCurrentPassword(next);
                                    setShowNewPassword(next);
                                    setShowConfirmPassword(next);
                                }}
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-xs font-medium text-[#0078D4] hover:bg-[#0078D4]/[0.08] transition-colors cursor-pointer"
                            >
                                {allVisible ? <EyeOff className="h-3.5 w-3.5" aria-hidden /> : <Eye className="h-3.5 w-3.5" aria-hidden />}
                                <span className="hidden sm:inline">{allVisible ? "Hide all" : "Show all"}</span>
                                <span className="sm:hidden">{allVisible ? "Hide" : "Show"}</span>
                            </button>
                        </div>

                        {message && (
                            <div
                                className={`rounded-[6px] px-4 py-3 text-sm font-medium ${
                                    message.type === "success"
                                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                        : "bg-red-50 text-red-700 border border-red-200"
                                }`}
                            >
                                {message.text}
                            </div>
                        )}

                        <div className="space-y-4">
                            <PasswordField
                                id="current-password"
                                label="Current password"
                                value={currentPassword}
                                onChange={setCurrentPassword}
                                autoComplete="current-password"
                                show={showCurrentPassword}
                                onToggleShow={() => setShowCurrentPassword((v) => !v)}
                            />
                            <PasswordField
                                id="new-password"
                                label="New password"
                                value={newPassword}
                                onChange={setNewPassword}
                                autoComplete="new-password"
                                show={showNewPassword}
                                onToggleShow={() => setShowNewPassword((v) => !v)}
                            />
                            <PasswordField
                                id="confirm-password"
                                label="Confirm new password"
                                value={confirmPassword}
                                onChange={setConfirmPassword}
                                autoComplete="new-password"
                                show={showConfirmPassword}
                                onToggleShow={() => setShowConfirmPassword((v) => !v)}
                            />
                        </div>

                        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-2">
                            <Link
                                href="/employee-dashboard/profile"
                                className="inline-flex items-center justify-center gap-2 rounded-[6px] border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-[#262626] hover:bg-[#F5F5F7] transition-colors"
                            >
                                Cancel
                            </Link>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="inline-flex items-center justify-center gap-2 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-5 py-2.5 text-sm font-medium text-white transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
                            >
                                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                                {isSubmitting ? "Updating…" : "Update password"}
                            </button>
                        </div>
                    </form>

                    <div className="lg:col-span-5">
                        <div className="rounded-[8px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 space-y-3">
                            <div className="flex items-start gap-2.5">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-[#0078D4]/10 text-[#0078D4]">
                                    <Shield className="h-4 w-4" aria-hidden />
                                </span>
                                <div>
                                    <h4 className="text-sm font-semibold text-[#1a1a1a]">Security guidelines</h4>
                                    <p className="text-xs text-[#616161] mt-0.5 leading-relaxed">
                                        After updating, use your new password the next time you sign in to the employee portal.
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-2 border-t border-gray-200/70 pt-3">
                                <div className="flex items-center gap-2 text-xs">
                                    <CheckCircle2
                                        className={`h-4 w-4 shrink-0 ${meetsLength ? "text-emerald-600" : "text-gray-300"}`}
                                        aria-hidden
                                    />
                                    <span className={meetsLength ? "font-medium text-emerald-700" : "text-[#616161]"}>
                                        At least 6 characters long
                                    </span>
                                </div>
                                <div className="flex items-center gap-2 text-xs">
                                    <CheckCircle2
                                        className={`h-4 w-4 shrink-0 ${passwordsMatch ? "text-emerald-600" : "text-gray-300"}`}
                                        aria-hidden
                                    />
                                    <span className={passwordsMatch ? "font-medium text-emerald-700" : "text-[#616161]"}>
                                        New password &amp; confirmation match
                                    </span>
                                </div>
                            </div>

                            <p className="text-[11px] text-[#616161] border-t border-gray-200/70 pt-3 flex items-center gap-1.5">
                                <KeyRound className="h-3.5 w-3.5 shrink-0 text-[#0078D4]" aria-hidden />
                                Contact admin if you need a password reset.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
