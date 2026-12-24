"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
    Camera,
    Loader2,
    MapPin,
    RefreshCw,
    X,
} from "lucide-react";
import PhotoLightbox from "@/components/employee-dashboard/PhotoLightbox";

export type PunchLocation = {
    latitude: number;
    longitude: number;
    accuracy: number;
    address?: string;
};

export type PunchCapture = {
    time: string;
    /** ISO timestamp for accurate late / duration calculations */
    punchedAt: string;
    photoDataUrl: string;
    location: PunchLocation;
};

type AttendancePunchModalProps = {
    mode: "check-in" | "check-out";
    open: boolean;
    onClose: () => void;
    onConfirm: (capture: PunchCapture) => void;
    submitting?: boolean;
};

function formatTime(d: Date) {
    return d.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
        timeZone: "Asia/Kolkata",
    });
}

async function reverseGeocode(lat: number, lng: number): Promise<string | undefined> {
    try {
        const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18`,
            { headers: { Accept: "application/json" } },
        );
        if (!res.ok) return undefined;
        const data = (await res.json()) as { display_name?: string };
        return typeof data.display_name === "string" ? data.display_name : undefined;
    } catch {
        return undefined;
    }
}

export default function AttendancePunchModal({
    mode,
    open,
    onClose,
    onConfirm,
    submitting: submittingExternal = false,
}: AttendancePunchModalProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);

    const [location, setLocation] = useState<PunchLocation | null>(null);
    const [locationError, setLocationError] = useState("");
    const [locationLoading, setLocationLoading] = useState(false);

    const [cameraError, setCameraError] = useState("");
    const [cameraReady, setCameraReady] = useState(false);
    const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [previewPhoto, setPreviewPhoto] = useState(false);

    const stopCamera = useCallback(() => {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        if (videoRef.current) videoRef.current.srcObject = null;
        setCameraReady(false);
    }, []);

    const fetchLocation = useCallback(async () => {
        setLocationLoading(true);
        setLocationError("");
        setLocation(null);

        if (!navigator.geolocation) {
            setLocationError("Geolocation is not supported on this device.");
            setLocationLoading(false);
            return;
        }

        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                const base: PunchLocation = {
                    latitude: pos.coords.latitude,
                    longitude: pos.coords.longitude,
                    accuracy: Math.round(pos.coords.accuracy),
                };
                const address = await reverseGeocode(base.latitude, base.longitude);
                setLocation(address ? { ...base, address } : base);
                setLocationLoading(false);
            },
            (err) => {
                setLocationError(
                    err.code === 1
                        ? "Location permission denied. Allow location to punch attendance."
                        : "Could not get your location. Try again outdoors or enable GPS.",
                );
                setLocationLoading(false);
            },
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
        );
    }, []);

    const startCamera = useCallback(async () => {
        setCameraError("");
        setCapturedPhoto(null);
        stopCamera();

        if (!navigator.mediaDevices?.getUserMedia) {
            setCameraError("Camera is not supported on this device.");
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 640 } },
                audio: false,
            });
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                await videoRef.current.play();
            }
            setCameraReady(true);
        } catch {
            setCameraError("Camera permission denied or unavailable. Allow camera access to continue.");
        }
    }, [stopCamera]);

    useEffect(() => {
        if (!open) {
            const resetTimer = window.setTimeout(() => {
                stopCamera();
                setCapturedPhoto(null);
                setPreviewPhoto(false);
                setLocation(null);
                setLocationError("");
                setCameraError("");
            }, 0);
            return () => window.clearTimeout(resetTimer);
        }

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const initTimer = window.setTimeout(() => {
            void fetchLocation();
            void startCamera();
        }, 0);

        return () => {
            window.clearTimeout(initTimer);
            document.body.style.overflow = prevOverflow;
            stopCamera();
        };
    }, [open, fetchLocation, startCamera, stopCamera]);

    const capturePhoto = () => {
        const video = videoRef.current;
        if (!video || !cameraReady) return;

        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 640;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        setCapturedPhoto(canvas.toDataURL("image/jpeg", 0.85));
        stopCamera();
    };

    const retakePhoto = () => {
        setCapturedPhoto(null);
        void startCamera();
    };

    const handleConfirm = async () => {
        if (!location || !capturedPhoto || submittingExternal) return;
        setSubmitting(true);
        try {
            const punchedAt = new Date();
            await onConfirm({
                time: formatTime(punchedAt),
                punchedAt: punchedAt.toISOString(),
                photoDataUrl: capturedPhoto,
                location,
            });
        } finally {
            setSubmitting(false);
        }
    };

    if (!open) return null;

    const title = mode === "check-in" ? "Check in" : "Check out";
    const busy = submitting || submittingExternal;
    const canSubmit = Boolean(location && capturedPhoto && !busy);

    return (
        <>
            <PhotoLightbox
                open={previewPhoto && Boolean(capturedPhoto)}
                src={capturedPhoto}
                alt="Captured selfie"
                onClose={() => setPreviewPhoto(false)}
            />
            <div
                className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4"
                role="presentation"
            >
                <button
                    type="button"
                    className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                    onClick={() => !busy && onClose()}
                    aria-label="Close dialog backdrop"
                />

                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="punch-modal-title"
                    className="relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[12px] border border-gray-200/80 bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-[10px]"
                >
                    {/* Header */}
                    <div className="relative shrink-0 overflow-hidden bg-[#04163b] px-4 pb-4 pt-5 text-white sm:px-5 sm:pt-5">
                        <div
                            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_0%,rgba(0,120,212,0.34),transparent_55%)]"
                            aria-hidden
                        />
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={busy}
                            className="relative z-10 float-right flex h-9 w-9 items-center justify-center rounded-[6px] bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-50 cursor-pointer"
                            aria-label="Close"
                        >
                            <X className="h-4 w-4" />
                        </button>
                        <div className="relative z-10 pr-12">
                            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8]">
                                Attendance Verification
                            </span>
                            <h2 id="punch-modal-title" className="mt-0.5 text-lg font-semibold sm:text-xl">
                                {title}
                            </h2>
                            <p className="mt-0.5 text-xs sm:text-sm text-white/75">
                                Capture your selfie, then confirm GPS location
                            </p>
                        </div>
                    </div>

                    {/* Scrollable body */}
                    <div className="flex-1 overflow-y-auto overscroll-contain bg-[#F5F5F7] p-3.5 sm:p-5">
                        <div className="flex flex-col gap-3.5 md:grid md:grid-cols-2 md:gap-4">
                            {/* Live selfie */}
                            <section className="overflow-hidden rounded-[8px] border border-gray-200/80 bg-white shadow-xs">
                                <div className="flex items-center gap-2 border-b border-gray-100 px-3.5 py-2.5">
                                    <Camera className="h-4 w-4 shrink-0 text-[#0078D4]" aria-hidden />
                                    <span className="text-xs font-semibold text-[#1a1a1a]">Live selfie</span>
                                    {capturedPhoto && (
                                        <span className="ml-auto rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                            Captured
                                        </span>
                                    )}
                                </div>
                                <div className="relative aspect-square mx-auto w-full max-w-[280px] bg-gray-900 sm:max-w-[320px]">
                                    {!capturedPhoto ? (
                                        <>
                                            <video
                                                ref={videoRef}
                                                playsInline
                                                muted
                                                className="absolute inset-0 h-full w-full object-cover"
                                                style={{ transform: "scaleX(-1)" }}
                                            />
                                            {!cameraReady && !cameraError && (
                                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/90">
                                                    <Loader2 className="h-6 w-6 animate-spin text-[#38bdf8]" />
                                                    <p className="text-xs font-medium">Starting camera…</p>
                                                </div>
                                            )}
                                            {cameraError && (
                                                <div className="absolute inset-0 flex items-center justify-center p-4">
                                                    <p className="rounded-[6px] bg-red-500/90 px-3 py-2 text-center text-xs text-white">
                                                        {cameraError}
                                                    </p>
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => setPreviewPhoto(true)}
                                            className="absolute inset-0 h-full w-full cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-[#0078D4] focus:ring-inset"
                                            aria-label="View full size photo"
                                        >
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={capturedPhoto}
                                                alt="Captured attendance selfie"
                                                className="h-full w-full object-cover"
                                                style={{ transform: "scaleX(-1)" }}
                                            />
                                            <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                                                Tap to enlarge
                                            </span>
                                        </button>
                                    )}
                                </div>
                            </section>

                            {/* Live location */}
                            <section className="flex flex-col overflow-hidden rounded-[8px] border border-gray-200/80 bg-white shadow-xs">
                                <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-3.5 py-2.5">
                                    <div className="flex items-center gap-2 text-xs font-semibold text-[#1a1a1a]">
                                        <MapPin className="h-4 w-4 shrink-0 text-[#0078D4]" aria-hidden />
                                        Live location
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => void fetchLocation()}
                                        disabled={locationLoading}
                                        className="inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-[6px] border border-gray-200 bg-white px-2.5 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F7] disabled:opacity-50 cursor-pointer"
                                    >
                                        <RefreshCw
                                            className={`h-3 w-3 ${locationLoading ? "animate-spin text-[#0078D4]" : ""}`}
                                        />
                                        Refresh
                                    </button>
                                </div>
                                <div className="flex flex-1 flex-col justify-center p-3.5 sm:p-4">
                                    {locationLoading && (
                                        <div className="flex items-center gap-2 text-sm text-[#616161]">
                                            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#0078D4]" />
                                            Getting GPS coordinates…
                                        </div>
                                    )}
                                    {locationError && (
                                        <p className="rounded-[6px] border border-red-200 bg-red-50 px-3 py-2.5 text-xs sm:text-sm text-red-700">
                                            {locationError}
                                        </p>
                                    )}
                                    {location && !locationLoading && (
                                        <div className="space-y-2">
                                            <p className="text-xs sm:text-sm leading-relaxed text-[#1a1a1a]">
                                                {location.address ??
                                                    `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}`}
                                            </p>
                                            <p className="text-xs text-[#616161]">
                                                {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}{" "}
                                                · ±{location.accuracy}m
                                            </p>
                                            <a
                                                href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#0078D4] hover:underline"
                                            >
                                                Open in Maps →
                                            </a>
                                        </div>
                                    )}
                                    {!locationLoading && !locationError && !location && (
                                        <p className="text-sm text-[#616161]">Waiting for location…</p>
                                    )}
                                </div>
                            </section>
                        </div>
                    </div>

                    {/* Footer actions */}
                    <div className="shrink-0 border-t border-gray-200/80 bg-white p-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-4">
                        {!capturedPhoto ? (
                            <button
                                type="button"
                                onClick={capturePhoto}
                                disabled={!cameraReady}
                                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] text-sm font-semibold text-white shadow-xs transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                            >
                                <Camera className="h-4 w-4" aria-hidden />
                                Capture photo
                            </button>
                        ) : (
                            <div className="flex flex-col gap-2 sm:flex-row">
                                <button
                                    type="button"
                                    onClick={retakePhoto}
                                    disabled={busy}
                                    className="min-h-[46px] flex-1 rounded-[6px] border border-gray-200 bg-white text-sm font-medium text-[#262626] transition hover:bg-[#F5F5F7] disabled:opacity-50 cursor-pointer"
                                >
                                    Retake
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void handleConfirm()}
                                    disabled={!canSubmit}
                                    className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-[6px] bg-[#0078D4] hover:bg-[#106ebe] text-sm font-semibold text-white shadow-xs transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                >
                                    {busy ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Saving…
                                        </>
                                    ) : (
                                        `Confirm ${mode === "check-in" ? "check-in" : "check-out"}`
                                    )}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
