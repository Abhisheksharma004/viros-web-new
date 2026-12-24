"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    ShieldCheck,
    BarChart3,
    Globe,
    Package,
    Eye,
    EyeOff,
    ArrowLeft,
    KeyRound,
    Mail,
    CheckCircle2,
    X,
    Loader2,
} from "lucide-react";

const FEATURES = [
    { icon: ShieldCheck, text: "Secure encrypted portal & attendance access" },
    { icon: BarChart3, text: "Real-time operations & revenue analytics" },
    { icon: Globe, text: "Full website CMS & content governance" },
    { icon: Package, text: "Product, AMC & service dispatch control" },
];

type LoginErrorCode =
    | "ATTENDANCE_PORTAL_DISABLED"
    | "PORTAL_INACTIVE"
    | "INVALID_CREDENTIALS"
    | "GENERIC"
    | null;

function loginAlertStyles(code: LoginErrorCode) {
    if (code === "ATTENDANCE_PORTAL_DISABLED") {
        return {
            box: "bg-amber-50 text-amber-950 border-amber-300",
            title: "Portal access disabled — attendance",
        };
    }
    if (code === "PORTAL_INACTIVE") {
        return {
            box: "bg-orange-50 text-orange-900 border-orange-200",
            title: "Portal access inactive",
        };
    }
    return {
        box: "bg-red-50 text-red-700 border-red-200",
        title: "Sign in failed",
    };
}

export default function AdminLoginPage() {
    const router = useRouter();
    const [showPassword, setShowPassword] = useState(false);
    const [formValues, setFormValues] = useState({ identifier: "", password: "" });
    const [rememberMe, setRememberMe] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [loginErrorCode, setLoginErrorCode] = useState<LoginErrorCode>(null);
    const [missedWorkingDays, setMissedWorkingDays] = useState<number | null>(null);
    const [forgotOpen, setForgotOpen] = useState(false);
    const [forgotStep, setForgotStep] = useState<"request" | "verify" | "success">("request");
    const [forgotIdentifier, setForgotIdentifier] = useState("");
    const [forgotEmail, setForgotEmail] = useState("");
    const [forgotAccountType, setForgotAccountType] = useState<"employee" | "admin">("employee");
    const [forgotOtp, setForgotOtp] = useState("");
    const [forgotNewPassword, setForgotNewPassword] = useState("");
    const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
    const [showForgotPassword, setShowForgotPassword] = useState(false);
    const [forgotLoading, setForgotLoading] = useState(false);
    const [forgotError, setForgotError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;

        const redirectIfAuthenticated = async () => {
            try {
                const [employeeRes, adminRes] = await Promise.all([
                    fetch("/api/employee-auth/me", { method: "GET", cache: "no-store" }),
                    fetch("/api/auth/me", { method: "GET", cache: "no-store" }),
                ]);

                if (!active) return;

                if (employeeRes.ok) {
                    router.replace("/employee-dashboard");
                    router.refresh();
                    return;
                }

                if (adminRes.ok) {
                    router.replace("/admin-dashboard");
                    router.refresh();
                }
            } catch {
                // User is not authenticated or network failed; keep login page.
            }
        };

        const handlePageShow = (event: PageTransitionEvent) => {
            if (event.persisted) {
                redirectIfAuthenticated();
            }
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                redirectIfAuthenticated();
            }
        };

        redirectIfAuthenticated();
        window.addEventListener("pageshow", handlePageShow);
        document.addEventListener("visibilitychange", handleVisibilityChange);

        return () => {
            active = false;
            window.removeEventListener("pageshow", handlePageShow);
            document.removeEventListener("visibilitychange", handleVisibilityChange);
        };
    }, [router]);

    useEffect(() => {
        if (!forgotOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") closeForgotModal();
        };
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKeyDown);
        return () => {
            document.body.style.overflow = "";
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [forgotOpen]);

    const closeForgotModal = () => {
        setForgotOpen(false);
        setForgotStep("request");
        setForgotIdentifier("");
        setForgotEmail("");
        setForgotAccountType("employee");
        setForgotOtp("");
        setForgotNewPassword("");
        setForgotConfirmPassword("");
        setShowForgotPassword(false);
        setForgotLoading(false);
        setForgotError(null);
    };

    const handleForgotCloseClick = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        closeForgotModal();
    };

    const handleRequestOTP = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setForgotLoading(true);
        setForgotError(null);

        try {
            const response = await fetch("/api/employee-forgot-password/request", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ identifier: forgotIdentifier.trim() }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to send OTP");
            }

            if (typeof data.email === "string") {
                setForgotEmail(data.email);
            }
            if (data.accountType === "admin" || data.accountType === "employee") {
                setForgotAccountType(data.accountType);
            }

            setForgotStep("verify");
        } catch (err) {
            setForgotError(err instanceof Error ? err.message : "Failed to send OTP");
        } finally {
            setForgotLoading(false);
        }
    };

    const handleResetPassword = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setForgotError(null);

        if (forgotNewPassword !== forgotConfirmPassword) {
            setForgotError("Passwords do not match");
            return;
        }

        const minPasswordLength = forgotAccountType === "admin" ? 8 : 6;
        if (forgotNewPassword.length < minPasswordLength) {
            setForgotError(`Password must be at least ${minPasswordLength} characters`);
            return;
        }

        if (forgotOtp.length !== 7) {
            setForgotError("Enter the 7-digit code from your email");
            return;
        }

        setForgotLoading(true);

        try {
            const response = await fetch("/api/employee-forgot-password/reset", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: forgotEmail.trim(),
                    otp: forgotOtp,
                    newPassword: forgotNewPassword,
                    accountType: forgotAccountType,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to reset password");
            }

            setForgotStep("success");
        } catch (err) {
            setForgotError(err instanceof Error ? err.message : "Failed to reset password");
        } finally {
            setForgotLoading(false);
        }
    };

    const handleResendOTP = async () => {
        setForgotOtp("");
        setForgotError(null);
        setForgotLoading(true);

        try {
            const response = await fetch("/api/employee-forgot-password/request", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ identifier: forgotIdentifier.trim() || forgotEmail.trim() }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to resend OTP");
            }

            if (typeof data.email === "string") {
                setForgotEmail(data.email);
            }
            if (data.accountType === "admin" || data.accountType === "employee") {
                setForgotAccountType(data.accountType);
            }
        } catch (err) {
            setForgotError(err instanceof Error ? err.message : "Failed to resend OTP");
        } finally {
            setForgotLoading(false);
        }
    };

    const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormValues((prev) => ({ ...prev, [e.target.id]: e.target.value }));
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);
        setLoginErrorCode(null);
        setMissedWorkingDays(null);
        setIsLoading(true);

        try {
            const response = await fetch("/api/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    identifier: formValues.identifier.trim(),
                    password: formValues.password,
                    rememberMe,
                }),
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                const code: LoginErrorCode =
                    data.code === "ATTENDANCE_PORTAL_DISABLED"
                        ? "ATTENDANCE_PORTAL_DISABLED"
                        : data.code === "PORTAL_INACTIVE"
                          ? "PORTAL_INACTIVE"
                          : response.status === 401
                            ? "INVALID_CREDENTIALS"
                            : "GENERIC";
                setLoginErrorCode(code);
                if (
                    typeof data.consecutiveMissedWorkingDays === "number" &&
                    Number.isFinite(data.consecutiveMissedWorkingDays)
                ) {
                    setMissedWorkingDays(data.consecutiveMissedWorkingDays);
                }
                setError(
                    typeof data.message === "string"
                        ? data.message
                        : "Invalid employee ID/email or password."
                );
                return;
            }

            const destination = data.role === "employee" ? "/employee-dashboard" : "/admin-dashboard";
            router.push(destination);
            router.refresh();
        } catch (err) {
            const message = err instanceof Error ? err.message : "Login failed";
            setError(message);
            setLoginErrorCode("GENERIC");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-[100dvh] lg:min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row bg-[#F9F7F1] antialiased overflow-x-clip">
            {/* Mobile & Tablet Brand Header (hidden on desktop lg+) */}
            <div className="lg:hidden relative overflow-hidden bg-[#04163b] text-white px-5 pt-6 pb-9 rounded-b-[28px] shadow-md">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(0,120,212,0.32),transparent_60%)] pointer-events-none" />

                <div className="relative z-10 flex items-center justify-between mb-6">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80 hover:text-white transition-colors px-3 py-1.5 rounded-full bg-white/10 border border-white/15"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Website</span>
                    </Link>

                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0078D4]/25 border border-[#0078D4]/40 text-[#38bdf8] text-[11px] font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#38bdf8]" />
                        Encrypted Portal
                    </span>
                </div>

                <div className="relative z-10 flex flex-col items-center text-center gap-3">
                    <div className="bg-white rounded-[14px] p-2.5 shadow-lg">
                        <Image src="/logo.png" alt="VIROS" width={46} height={46} className="object-contain" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-light text-white tracking-tight">VIROS ONE PORTAL</h1>
                        <p className="text-white/70 text-xs font-light mt-1">
                            Unified workspace for Admin &amp; Employee operations
                        </p>
                    </div>
                </div>
            </div>

            {/* Desktop Left Deep-Blue Surface Brand Panel */}
            <div className="hidden lg:flex lg:w-[50%] xl:w-[52%] flex-col justify-between p-10 xl:p-14 relative overflow-hidden bg-[#04163b] text-white">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_25%,rgba(0,120,212,0.30),transparent_60%)] pointer-events-none" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_85%,rgba(56,189,248,0.12),transparent_55%)] pointer-events-none" />

                {/* Brand Header */}
                <div className="relative z-10 flex items-center gap-3.5">
                    <div className="bg-white rounded-[12px] p-2 shadow-lg">
                        <Image src="/logo.png" alt="VIROS" width={40} height={40} className="object-contain" />
                    </div>
                    <div>
                        <div className="text-white font-medium text-lg tracking-wide">VIROS</div>
                        <div className="text-[#38bdf8] text-[11px] font-medium tracking-widest uppercase">
                            ONE PORTAL
                        </div>
                    </div>
                </div>

                {/* Editorial Value Proposition */}
                <div className="relative z-10 py-10 max-w-lg">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium mb-6 bg-[#0078D4]/25 text-[#38bdf8] border border-[#0078D4]/40">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#38bdf8]" />
                        Unified Admin &amp; Employee Access
                    </span>

                    <h2 className="text-4xl xl:text-5xl font-light text-white leading-[1.1] tracking-tight mb-4">
                        Welcome to{" "}
                        <span className="text-[#38bdf8] font-normal">VIROS ONE PORTAL</span>
                    </h2>
                    <p className="text-white/75 text-base font-light leading-relaxed mb-9">
                        Centralized command center for website operations, attendance, HR workflows, partner products, and enterprise customer support.
                    </p>

                    <div className="grid grid-cols-1 gap-3">
                        {FEATURES.map((feat) => {
                            const Icon = feat.icon;
                            return (
                                <div
                                    key={feat.text}
                                    className="flex items-center gap-3.5 rounded-[12px] bg-white/[0.05] border border-white/10 px-4 py-3 backdrop-blur-xs"
                                >
                                    <div className="w-9 h-9 rounded-[10px] bg-[#0078D4]/25 text-[#38bdf8] flex items-center justify-center shrink-0">
                                        <Icon className="w-4 h-4" />
                                    </div>
                                    <span className="text-white/85 text-sm font-light">{feat.text}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Footer Copyright */}
                <div className="relative z-10 text-xs text-white/45 font-light">
                    &copy; {new Date().getFullYear()} VIROS Entrepreneurs IT Solutions Pvt. Ltd. All rights reserved.
                </div>
            </div>

            {/* Right Sign-In Form Panel */}
            <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-8 lg:p-12">
                <div className="w-full max-w-md bg-white rounded-[18px] sm:rounded-[20px] border border-gray-200/80 shadow-sm p-6 sm:p-9">
                    <div className="mb-7">
                        <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block mb-1.5">
                            Portal Sign In
                        </span>
                        <h2 className="text-2xl sm:text-3xl font-light text-black tracking-tight">
                            Sign in to your account
                        </h2>
                        <p className="text-xs sm:text-sm font-light text-[#616161] mt-1">
                            Enter your employee ID or registered email to continue
                        </p>
                    </div>

                    <form
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-4 [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed"
                    >
                        {error && (
                            <div
                                className={`rounded-[12px] border p-3.5 text-xs sm:text-sm ${loginAlertStyles(loginErrorCode).box}`}
                                role="alert"
                            >
                                <p className="font-semibold">{loginAlertStyles(loginErrorCode).title}</p>
                                <p className="mt-1 leading-relaxed">{error}</p>
                                {loginErrorCode === "ATTENDANCE_PORTAL_DISABLED" && (
                                    <p className="mt-2 text-xs leading-relaxed opacity-90">
                                        {missedWorkingDays != null && missedWorkingDays >= 2
                                            ? `Missed check-in on ${missedWorkingDays} consecutive working day(s). `
                                            : null}
                                        Please mark attendance daily on working days or apply leave in the portal before absence. HR/Admin can enable your account again from Employee Access.
                                    </p>
                                )}
                                {loginErrorCode === "INVALID_CREDENTIALS" && (
                                    <p className="mt-2 text-xs opacity-90">
                                        Check your employee ID or email and password, or use Forgot password.
                                    </p>
                                )}
                            </div>
                        )}

                        <div>
                            <label htmlFor="identifier" className="block text-xs font-semibold text-[#262626] mb-1.5">
                                Employee ID or Email
                            </label>
                            <input
                                id="identifier"
                                type="text"
                                placeholder="Enter Employee ID or email"
                                autoComplete="username"
                                value={formValues.identifier}
                                onChange={handleInput}
                                required
                                className="w-full min-h-[46px] px-3.5 py-2.5 bg-white border border-gray-300 rounded-[10px] text-sm text-[#1a1a1a] placeholder:text-gray-400 outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 transition-all"
                            />
                        </div>

                        <div>
                            <label htmlFor="password" className="block text-xs font-semibold text-[#262626] mb-1.5">
                                Password
                            </label>
                            <div className="relative">
                                <input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    value={formValues.password}
                                    onChange={handleInput}
                                    required
                                    className="w-full min-h-[46px] px-3.5 pr-11 py-2.5 bg-white border border-gray-300 rounded-[10px] text-sm text-[#1a1a1a] placeholder:text-gray-400 outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 transition-all"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((p) => !p)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    className="absolute inset-y-0 right-2.5 flex items-center justify-center w-9 text-[#616161] hover:text-black transition-colors cursor-pointer"
                                >
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        {/* Remember + Forgot */}
                        <div className="flex items-center justify-between py-1">
                            <label className="flex items-center gap-2 cursor-pointer select-none min-h-[36px]">
                                <input
                                    type="checkbox"
                                    className="w-4 h-4 rounded accent-[#0078D4]"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                />
                                <span className="text-xs sm:text-sm text-[#424242]">Remember me</span>
                            </label>
                            <button
                                type="button"
                                onClick={() => setForgotOpen(true)}
                                className="min-h-[36px] text-xs sm:text-sm font-medium text-[#0078D4] hover:underline transition-colors cursor-pointer"
                            >
                                Forgot password?
                            </button>
                        </div>

                        {/* Primary Sign In CTA */}
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full min-h-[48px] px-6 py-3 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white font-medium text-sm rounded-full transition-all disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    <span>Signing In...</span>
                                </>
                            ) : (
                                <span>Sign In</span>
                            )}
                        </button>
                    </form>

                    <p className="text-center text-xs text-[#616161] mt-6 lg:hidden">
                        &copy; {new Date().getFullYear()} VIROS. All rights reserved.
                    </p>
                </div>
            </div>

            {/* Forgot Password Modal — Admin & Employee OTP Reset */}
            {forgotOpen && (
                <div
                    className="fixed inset-0 z-50 flex cursor-pointer items-end sm:items-center justify-center overflow-hidden bg-[#04163b]/65 p-0 sm:p-4 backdrop-blur-xs"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="forgot-password-title"
                    onClick={closeForgotModal}
                >
                    <div
                        className="relative z-10 flex w-full max-w-md max-h-[92dvh] cursor-default flex-col overflow-hidden rounded-t-2xl sm:rounded-[20px] bg-white shadow-2xl border border-gray-200 animate-slideUp [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="relative shrink-0 overflow-hidden px-6 pb-7 pt-6 bg-[#04163b] text-white">
                            <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(0,120,212,0.32),transparent_60%)] pointer-events-none" />

                            <button
                                type="button"
                                onClick={handleForgotCloseClick}
                                className="absolute right-4 top-4 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
                                aria-label="Close forgot password dialog"
                            >
                                <X className="h-4 w-4" />
                            </button>

                            <div className="relative z-10 flex flex-col items-center text-center">
                                <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#0078D4]/25 border border-[#0078D4]/45 text-[#38bdf8]">
                                    {forgotStep === "success" ? (
                                        <CheckCircle2 className="h-6 w-6" />
                                    ) : forgotStep === "verify" ? (
                                        <Mail className="h-6 w-6" />
                                    ) : (
                                        <KeyRound className="h-6 w-6" />
                                    )}
                                </div>
                                <h3 id="forgot-password-title" className="text-xl font-light text-white">
                                    {forgotStep === "request" && "Forgot password?"}
                                    {forgotStep === "verify" && "Enter verification code"}
                                    {forgotStep === "success" && "Password updated"}
                                </h3>
                                <p className="mt-1.5 max-w-xs text-xs sm:text-sm font-light leading-relaxed text-white/75">
                                    {forgotStep === "request" &&
                                        "Enter your employee ID or registered email to receive a 7-digit verification OTP."}
                                    {forgotStep === "verify" && (
                                        <>
                                            Code sent to{" "}
                                            <span className="font-medium text-white">{forgotEmail}</span>
                                        </>
                                    )}
                                    {forgotStep === "success" &&
                                        "Your password has been updated. You can sign in now."}
                                </p>
                            </div>
                        </div>

                        <div
                            className={`min-h-0 flex-1 px-5 sm:px-6 py-5 sm:py-6 ${
                                forgotStep === "verify" ? "overflow-y-auto overscroll-contain" : "overflow-x-hidden"
                            }`}
                        >
                            {forgotError && (
                                <div className="mb-4 rounded-[10px] border border-red-200 bg-red-50 p-3 text-xs sm:text-sm font-medium text-red-700">
                                    {forgotError}
                                </div>
                            )}

                            {forgotStep === "request" && (
                                <form
                                    onSubmit={handleRequestOTP}
                                    className="flex flex-col gap-4 [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed"
                                >
                                    <div>
                                        <label htmlFor="forgot-identifier" className="mb-1.5 block text-xs font-semibold text-[#262626]">
                                            Employee ID or Email
                                        </label>
                                        <input
                                            id="forgot-identifier"
                                            type="text"
                                            placeholder="Enter Employee ID or email"
                                            autoComplete="username"
                                            value={forgotIdentifier}
                                            onChange={(e) => setForgotIdentifier(e.target.value)}
                                            required
                                            disabled={forgotLoading}
                                            className="w-full min-h-[46px] rounded-[10px] border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#1a1a1a] placeholder:text-gray-400 outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 transition-all disabled:opacity-60"
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={forgotLoading}
                                        className="w-full min-h-[46px] cursor-pointer rounded-full bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-sm font-medium text-white transition-all disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {forgotLoading ? "Sending..." : "Send OTP"}
                                    </button>
                                </form>
                            )}

                            {forgotStep === "verify" && (
                                <form
                                    onSubmit={handleResetPassword}
                                    className="flex flex-col gap-4 [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed"
                                >
                                    <div>
                                        <label htmlFor="forgot-otp" className="mb-1.5 block text-xs font-semibold text-[#262626]">
                                            7-digit OTP
                                        </label>
                                        <input
                                            id="forgot-otp"
                                            type="text"
                                            inputMode="numeric"
                                            pattern="\d{7}"
                                            maxLength={7}
                                            placeholder="0000000"
                                            value={forgotOtp}
                                            onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, ""))}
                                            required
                                            disabled={forgotLoading}
                                            className="w-full min-h-[48px] rounded-[10px] border border-gray-300 bg-white px-4 text-center font-mono text-2xl tracking-widest text-[#1a1a1a] outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 transition-all disabled:opacity-60"
                                        />
                                        <p className="mt-1 text-center text-xs text-[#616161]">Expires in 15 minutes</p>
                                    </div>

                                    <div>
                                        <label htmlFor="forgot-new-password" className="mb-1.5 block text-xs font-semibold text-[#262626]">
                                            New password
                                        </label>
                                        <div className="relative">
                                            <input
                                                id="forgot-new-password"
                                                type={showForgotPassword ? "text" : "password"}
                                                placeholder="Enter new password"
                                                value={forgotNewPassword}
                                                onChange={(e) => setForgotNewPassword(e.target.value)}
                                                required
                                                minLength={forgotAccountType === "admin" ? 8 : 6}
                                                disabled={forgotLoading}
                                                className="w-full min-h-[46px] rounded-[10px] border border-gray-300 bg-white px-3.5 pr-11 py-2.5 text-sm text-[#1a1a1a] placeholder:text-gray-400 outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 transition-all disabled:opacity-60"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowForgotPassword((p) => !p)}
                                                aria-label={showForgotPassword ? "Hide password" : "Show password"}
                                                className="absolute inset-y-0 right-2.5 flex w-9 cursor-pointer items-center justify-center text-[#616161] hover:text-black"
                                            >
                                                {showForgotPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <label htmlFor="forgot-confirm-password" className="mb-1.5 block text-xs font-semibold text-[#262626]">
                                            Confirm password
                                        </label>
                                        <input
                                            id="forgot-confirm-password"
                                            type={showForgotPassword ? "text" : "password"}
                                            placeholder="Confirm new password"
                                            value={forgotConfirmPassword}
                                            onChange={(e) => setForgotConfirmPassword(e.target.value)}
                                            required
                                            minLength={forgotAccountType === "admin" ? 8 : 6}
                                            disabled={forgotLoading}
                                            className="w-full min-h-[46px] rounded-[10px] border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#1a1a1a] placeholder:text-gray-400 outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 transition-all disabled:opacity-60"
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={forgotLoading}
                                        className="w-full min-h-[46px] cursor-pointer rounded-full bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-sm font-medium text-white transition-all disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {forgotLoading ? "Updating..." : "Reset password"}
                                    </button>

                                    <p className="text-center text-xs text-[#616161]">
                                        Didn&apos;t receive the code?{" "}
                                        <button
                                            type="button"
                                            onClick={handleResendOTP}
                                            disabled={forgotLoading}
                                            className="cursor-pointer font-medium text-[#0078D4] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            Resend OTP
                                        </button>
                                    </p>
                                </form>
                            )}

                            {forgotStep === "success" && (
                                <div className="flex flex-col gap-4">
                                    <div className="flex items-start gap-3 rounded-[12px] border border-emerald-200 bg-emerald-50 px-4 py-3.5">
                                        <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-700 shrink-0" />
                                        <div>
                                            <p className="text-sm font-medium text-black">Password reset complete</p>
                                            <p className="mt-0.5 text-xs leading-relaxed text-[#424242]">
                                                Only your portal password was updated. You can sign in now.
                                            </p>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={closeForgotModal}
                                        className="w-full min-h-[46px] cursor-pointer rounded-full bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-sm font-medium text-white transition-all"
                                    >
                                        Continue to sign in
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
