"use client";

import { useState } from "react";
import { MessageSquare, X, Send, Loader2 } from "lucide-react";
import Toast from "./Toast";

interface FeedbackPopupProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function FeedbackPopup({ isOpen, onClose }: FeedbackPopupProps) {
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        company: "",
        designation: "",
        rating: 0,
        message: "",
    });
    const [submitting, setSubmitting] = useState(false);
    const [showToast, setShowToast] = useState(false);
    const [toastMessage, setToastMessage] = useState("");
    const [toastType, setToastType] = useState<"success" | "error">("success");

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleRatingClick = (rating: number) => {
        setFormData((prev) => ({ ...prev, rating }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.name || !formData.email || !formData.message || formData.rating === 0) {
            setToastMessage("Please fill in all required fields");
            setToastType("error");
            setShowToast(true);
            return;
        }

        setSubmitting(true);

        try {
            const response = await fetch("/api/feedback/submit", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(formData),
            });

            const result = await response.json();

            if (response.ok) {
                setToastMessage("Thank you for your feedback! We appreciate your input.");
                setToastType("success");
                setShowToast(true);

                setTimeout(() => {
                    setFormData({
                        name: "",
                        email: "",
                        company: "",
                        designation: "",
                        rating: 0,
                        message: "",
                    });
                    onClose();
                }, 1500);
            } else {
                setToastMessage(result.error || "Failed to submit feedback. Please try again.");
                setToastType("error");
                setShowToast(true);
            }
        } catch (error) {
            console.error("Error submitting feedback:", error);
            setToastMessage("An error occurred. Please try again later.");
            setToastType("error");
            setShowToast(true);
        } finally {
            setSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <>
            {isOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-gray-900/60 backdrop-blur-xs p-3 sm:p-6 overflow-hidden">
                    <div className="absolute inset-0" onClick={onClose} />

                    {/* Dashboard-Matched Modal Container */}
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative z-[10000] w-full max-w-lg max-h-[92dvh] bg-white rounded-md shadow-2xl border border-gray-100 overflow-hidden flex flex-col my-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header - Navy Gradient matching GetInTouchPopup */}
                        <div
                            className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 text-white shrink-0"
                            style={{ background: "linear-gradient(135deg, #06124f, #0a2a5e)" }}
                        >
                            <div className="flex items-center gap-2 font-bold text-sm sm:text-base text-white">
                                <MessageSquare className="h-5 w-5 text-teal-300" />
                                Share Your Feedback
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                className="rounded-md p-1.5 min-w-[36px] min-h-[36px] flex items-center justify-center text-white/70 hover:bg-white/10 hover:text-white transition cursor-pointer"
                                aria-label="Close"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Form Body */}
                        <form
                            onSubmit={handleSubmit}
                            className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-4 text-sm text-gray-700"
                        >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                        Full Name <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        required
                                        disabled={submitting}
                                        placeholder="Your full name"
                                        className="w-full px-3.5 py-2 rounded-md border border-gray-200 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#0a2a5e]/20 focus:border-[#0a2a5e] disabled:opacity-50"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                        Email Address <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleInputChange}
                                        required
                                        disabled={submitting}
                                        placeholder="name@company.com"
                                        className="w-full px-3.5 py-2 rounded-md border border-gray-200 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#0a2a5e]/20 focus:border-[#0a2a5e] disabled:opacity-50"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                        Company Name
                                    </label>
                                    <input
                                        type="text"
                                        name="company"
                                        value={formData.company}
                                        onChange={handleInputChange}
                                        disabled={submitting}
                                        placeholder="Company / Organization"
                                        className="w-full px-3.5 py-2 rounded-md border border-gray-200 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#0a2a5e]/20 focus:border-[#0a2a5e] disabled:opacity-50"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                        Designation
                                    </label>
                                    <input
                                        type="text"
                                        name="designation"
                                        value={formData.designation}
                                        onChange={handleInputChange}
                                        disabled={submitting}
                                        placeholder="Your role"
                                        className="w-full px-3.5 py-2 rounded-md border border-gray-200 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#0a2a5e]/20 focus:border-[#0a2a5e] disabled:opacity-50"
                                    />
                                </div>
                            </div>

                            {/* Rating */}
                            <div>
                                <div className="mb-1.5 flex items-center justify-between">
                                    <label className="block text-xs font-semibold text-gray-700">
                                        Rating <span className="text-red-500">*</span>
                                    </label>
                                    {formData.rating > 0 && (
                                        <span className="text-xs font-medium text-[#0078D4]">
                                            {["", "Poor", "Fair", "Good", "Very Good", "Excellent"][formData.rating]}
                                        </span>
                                    )}
                                </div>
                                <div className="flex gap-1.5 bg-[#F5F5F7] border border-gray-200 px-3 py-2 rounded-md w-fit">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button
                                            key={star}
                                            type="button"
                                            onClick={() => handleRatingClick(star)}
                                            disabled={submitting}
                                            className="transition-transform hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                        >
                                            <svg
                                                className={`w-6 h-6 transition-colors ${
                                                    star <= formData.rating
                                                        ? "text-[#0078D4] fill-[#0078D4]"
                                                        : "text-gray-300"
                                                }`}
                                                stroke="currentColor"
                                                strokeWidth="1.5"
                                                viewBox="0 0 24 24"
                                                fill={star <= formData.rating ? "currentColor" : "none"}
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                                                />
                                            </svg>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Message */}
                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                    Feedback / Message <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    name="message"
                                    value={formData.message}
                                    onChange={handleInputChange}
                                    required
                                    disabled={submitting}
                                    rows={3}
                                    placeholder="Share your thoughts or experience with VIROS..."
                                    className="w-full px-3.5 py-2 rounded-md border border-gray-200 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#0a2a5e]/20 focus:border-[#0a2a5e] disabled:opacity-50"
                                />
                            </div>

                            {/* Footer - Pill Action Bar matching GetInTouchPopup */}
                            <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#F5F5F7] -mx-4 sm:-mx-6 -mb-4 sm:-mb-6 mt-5 border-t border-gray-200/80 flex items-center justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    disabled={submitting}
                                    className="flex-1 xs:flex-none min-h-[40px] px-5 py-2 text-xs sm:text-sm font-medium text-[#1a1a1a] bg-white hover:bg-gray-100 border border-gray-300 rounded-full cursor-pointer transition-colors disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="flex-1 xs:flex-none min-h-[40px] inline-flex items-center justify-center gap-2 px-6 py-2 text-xs sm:text-sm font-medium text-white bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] rounded-full transition-all cursor-pointer disabled:opacity-50"
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            <span>Submitting...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Send className="w-4 h-4" />
                                            <span>Submit Feedback</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Toast */}
            {showToast && (
                <Toast
                    message={toastMessage}
                    type={toastType}
                    onClose={() => setShowToast(false)}
                />
            )}
        </>
    );
}
