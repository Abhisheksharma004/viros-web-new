"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
    Briefcase,
    Building2,
    Camera,
    Check,
    CreditCard,
    GraduationCap,
    KeyRound,
    Loader2,
    Mail,
    Monitor,
    Moon,
    Pencil,
    Phone,
    RefreshCw,
    ShieldCheck,
    Sun,
    Trash2,
    User,
    Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import EmployeeProfileEditModal from "@/components/employee-dashboard/EmployeeProfileEditModal";
import { useEmployeeTheme, type EmployeeThemeMode } from "@/context/EmployeeThemeContext";
import {
    profileToFormValues,
    type EmployeeProfileFormValues,
} from "@/lib/employeeProfileFormSections";

type EmployeeProfile = EmployeeProfileFormValues & {
    portalEmail: string;
    portalStatus: string;
    profilePhotoUrl: string;
};

function normalizeProfile(data: Record<string, unknown>): EmployeeProfile {
    const base = profileToFormValues(data as Partial<EmployeeProfileFormValues>);
    const str = (key: string) => (typeof data[key] === "string" ? data[key] : "");

    return {
        ...base,
        portalEmail: str("portalEmail"),
        portalStatus: str("portalStatus"),
        profilePhotoUrl: str("profilePhotoUrl"),
    };
}

async function compressProfilePhoto(file: File): Promise<{ blob: Blob; filename: string }> {
    const TARGET_SIZE = 320;
    const objectUrl = URL.createObjectURL(file);

    try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error("Could not read selected image"));
            el.src = objectUrl;
        });

        const canvas = document.createElement("canvas");
        canvas.width = TARGET_SIZE;
        canvas.height = TARGET_SIZE;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Image processing is unavailable");

        const minSide = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
        const sx = Math.max(0, ((img.naturalWidth || img.width) - minSide) / 2);
        const sy = Math.max(0, ((img.naturalHeight || img.height) - minSide) / 2);

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, TARGET_SIZE, TARGET_SIZE);

        const webpBlob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob((b) => resolve(b), "image/webp", 0.85),
        );
        if (webpBlob && webpBlob.type === "image/webp") {
            return { blob: webpBlob, filename: "avatar.webp" };
        }

        const jpegBlob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob((b) => resolve(b), "image/jpeg", 0.85),
        );
        if (jpegBlob) {
            return { blob: jpegBlob, filename: "avatar.jpg" };
        }

        throw new Error("Failed to compress image");
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
}

function display(value: string) {
    const v = value.trim();
    return v || "—";
}

function hasValue(value: string) {
    return value.trim().length > 0;
}

function hasAny(values: string[]) {
    return values.some(hasValue);
}

function ProfileField({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-[6px] border border-gray-100 bg-[#F5F5F7]/60 px-3 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#616161]">{label}</p>
            <p className="mt-0.5 text-sm font-medium text-[#1a1a1a] break-words">{display(value)}</p>
        </div>
    );
}

function StatusBadge({ status, variant = "employee" }: { status: string; variant?: "employee" | "portal" }) {
    const s = status.trim() || "—";
    const isActive = s === "Active";
    const isWarning = variant === "portal" && s === "Disabled";

    const tone = isActive
        ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
        : isWarning
          ? "bg-amber-50 text-amber-800 border-amber-200/80"
          : "bg-[#F5F5F7] text-[#262626] border-gray-200/80";

    return (
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${tone}`}>
            {isActive ? <Check className="h-3 w-3 shrink-0" strokeWidth={2.5} aria-hidden /> : null}
            {variant === "portal" && s !== "—" ? `Portal: ${s}` : s}
        </span>
    );
}

function SectionCard({
    title,
    icon: Icon,
    children,
}: {
    title: string;
    icon: LucideIcon;
    children: React.ReactNode;
}) {
    return (
        <section className="rounded-[8px] border border-gray-200/80 bg-white shadow-xs overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-gray-100 flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[#0078D4]/10 text-[#0078D4]">
                    <Icon className="h-3.5 w-3.5" aria-hidden />
                </span>
                <h2 className="text-sm font-semibold text-[#1a1a1a]">{title}</h2>
            </div>
            <div className="p-3 sm:p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-2.5">
                {children}
            </div>
        </section>
    );
}

export default function EmployeeProfilePage() {
    const [profile, setProfile] = useState<EmployeeProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [saveMessage, setSaveMessage] = useState("");
    const [photoError, setPhotoError] = useState("");
    const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
    const photoInputRef = useRef<HTMLInputElement | null>(null);
    const { mode: themeMode, setMode: setThemeMode } = useEmployeeTheme();

    const loadProfile = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");

        try {
            const response = await fetch("/api/employee/profile", { cache: "no-store" });
            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load profile");
            }

            setProfile(normalizeProfile(data as Record<string, unknown>));
        } catch (error) {
            setLoadError(error instanceof Error ? error.message : "Failed to load profile");
            setProfile(null);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void loadProfile();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [loadProfile]);

    const initials = useMemo(() => {
        const name = profile?.fullName.trim() || profile?.employeeId || "E";
        const parts = name.split(/\s+/).filter(Boolean);
        if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
        return name.charAt(0).toUpperCase();
    }, [profile]);

    const formInitialValues = useMemo(() => (profile ? profileToFormValues(profile) : null), [profile]);

    const handleProfileSaved = (data: Record<string, unknown>) => {
        setProfile(normalizeProfile(data));
        setSaveMessage("Profile updated successfully");
    };

    const handlePhotoFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;

        setPhotoError("");
        setSaveMessage("");

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            setPhotoError("Please choose a JPG, PNG, or WebP image.");
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            setPhotoError("Selected image must be smaller than 10 MB.");
            return;
        }

        setIsUploadingPhoto(true);
        try {
            const { blob, filename } = await compressProfilePhoto(file);
            const formData = new FormData();
            formData.append("file", blob, filename);

            const response = await fetch("/api/employee/profile/photo", {
                method: "POST",
                body: formData,
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to upload photo");
            }

            const nextUrl = typeof data.profilePhotoUrl === "string" ? data.profilePhotoUrl : "";
            setProfile((prev) => (prev ? { ...prev, profilePhotoUrl: nextUrl } : prev));
            setSaveMessage("Profile photo updated successfully");
            window.dispatchEvent(
                new CustomEvent("employee-profile-photo-updated", { detail: { profilePhotoUrl: nextUrl } }),
            );
        } catch (error) {
            setPhotoError(error instanceof Error ? error.message : "Failed to upload photo");
        } finally {
            setIsUploadingPhoto(false);
        }
    };

    const handleRemovePhoto = async () => {
        setPhotoError("");
        setSaveMessage("");
        setIsUploadingPhoto(true);
        try {
            const response = await fetch("/api/employee/profile/photo", { method: "DELETE" });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to remove photo");
            }
            setProfile((prev) => (prev ? { ...prev, profilePhotoUrl: "" } : prev));
            setSaveMessage("Profile photo removed");
            window.dispatchEvent(
                new CustomEvent("employee-profile-photo-updated", { detail: { profilePhotoUrl: "" } }),
            );
        } catch (error) {
            setPhotoError(error instanceof Error ? error.message : "Failed to remove photo");
        } finally {
            setIsUploadingPhoto(false);
        }
    };

    if (isLoading) {
        return (
            <div className="space-y-4">
                <div className="flex min-h-[280px] flex-col items-center justify-center rounded-[8px] border border-gray-200/80 bg-white shadow-xs">
                    <Loader2 className="h-7 w-7 animate-spin text-[#0078D4]" aria-hidden />
                    <p className="mt-2.5 text-xs font-medium text-[#616161]">Loading your profile…</p>
                </div>
            </div>
        );
    }

    if (loadError || !profile || !formInitialValues) {
        return (
            <div className="rounded-[8px] border border-red-200 bg-white px-6 py-10 text-center space-y-4 shadow-xs">
                <p className="text-sm font-medium text-red-700">{loadError || "Profile not available"}</p>
                <button
                    type="button"
                    onClick={() => void loadProfile()}
                    className="inline-flex items-center gap-2 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-4 py-2 text-sm font-medium text-white transition-colors cursor-pointer"
                >
                    <RefreshCw className="h-4 w-4" aria-hidden />
                    Try again
                </button>
            </div>
        );
    }

    const p = profile;

    const showBasic = hasAny([
        p.gender,
        p.dateOfBirth,
        p.maritalStatus,
        p.bloodGroup,
        p.nationality,
        p.religion,
        p.category,
    ]);
    const showContact = hasAny([
        p.personalEmail,
        p.personalMobileNumber,
        p.officialEmail,
        p.officialMobileNumber,
        p.currentAddress,
        p.permanentAddress,
    ]);
    const showParent = hasAny([p.parentName, p.parentMobileNumber, p.parentOccupation, p.guardianRelation]);
    const showWork = hasAny([
        p.department,
        p.role,
        p.employeeType,
        p.employmentCategory,
        p.joiningDate,
        p.workLocation,
        p.branchName,
        p.reportingManager,
        p.probationPeriod,
    ]);
    const showEducation = hasAny([
        p.higherEducationQualification,
        p.higherEducationCourseName,
        p.higherEducationInstitution,
        p.higherEducationPassingYear,
        p.higherEducationCgpaOrPercentage,
        p.higherEducationSpecialization,
    ]);
    const showPrevious = hasAny([
        p.previousCompanyName,
        p.previousDesignation,
        p.previousSalary,
        p.workExperienceYears,
        p.previousJoiningDate,
        p.previousRelievingDate,
        p.reasonForLeaving,
        p.referencePersonName,
        p.referenceContactNumber,
    ]);
    const showIdentity = hasAny([
        p.aadhaarNumber,
        p.panNumber,
        p.passportNumber,
        p.voterIdNumber,
        p.drivingLicenseNumber,
        p.uanNumber,
        p.esicNumber,
        p.pfNumber,
    ]);
    const showBank = hasAny([
        p.bankName,
        p.bankBranchName,
        p.accountHolderName,
        p.accountNumber,
        p.ifscCode,
        p.upiId,
    ]);

    const hasDetailSections =
        showBasic || showContact || showParent || showWork || showEducation || showPrevious || showIdentity || showBank;

    return (
        <div className="space-y-2.5 sm:space-y-3 relative">
            {saveMessage ? (
                <div className="flex items-center gap-2 text-sm font-medium text-emerald-800 rounded-[8px] border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                    <Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
                    <span>{saveMessage}</span>
                </div>
            ) : null}

            {photoError ? (
                <div className="flex items-center gap-2 text-sm font-medium text-red-700 rounded-[8px] border border-red-200 bg-red-50 px-3.5 py-2.5">
                    <span>{photoError}</span>
                </div>
            ) : null}

            <div className="rounded-[10px] border border-gray-200/80 bg-white shadow-xs overflow-hidden">
                <div className="relative overflow-hidden bg-[#04163b] px-3.5 py-3.5 sm:px-5 sm:py-4">
                    <div
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_0%,rgba(0,120,212,0.34),transparent_55%)]"
                        aria-hidden
                    />

                    <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                            <div className="relative shrink-0">
                                <input
                                    ref={photoInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(e) => void handlePhotoFileChange(e)}
                                    className="hidden"
                                />
                                <button
                                    type="button"
                                    disabled={isUploadingPhoto}
                                    onClick={() => photoInputRef.current?.click()}
                                    title="Upload profile photo"
                                    className="group relative flex h-16 w-16 sm:h-[72px] sm:w-[72px] items-center justify-center overflow-hidden rounded-[10px] border border-white/25 bg-[#0078D4] text-lg sm:text-xl font-bold text-white shadow-sm cursor-pointer disabled:opacity-70"
                                >
                                    {p.profilePhotoUrl ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            src={p.profilePhotoUrl}
                                            alt={display(p.fullName)}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        initials
                                    )}
                                    <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
                                        {isUploadingPhoto ? (
                                            <Loader2 className="h-5 w-5 animate-spin text-white" aria-hidden />
                                        ) : (
                                            <Camera className="h-5 w-5 text-white" aria-hidden />
                                        )}
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    disabled={isUploadingPhoto}
                                    onClick={() => photoInputRef.current?.click()}
                                    aria-label="Change profile photo"
                                    className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-white/30 bg-[#0078D4] text-white shadow-sm hover:bg-[#106ebe] transition-colors cursor-pointer disabled:opacity-60"
                                >
                                    {isUploadingPhoto ? (
                                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
                                    ) : (
                                        <Camera className="h-3 w-3" aria-hidden />
                                    )}
                                </button>
                            </div>
                            <div className="min-w-0 flex-1">
                                <span className="inline-flex items-center rounded-full border border-[#38bdf8]/30 bg-[#0078D4]/25 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                    Employee ID: {display(p.employeeId)}
                                </span>
                                <h2 className="mt-1.5 text-lg sm:text-xl font-semibold text-white break-words leading-snug">
                                    {display(p.fullName)}
                                </h2>
                                {(p.role.trim() || p.department.trim()) ? (
                                    <p className="mt-0.5 text-xs sm:text-sm text-white/75 truncate">
                                        {[p.role.trim(), p.department.trim()].filter(Boolean).join(" · ")}
                                    </p>
                                ) : null}
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        disabled={isUploadingPhoto}
                                        onClick={() => photoInputRef.current?.click()}
                                        className="inline-flex items-center gap-1 rounded-[5px] border border-white/20 bg-white/10 px-2 py-1 text-[11px] font-medium text-white hover:bg-white/20 transition-colors cursor-pointer disabled:opacity-50"
                                    >
                                        <Camera className="h-3 w-3" aria-hidden />
                                        <span>{p.profilePhotoUrl ? "Change photo" : "Upload photo"}</span>
                                    </button>
                                    {p.profilePhotoUrl ? (
                                        <button
                                            type="button"
                                            disabled={isUploadingPhoto}
                                            onClick={() => void handleRemovePhoto()}
                                            className="inline-flex items-center gap-1 rounded-[5px] border border-red-400/30 bg-red-500/15 px-2 py-1 text-[11px] font-medium text-red-200 hover:bg-red-500/25 transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                            <Trash2 className="h-3 w-3" aria-hidden />
                                            <span>Remove</span>
                                        </button>
                                    ) : null}
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <Link
                                href="/employee-dashboard/change-password"
                                className="inline-flex items-center gap-1.5 rounded-[6px] border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                            >
                                <KeyRound className="h-3.5 w-3.5 shrink-0" aria-hidden />
                                <span>Password</span>
                            </Link>
                            <button
                                type="button"
                                onClick={() => {
                                    setSaveMessage("");
                                    setIsEditModalOpen(true);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] px-3.5 py-2 text-xs sm:text-sm font-medium text-white shadow-xs transition-colors cursor-pointer"
                                aria-label="Edit profile"
                            >
                                <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden />
                                <span>Edit profile</span>
                            </button>
                        </div>
                    </div>
                </div>

                <div className="p-3 sm:p-4">
                    <div className="flex flex-wrap items-center gap-2 mb-2.5">
                        <StatusBadge status={p.employeeStatus || "—"} variant="employee" />
                        <StatusBadge status={p.portalStatus || "—"} variant="portal" />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
                        <div className="flex items-center gap-3 rounded-[6px] border border-gray-200/70 bg-[#F5F5F7]/70 px-3 py-2">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-[#0078D4]/10 text-[#0078D4]">
                                <Mail className="h-4 w-4" aria-hidden />
                            </span>
                            <div className="min-w-0">
                                <p className="text-[11px] font-medium text-[#616161]">Official email</p>
                                <p className="text-sm font-medium text-[#1a1a1a] break-all sm:truncate">
                                    {display(p.officialEmail || p.portalEmail)}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 rounded-[6px] border border-gray-200/70 bg-[#F5F5F7]/70 px-3 py-2">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-[#0078D4]/10 text-[#0078D4]">
                                <Phone className="h-4 w-4" aria-hidden />
                            </span>
                            <div className="min-w-0">
                                <p className="text-[11px] font-medium text-[#616161]">Official mobile</p>
                                <p className="text-sm font-medium text-[#1a1a1a] break-all">
                                    {display(p.officialMobileNumber)}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Appearance / Theme Setting */}
            <section className="rounded-[8px] border border-gray-200/80 bg-white p-3 sm:p-4 shadow-xs dark:border-white/10 dark:bg-[#111a2e]">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-[#0078D4]/10 text-[#0078D4] dark:bg-[#0078D4]/20 dark:text-[#38bdf8]">
                            <Moon className="h-4 w-4" aria-hidden />
                        </span>
                        <div>
                            <h2 className="text-sm font-semibold text-[#1a1a1a] dark:text-white">App Appearance</h2>
                            <p className="text-xs text-[#616161] dark:text-slate-400">
                                Choose Light, Dark, or match your device system setting
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 rounded-[8px] bg-[#F5F5F7] p-1 dark:bg-white/[0.06] sm:w-auto">
                        {(
                            [
                                { id: "light", label: "Light", icon: Sun },
                                { id: "dark", label: "Dark", icon: Moon },
                                { id: "system", label: "System", icon: Monitor },
                            ] as Array<{ id: EmployeeThemeMode; label: string; icon: typeof Sun }>
                        ).map((opt) => {
                            const Icon = opt.icon;
                            const active = themeMode === opt.id;
                            return (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => setThemeMode(opt.id)}
                                    className={`inline-flex items-center justify-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                                        active
                                            ? "bg-white text-[#0078D4] shadow-2xs dark:bg-[#0078D4] dark:text-white"
                                            : "text-[#616161] hover:text-[#1a1a1a] dark:text-slate-300 dark:hover:text-white"
                                    }`}
                                >
                                    <Icon className="h-3.5 w-3.5" aria-hidden />
                                    <span>{opt.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </section>

            {showBasic && (
                <SectionCard title="Personal information" icon={User}>
                    <ProfileField label="Gender" value={p.gender} />
                    <ProfileField label="Date of birth" value={p.dateOfBirth} />
                    <ProfileField label="Marital status" value={p.maritalStatus} />
                    <ProfileField label="Blood group" value={p.bloodGroup} />
                    <ProfileField label="Nationality" value={p.nationality} />
                    <ProfileField label="Religion" value={p.religion} />
                    <ProfileField label="Category" value={p.category} />
                </SectionCard>
            )}

            {showContact && (
                <SectionCard title="Contact details" icon={Phone}>
                    <ProfileField label="Personal mobile" value={p.personalMobileNumber} />
                    <ProfileField label="Official mobile" value={p.officialMobileNumber} />
                    <ProfileField label="Personal email" value={p.personalEmail} />
                    <ProfileField label="Official email" value={p.officialEmail} />
                    <div className="sm:col-span-2 lg:col-span-3">
                        <ProfileField label="Current address" value={p.currentAddress} />
                    </div>
                    <div className="sm:col-span-2 lg:col-span-3">
                        <ProfileField label="Permanent address" value={p.permanentAddress} />
                    </div>
                </SectionCard>
            )}

            {showParent && (
                <SectionCard title="Parent / family details" icon={Users}>
                    <ProfileField label="Parent name" value={p.parentName} />
                    <ProfileField label="Parent mobile" value={p.parentMobileNumber} />
                    <ProfileField label="Parent occupation" value={p.parentOccupation} />
                    <ProfileField label="Guardian relation" value={p.guardianRelation} />
                </SectionCard>
            )}

            {showWork && (
                <SectionCard title="Work information" icon={Briefcase}>
                    <ProfileField label="Department" value={p.department} />
                    <ProfileField label="Role / designation" value={p.role} />
                    <ProfileField label="Employee type" value={p.employeeType} />
                    <ProfileField label="Employment category" value={p.employmentCategory} />
                    <ProfileField label="Joining date" value={p.joiningDate} />
                    <ProfileField label="Work location" value={p.workLocation} />
                    <ProfileField label="Branch" value={p.branchName} />
                    <ProfileField label="Reporting manager" value={p.reportingManager} />
                    <ProfileField label="Probation period" value={p.probationPeriod} />
                </SectionCard>
            )}

            {showEducation && (
                <SectionCard title="Education" icon={GraduationCap}>
                    <ProfileField label="Qualification" value={p.higherEducationQualification} />
                    <ProfileField label="Course" value={p.higherEducationCourseName} />
                    <ProfileField label="Institution" value={p.higherEducationInstitution} />
                    <ProfileField label="Passing year" value={p.higherEducationPassingYear} />
                    <ProfileField label="CGPA / percentage" value={p.higherEducationCgpaOrPercentage} />
                    <ProfileField label="Specialization" value={p.higherEducationSpecialization} />
                </SectionCard>
            )}

            {showPrevious && (
                <SectionCard title="Previous employment" icon={Building2}>
                    <ProfileField label="Company" value={p.previousCompanyName} />
                    <ProfileField label="Designation" value={p.previousDesignation} />
                    <ProfileField label="Salary" value={p.previousSalary} />
                    <ProfileField label="Experience (years)" value={p.workExperienceYears} />
                    <ProfileField label="Joining date" value={p.previousJoiningDate} />
                    <ProfileField label="Relieving date" value={p.previousRelievingDate} />
                    <div className="sm:col-span-2 lg:col-span-3">
                        <ProfileField label="Reason for leaving" value={p.reasonForLeaving} />
                    </div>
                    <ProfileField label="Reference person" value={p.referencePersonName} />
                    <ProfileField label="Reference contact" value={p.referenceContactNumber} />
                </SectionCard>
            )}

            {showIdentity && (
                <SectionCard title="Identity & government details" icon={ShieldCheck}>
                    <ProfileField label="Aadhaar" value={p.aadhaarNumber} />
                    <ProfileField label="PAN" value={p.panNumber} />
                    <ProfileField label="Passport" value={p.passportNumber} />
                    <ProfileField label="Voter ID" value={p.voterIdNumber} />
                    <ProfileField label="Driving license" value={p.drivingLicenseNumber} />
                    <ProfileField label="UAN" value={p.uanNumber} />
                    <ProfileField label="ESIC" value={p.esicNumber} />
                    <ProfileField label="PF" value={p.pfNumber} />
                </SectionCard>
            )}

            {showBank && (
                <SectionCard title="Bank details" icon={CreditCard}>
                    <ProfileField label="Bank name" value={p.bankName} />
                    <ProfileField label="Branch" value={p.bankBranchName} />
                    <ProfileField label="Account holder" value={p.accountHolderName} />
                    <ProfileField label="Account number" value={p.accountNumber} />
                    <ProfileField label="IFSC code" value={p.ifscCode} />
                    <ProfileField label="UPI ID" value={p.upiId} />
                </SectionCard>
            )}

            {!hasDetailSections && (
                <div className="rounded-[8px] border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-800">
                    Your profile details are not filled yet. Tap <strong>Edit profile</strong> to complete your
                    employee record.
                </div>
            )}

            <p className="text-xs text-[#616161] flex items-center gap-1.5 px-1">
                <User className="h-3.5 w-3.5 shrink-0" aria-hidden />
                Use Edit profile to update your personal details. Employee ID cannot be changed.
            </p>

            <EmployeeProfileEditModal
                open={isEditModalOpen}
                employeeId={p.employeeId}
                initialValues={formInitialValues}
                onClose={() => setIsEditModalOpen(false)}
                onSaved={handleProfileSaved}
            />
        </div>
    );
}
