"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Toast from "@/components/Toast";
import { Phone, Mail, MapPin, Building2, Headphones, Send } from "lucide-react";

export default function ContactPageClient() {
    const [isVisible, setIsVisible] = useState(false);
    const [content, setContent] = useState<any>(null);
    const [departments, setDepartments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // Form state
    const [formData, setFormData] = useState({
        name: "",
        phone: "",
        email: "",
        company: "",
        subject: "General Inquiry",
        message: "",
    });
    const [submitting, setSubmitting] = useState(false);

    // Toast state
    const [showToast, setShowToast] = useState(false);
    const [toastMessage, setToastMessage] = useState("");
    const [toastType, setToastType] = useState<"success" | "error">("success");

    useEffect(() => {
        setIsVisible(true);
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [contentRes, departmentsRes] = await Promise.all([
                fetch("/api/contact/content"),
                fetch("/api/contact/departments"),
            ]);

            if (contentRes.ok) {
                const contentData = await contentRes.json();
                setContent(contentData);
            }
            if (departmentsRes.ok) {
                const deptData = await departmentsRes.json();
                setDepartments(Array.isArray(deptData) ? deptData : []);
            }
        } catch (error) {
            console.error("Error fetching contact data:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.name || !formData.email || !formData.phone || !formData.message) {
            setToastMessage("Please fill in all required fields");
            setToastType("error");
            setShowToast(true);
            return;
        }

        setSubmitting(true);

        try {
            const response = await fetch("/api/contact/submit", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    ...formData,
                    source: "contact_page",
                }),
            });

            const result = await response.json();

            if (response.ok) {
                setToastMessage("Message sent successfully! We'll get back to you soon.");
                setToastType("success");
                setShowToast(true);

                setFormData({
                    name: "",
                    phone: "",
                    email: "",
                    company: "",
                    subject: "General Inquiry",
                    message: "",
                });
            } else {
                setToastMessage(result.error || "Failed to send message. Please try again.");
                setToastType("error");
                setShowToast(true);
            }
        } catch (error) {
            console.error("Error submitting form:", error);
            setToastMessage("An error occurred. Please try again later.");
            setToastType("error");
            setShowToast(true);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-[#F9F7F1] flex items-center justify-center p-6">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-2 border-[#0078D4] border-t-transparent rounded-full animate-spin" />
                    <p className="text-xs font-medium text-[#424242]">Loading contact details...</p>
                </div>
            </div>
        );
    }

    const data = content || {
        hero_title: "Let's Start a Conversation",
        hero_description:
            "Have a question about our enterprise AIDC products, partner solutions, or AMC services? We're here to help you find the right fit.",
        general_phone: "+91 837792-9141",
        general_email_support: "customercare@virosentrepreneurs.com",
        general_email_info: "info@virosentrepreneurs.com",
        address: "25/2, Block B, Molarband Extension Badarpur, New Delhi, Delhi 110044",
        care_title: "Customer Care & Dispatch Related Inquiries",
        care_description:
            "We are committed to delivering dependable support. If you need urgent dispatch tracking or service escalation assistance, reach out directly.",
        care_email: "customercare@virosentrepreneurs.com",
        care_phone: "+91-987102-9141",
        social_twitter: "#",
        social_linkedin: "#",
        social_facebook: "#",
        social_instagram: "#",
        social_youtube: "#",
    };

    const cleanTel = (phone?: string) => (phone ? phone.replace(/[^+\d]/g, "") : "");

    return (
        <div className="min-h-screen bg-white text-black antialiased overflow-x-clip">
            {/* Deep Blue Surface Hero Section */}
            <section className="relative bg-[#04163b] text-white py-12 sm:py-16 lg:py-24 overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_30%,rgba(0,120,212,0.28),transparent_60%)] pointer-events-none" />
                <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                    <div
                        className={`grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-12 transition-all duration-700 ${
                            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                        }`}
                    >
                        {/* Left Hero Content */}
                        <div className="lg:col-span-7">
                            <span className="inline-block text-xs font-medium uppercase tracking-widest text-[#38bdf8] mb-3">
                                Get in Touch
                            </span>
                            <h1 className="text-3xl sm:text-5xl lg:text-[54px] xl:text-[62px] font-light text-white leading-[1.06] tracking-tight mb-4 sm:mb-5">
                                {data.hero_title}
                            </h1>
                            <p className="text-sm sm:text-lg lg:text-xl font-light text-white/80 leading-relaxed max-w-2xl mb-7 sm:mb-8">
                                {data.hero_description}
                            </p>

                            <div className="flex flex-col xs:flex-row flex-wrap items-stretch xs:items-center gap-3 sm:gap-4">
                                <a
                                    href="#contact-form"
                                    className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-sm font-medium rounded-full transition-all"
                                >
                                    Send a Message
                                </a>
                                {data.general_phone && (
                                    <a
                                        href={`tel:${cleanTel(data.general_phone)}`}
                                        className="inline-flex items-center justify-center min-h-[44px] gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/20 border border-white/15 text-white text-sm font-normal rounded-full transition-colors"
                                    >
                                        <Phone className="w-4 h-4 text-[#38bdf8]" />
                                        <span>{data.general_phone}</span>
                                    </a>
                                )}
                            </div>
                        </div>

                        {/* Right Frosted Enterprise Support Visual Card */}
                        <div className="lg:col-span-5">
                            <div className="rounded-[18px] sm:rounded-[22px] bg-white/[0.06] backdrop-blur-md border border-white/15 p-3 sm:p-4 shadow-2xl">
                                <div className="relative aspect-[4/3] w-full rounded-[12px] sm:rounded-[16px] overflow-hidden bg-[#f5f5f7]">
                                    <Image
                                        src="/support-avatar.jpg"
                                        alt="VIROS Dedicated Sales & Technical Support Specialist"
                                        fill
                                        priority
                                        sizes="(max-width: 1023px) 100vw, 42vw"
                                        className="object-cover object-top"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-[#04163b]/75 via-transparent to-transparent pointer-events-none" />
                                    <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 rounded-[12px] bg-[#04163b]/85 backdrop-blur-md border border-white/15 px-3.5 py-2.5 flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="text-xs sm:text-sm font-medium text-white truncate">
                                                Dedicated Enterprise Desk
                                            </div>
                                            <div className="text-[11px] text-white/75 truncate">
                                                Mon &ndash; Sat, 9:00 AM &ndash; 6:00 PM
                                            </div>
                                        </div>
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-medium shrink-0 border border-emerald-400/30">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                            Online
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Warm Cream Main Contact Form & Info Card */}
            <section id="contact-form" className="py-10 sm:py-16 lg:py-20 bg-[#F9F7F1] border-b border-gray-200/80">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                    <div className="bg-white rounded-[16px] sm:rounded-[20px] border border-gray-200/80 shadow-sm overflow-hidden">
                        <div className="grid grid-cols-1 lg:grid-cols-12">
                            {/* Left Side: Direct Contact Information */}
                            <div className="lg:col-span-5 bg-[#04163b] p-6 sm:p-10 lg:p-12 text-white relative overflow-hidden flex flex-col justify-between">
                                <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,rgba(0,120,212,0.28),transparent_55%)] pointer-events-none" />

                                <div className="relative z-10 space-y-8">
                                    <div>
                                        <span className="text-xs font-medium uppercase tracking-widest text-[#38bdf8] block mb-2">
                                            Direct Channels
                                        </span>
                                        <h2 className="text-2xl sm:text-3xl font-light text-white">
                                            Contact Information
                                        </h2>
                                        <p className="text-xs sm:text-sm font-light text-white/70 mt-1.5">
                                            Reach out directly via phone, email, or visit our Delhi NCR headquarters.
                                        </p>
                                    </div>

                                    <div className="space-y-6">
                                        {data.general_phone && (
                                            <a
                                                href={`tel:${cleanTel(data.general_phone)}`}
                                                className="flex items-start gap-4 group"
                                            >
                                                <div className="w-11 h-11 rounded-[12px] bg-[#0078D4]/20 border border-[#0078D4]/40 flex items-center justify-center shrink-0 text-[#38bdf8] group-hover:bg-[#0078D4] group-hover:text-white transition-colors">
                                                    <Phone className="w-5 h-5" />
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="text-xs uppercase tracking-wider text-white/55 font-medium">
                                                        Phone
                                                    </div>
                                                    <div className="text-sm sm:text-base font-normal text-white group-hover:text-[#38bdf8] transition-colors mt-0.5">
                                                        {data.general_phone}
                                                    </div>
                                                    <div className="text-xs text-white/50 mt-0.5">
                                                        Mon &ndash; Sat, 9:00 AM &ndash; 6:00 PM
                                                    </div>
                                                </div>
                                            </a>
                                        )}

                                        {(data.general_email_support || data.general_email_info) && (
                                            <div className="flex items-start gap-4">
                                                <div className="w-11 h-11 rounded-[12px] bg-[#0078D4]/20 border border-[#0078D4]/40 flex items-center justify-center shrink-0 text-[#38bdf8]">
                                                    <Mail className="w-5 h-5" />
                                                </div>
                                                <div className="min-w-0 space-y-1">
                                                    <div className="text-xs uppercase tracking-wider text-white/55 font-medium">
                                                        Email
                                                    </div>
                                                    {data.general_email_support && (
                                                        <a
                                                            href={`mailto:${data.general_email_support}`}
                                                            className="block text-sm font-light text-white/90 hover:text-[#38bdf8] break-all transition-colors"
                                                        >
                                                            {data.general_email_support}
                                                        </a>
                                                    )}
                                                    {data.general_email_info && (
                                                        <a
                                                            href={`mailto:${data.general_email_info}`}
                                                            className="block text-sm font-light text-white/90 hover:text-[#38bdf8] break-all transition-colors"
                                                        >
                                                            {data.general_email_info}
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {data.address && (
                                            <div className="flex items-start gap-4">
                                                <div className="w-11 h-11 rounded-[12px] bg-[#0078D4]/20 border border-[#0078D4]/40 flex items-center justify-center shrink-0 text-[#38bdf8]">
                                                    <MapPin className="w-5 h-5" />
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="text-xs uppercase tracking-wider text-white/55 font-medium">
                                                        Headquarters
                                                    </div>
                                                    <p className="text-sm font-light text-white/85 mt-1 leading-relaxed whitespace-pre-line">
                                                        {data.address}
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Social Icons Row */}
                                {(data.social_twitter !== "#" ||
                                    data.social_linkedin !== "#" ||
                                    data.social_facebook !== "#" ||
                                    data.social_instagram !== "#" ||
                                    data.social_youtube !== "#") && (
                                    <div className="relative z-10 mt-10 pt-8 border-t border-white/10">
                                        <div className="text-xs uppercase tracking-wider text-white/55 font-medium mb-3">
                                            Connect With Us
                                        </div>
                                        <div className="flex flex-wrap gap-2.5">
                                            {data.social_twitter && data.social_twitter !== "#" && (
                                                <a
                                                    href={data.social_twitter}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    aria-label="Twitter"
                                                    className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#0078D4] flex items-center justify-center text-white transition-colors"
                                                >
                                                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                                                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                                                    </svg>
                                                </a>
                                            )}
                                            {data.social_linkedin && data.social_linkedin !== "#" && (
                                                <a
                                                    href={data.social_linkedin}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    aria-label="LinkedIn"
                                                    className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#0078D4] flex items-center justify-center text-white transition-colors"
                                                >
                                                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                                                        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                                                    </svg>
                                                </a>
                                            )}
                                            {data.social_facebook && data.social_facebook !== "#" && (
                                                <a
                                                    href={data.social_facebook}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    aria-label="Facebook"
                                                    className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#0078D4] flex items-center justify-center text-white transition-colors"
                                                >
                                                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                                                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                                                    </svg>
                                                </a>
                                            )}
                                            {data.social_instagram && data.social_instagram !== "#" && (
                                                <a
                                                    href={data.social_instagram}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    aria-label="Instagram"
                                                    className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#0078D4] flex items-center justify-center text-white transition-colors"
                                                >
                                                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                                                        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                                                    </svg>
                                                </a>
                                            )}
                                            {data.social_youtube && data.social_youtube !== "#" && (
                                                <a
                                                    href={data.social_youtube}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    aria-label="YouTube"
                                                    className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#0078D4] flex items-center justify-center text-white transition-colors"
                                                >
                                                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                                                        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                                                    </svg>
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Right Side: Clean Surface Contact Form */}
                            <div className="lg:col-span-7 p-5 sm:p-10 lg:p-12">
                                <div className="mb-6">
                                    <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block mb-1.5">
                                        Inquiry Form
                                    </span>
                                    <h2 className="text-2xl sm:text-3xl font-light text-black">
                                        Send us a Message
                                    </h2>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-[#262626] block">
                                                Your Name <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                name="name"
                                                value={formData.name}
                                                onChange={handleInputChange}
                                                required
                                                disabled={submitting}
                                                className="w-full px-3.5 py-2.5 rounded-[10px] border border-gray-300 text-sm focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 outline-none transition-all disabled:opacity-50"
                                                placeholder="Enter your name"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-[#262626] block">
                                                Phone Number <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="tel"
                                                name="phone"
                                                value={formData.phone}
                                                onChange={handleInputChange}
                                                required
                                                disabled={submitting}
                                                className="w-full px-3.5 py-2.5 rounded-[10px] border border-gray-300 text-sm focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 outline-none transition-all disabled:opacity-50"
                                                placeholder="Enter your phone number"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-[#262626] block">
                                                Email Address <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="email"
                                                name="email"
                                                value={formData.email}
                                                onChange={handleInputChange}
                                                required
                                                disabled={submitting}
                                                className="w-full px-3.5 py-2.5 rounded-[10px] border border-gray-300 text-sm focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 outline-none transition-all disabled:opacity-50"
                                                placeholder="Enter your email address"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-[#262626] block">
                                                Company Name <span className="text-[#616161] font-normal">(Optional)</span>
                                            </label>
                                            <input
                                                type="text"
                                                name="company"
                                                value={formData.company}
                                                onChange={handleInputChange}
                                                disabled={submitting}
                                                className="w-full px-3.5 py-2.5 rounded-[10px] border border-gray-300 text-sm focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 outline-none transition-all disabled:opacity-50"
                                                placeholder="Company name (optional)"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-[#262626] block">
                                            Subject
                                        </label>
                                        <select
                                            name="subject"
                                            value={formData.subject}
                                            onChange={handleInputChange}
                                            disabled={submitting}
                                            className="w-full px-3.5 py-2.5 rounded-[10px] border border-gray-300 text-sm bg-white focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 outline-none transition-all disabled:opacity-50"
                                        >
                                            <option>General Inquiry</option>
                                            <option>Product Support</option>
                                            <option>Request Quote</option>
                                            <option>Partnership Opportunity</option>
                                        </select>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-[#262626] block">
                                            Message <span className="text-red-500">*</span>
                                        </label>
                                        <textarea
                                            rows={4}
                                            name="message"
                                            value={formData.message}
                                            onChange={handleInputChange}
                                            required
                                            disabled={submitting}
                                            className="w-full px-3.5 py-2.5 rounded-[10px] border border-gray-300 text-sm focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 outline-none transition-all resize-none disabled:opacity-50"
                                            placeholder="Write your message..."
                                        />
                                    </div>

                                    <div className="pt-2">
                                        <button
                                            type="submit"
                                            disabled={submitting}
                                            className="w-full sm:w-auto min-h-[46px] px-8 py-3 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white font-medium text-sm rounded-full transition-all disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                            <Send className="w-4 h-4" />
                                            {submitting ? "Sending..." : "Send Message"}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Department Contact Section */}
            {departments.length > 0 && (
                <section className="py-12 sm:py-20 bg-white">
                    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-2">
                            <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block">
                                Specialized Desks
                            </span>
                            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-black tracking-tight">
                                Contact by Department
                            </h2>
                            <p className="text-sm sm:text-lg font-light text-[#424242]">
                                Connect directly with our dedicated teams for faster technical and sales assistance.
                            </p>
                        </div>

                        <div
                            className={`grid grid-cols-1 sm:grid-cols-2 ${
                                departments.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
                            } gap-4 sm:gap-6`}
                        >
                            {departments.map((dept) => (
                                <div
                                    key={dept.id}
                                    className="bg-[#F5F5F7] rounded-[16px] sm:rounded-[20px] p-5 sm:p-7 border border-gray-200/70 hover:border-[#0078D4]/35 hover:bg-white hover:shadow-md transition-all flex flex-col justify-between gap-5"
                                >
                                    <div>
                                        <div className="w-11 h-11 rounded-[12px] bg-[#0078D4]/10 text-[#0078D4] flex items-center justify-center mb-4">
                                            <Building2 className="w-5 h-5" />
                                        </div>
                                        <h3 className="text-lg sm:text-xl font-medium text-black mb-1.5">
                                            {dept.title}
                                        </h3>
                                        <p className="text-xs sm:text-sm font-light text-[#424242] leading-relaxed">
                                            {dept.description}
                                        </p>
                                    </div>

                                    <div className="space-y-2.5 pt-3 border-t border-gray-200/70">
                                        {dept.email_1 && (
                                            <a
                                                href={`mailto:${dept.email_1}`}
                                                className="flex items-center gap-2 text-xs sm:text-sm text-[#0078D4] hover:underline break-all"
                                            >
                                                <Mail className="w-3.5 h-3.5 shrink-0" />
                                                <span>{dept.email_1}</span>
                                            </a>
                                        )}
                                        {dept.email_2 && (
                                            <a
                                                href={`mailto:${dept.email_2}`}
                                                className="flex items-center gap-2 text-xs sm:text-sm text-[#0078D4] hover:underline break-all"
                                            >
                                                <Mail className="w-3.5 h-3.5 shrink-0" />
                                                <span>{dept.email_2}</span>
                                            </a>
                                        )}

                                        <div className="flex flex-col gap-2 pt-1">
                                            {dept.phone_1 && (
                                                <a
                                                    href={`tel:${cleanTel(dept.phone_1)}`}
                                                    className="min-h-[40px] px-3.5 py-2 rounded-full bg-white border border-gray-200 hover:border-[#0078D4] text-xs font-medium text-[#1a1a1a] hover:text-[#0078D4] inline-flex items-center justify-center gap-2 transition-colors"
                                                >
                                                    <Phone className="w-3.5 h-3.5 text-[#0078D4] shrink-0" />
                                                    <span className="whitespace-nowrap">{dept.phone_1}</span>
                                                </a>
                                            )}
                                            {dept.phone_2 && (
                                                <a
                                                    href={`tel:${cleanTel(dept.phone_2)}`}
                                                    className="min-h-[40px] px-3.5 py-2 rounded-full bg-white border border-gray-200 hover:border-[#0078D4] text-xs font-medium text-[#1a1a1a] hover:text-[#0078D4] inline-flex items-center justify-center gap-2 transition-colors"
                                                >
                                                    <Phone className="w-3.5 h-3.5 text-[#0078D4] shrink-0" />
                                                    <span className="whitespace-nowrap">{dept.phone_2}</span>
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* Customer Care & Escalations Deep-Blue Banner */}
            <section className="py-12 sm:py-16 lg:py-20 bg-[#F9F7F1] border-t border-gray-200/80">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
                    <div className="bg-[#04163b] text-white rounded-[16px] sm:rounded-[20px] p-6 sm:p-10 lg:p-14 relative overflow-hidden text-center">
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(0,120,212,0.28),transparent_55%)] pointer-events-none" />

                        <div className="relative z-10 max-w-3xl mx-auto space-y-6">
                            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#0078D4]/20 border border-[#0078D4]/40 flex items-center justify-center mx-auto text-[#38bdf8]">
                                <Headphones className="w-6 h-6 sm:w-7 sm:h-7" />
                            </div>

                            <div className="space-y-2.5">
                                <h2 className="text-2xl sm:text-4xl font-light text-white leading-tight">
                                    {data.care_title}
                                </h2>
                                <p className="text-sm sm:text-base font-light text-white/80 max-w-2xl mx-auto leading-relaxed">
                                    {data.care_description}
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 max-w-2xl mx-auto pt-2">
                                {data.care_email && (
                                    <a
                                        href={`mailto:${data.care_email}`}
                                        className="bg-[#0b2a66]/80 hover:bg-[#0b2a66] border border-white/15 rounded-[14px] p-4 flex items-center gap-3.5 text-left transition-colors"
                                    >
                                        <div className="w-10 h-10 rounded-full bg-[#0078D4] text-white flex items-center justify-center shrink-0">
                                            <Mail className="w-4 h-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-[11px] uppercase tracking-wider text-white/60 font-medium">
                                                Email Escalation
                                            </div>
                                            <div className="text-xs sm:text-sm font-medium text-white break-all mt-0.5">
                                                {data.care_email}
                                            </div>
                                        </div>
                                    </a>
                                )}

                                {data.care_phone && (
                                    <a
                                        href={`tel:${cleanTel(data.care_phone)}`}
                                        className="bg-[#0b2a66]/80 hover:bg-[#0b2a66] border border-white/15 rounded-[14px] p-4 flex items-center gap-3.5 text-left transition-colors"
                                    >
                                        <div className="w-10 h-10 rounded-full bg-[#0078D4] text-white flex items-center justify-center shrink-0">
                                            <Phone className="w-4 h-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-[11px] uppercase tracking-wider text-white/60 font-medium">
                                                Call Support Desk
                                            </div>
                                            <div className="text-xs sm:text-sm font-medium text-white mt-0.5">
                                                {data.care_phone}
                                            </div>
                                        </div>
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Toast Notification */}
            {showToast && (
                <Toast
                    message={toastMessage}
                    type={toastType}
                    onClose={() => setShowToast(false)}
                />
            )}
        </div>
    );
}
