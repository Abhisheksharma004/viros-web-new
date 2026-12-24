"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from 'react';
import { useCookieConsent } from "@/context/CookieContext";


export default function Footer() {
    const { openPreferencesModal } = useCookieConsent();
    const currentYear = new Date().getFullYear();
    const [contactInfo, setContactInfo] = useState({
        address: '',
        general_phone: '',
        general_email_support: '',
        general_email_info: '',
        social_twitter: '',
        social_linkedin: '',
        social_facebook: '',
        social_instagram: '',
        social_youtube: ''
    });
    const [footerContent, setFooterContent] = useState({
        description: '',
        copyright_text: '',
        developer_text: ''
    });
    const [navbarContent, setNavbarContent] = useState({
        brand_title: '',
        brand_subtitle: ''
    });
    const [newsletterEmail, setNewsletterEmail] = useState('');
    const [newsletterLoading, setNewsletterLoading] = useState(false);
    const [newsletterMessage, setNewsletterMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [contactRes, footerRes, navbarRes] = await Promise.all([
                    fetch('/api/contact/content'),
                    fetch('/api/footer/content'),
                    fetch('/api/navbar/content')
                ]);

                if (contactRes.ok) {
                    const contactData = await contactRes.json();
                    setContactInfo(prev => ({ ...prev, ...contactData }));
                }

                if (footerRes.ok) {
                    const footerData = await footerRes.json();
                    setFooterContent(prev => ({ ...prev, ...footerData }));
                }

                if (navbarRes.ok) {
                    const navbarData = await navbarRes.json();
                    // Navbar API returns {logo_url, brand_title, brand_subtitle, ...}
                    setNavbarContent(prev => ({ ...prev, ...navbarData }));
                }
            } catch (error) {
                console.error('Error fetching footer data:', error);
            }
        };

        fetchData();
    }, []);

    const socialLinks = [
        { name: "X", icon: "M13.6823 10.6218L20.2391 3H18.6854L12.9921 9.61788L8.44486 3H3.2002L10.0765 13.0074L3.2002 21H4.75404L10.7663 14.0113L15.5685 21H20.8131L13.6819 10.6218ZM11.5541 13.0956L10.8574 12.0991L5.31391 4.16971H7.70053L12.1742 10.5689L12.8709 11.5655L18.6861 19.8835H16.2995L11.5541 13.096V13.0956Z", href: contactInfo.social_twitter },
        { name: "LinkedIn", icon: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z", href: contactInfo.social_linkedin },
        { name: "Facebook", icon: "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z", href: contactInfo.social_facebook },
        { name: "Instagram", icon: "M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z", href: contactInfo.social_instagram },
        { name: "YouTube", icon: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z", href: contactInfo.social_youtube }
    ].filter(link => link.href && link.href !== '#' && link.href !== '');

    const handleNewsletterSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setNewsletterMessage(null);

        if (!newsletterEmail.trim()) {
            setNewsletterMessage({ type: 'error', text: 'Please enter your email address' });
            return;
        }

        setNewsletterLoading(true);

        try {
            const response = await fetch('/api/newsletter/subscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: newsletterEmail })
            });

            const data = await response.json();

            if (response.ok) {
                setNewsletterMessage({ type: 'success', text: data.message });
                setNewsletterEmail(''); // Clear input on success
            } else {
                setNewsletterMessage({ type: 'error', text: data.error || 'Failed to subscribe' });
            }
        } catch (error) {
            setNewsletterMessage({ type: 'error', text: 'An error occurred. Please try again.' });
        } finally {
            setNewsletterLoading(false);
        }
    };

    return (
        <footer className="bg-[#f2f2f2] text-[#616161] pt-10 sm:pt-12 pb-24 sm:pb-24 lg:pb-10 border-t border-gray-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Main Directory Grid */}
                <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8 sm:gap-10 pb-8 sm:pb-10 border-b border-gray-300">
                    {/* Brand Column */}
                    <div className="col-span-2 md:col-span-1">
                        <Link href="/" className="inline-block mb-4">
                            <Image
                                src="/newlogo.png"
                                alt={navbarContent.brand_title || "Viros Entrepreneurs IT Solutions Private Limited"}
                                width={280}
                                height={80}
                                className="h-10 w-auto object-contain"
                            />
                        </Link>
                        <p className="text-xs text-[#616161] mb-5 leading-relaxed">
                            {footerContent.description}
                        </p>
                        <div className="flex items-center space-x-2.5">
                            {socialLinks.map((social) => (
                                <a
                                    key={social.name}
                                    href={social.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-9 h-9 rounded-md bg-white border border-gray-200 flex items-center justify-center text-[#1a1a1a] hover:bg-[#0067B8] hover:text-white hover:border-[#0067B8] transition-colors"
                                    aria-label={social.name}
                                >
                                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                                        <path d={social.icon} />
                                    </svg>
                                </a>
                            ))}
                        </div>
                    </div>

                    {/* Quick Links */}
                    <div className="col-span-1">
                        <h4 className="text-sm font-semibold text-[#1a1a1a] mb-4">Company &amp; Links</h4>
                        <ul className="space-y-2.5 text-xs">
                            {[
                                { label: "Home", href: "/" },
                                { label: "About", href: "/about" },
                                { label: "Products", href: "/products" },
                                { label: "Services", href: "/services" },
                                { label: "Solution Partner", href: "/partner-solutions" },
                                { label: "Certificates", href: "/certificates" },
                                { label: "Warranty", href: "/warranty" },
                                { label: "Contact", href: "/contact" },
                            ].map((link) => (
                                <li key={link.label}>
                                    <Link
                                        href={link.href}
                                        className="text-[#616161] hover:text-[#1a1a1a] hover:underline transition-colors"
                                    >
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Solutions */}
                    <div className="col-span-1">
                        <h4 className="text-sm font-semibold text-[#1a1a1a] mb-4">Our Solutions</h4>
                        <ul className="space-y-2.5 text-xs">
                            {[
                                "Industrial Printers",
                                "Barcode Scanners",
                                "Mobile Computing",
                                "RFID Solutions",
                                "Software Integration",
                                "Consumables"
                            ].map((item) => (
                                <li key={item}>
                                    <Link
                                        href="/products"
                                        className="text-[#616161] hover:text-[#1a1a1a] hover:underline transition-colors"
                                        aria-label={item}
                                    >
                                        {item}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Contact Info & Newsletter */}
                    <div className="col-span-2 md:col-span-1 space-y-5">
                        <div>
                            <h4 className="text-sm font-semibold text-[#1a1a1a] mb-4">Contact Us</h4>
                            <ul className="space-y-3 text-xs">
                                {contactInfo.address && (
                                    <li className="flex items-start gap-2.5">
                                        <svg className="w-4 h-4 text-[#0067B8] mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                        </svg>
                                        <span className="text-[#616161] leading-relaxed whitespace-pre-line">
                                            {contactInfo.address}
                                        </span>
                                    </li>
                                )}
                                {contactInfo.general_phone && (
                                    <li className="flex items-center gap-2.5">
                                        <svg className="w-4 h-4 text-[#0067B8] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                        </svg>
                                        <a href={`tel:${(contactInfo.general_phone || '').replace(/[^+\d]/g, '')}`} className="text-[#616161] hover:text-[#1a1a1a] hover:underline font-medium">
                                            {(contactInfo.general_phone || '').replace(/\s+/g, '-')}
                                        </a>
                                    </li>
                                )}
                                {(contactInfo.general_email_support || contactInfo.general_email_info) && (
                                    <li className="flex items-start gap-2.5">
                                        <svg className="w-4 h-4 text-[#0067B8] mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                        </svg>
                                        <div className="flex flex-col space-y-1">
                                            {contactInfo.general_email_support && (
                                                <a href={`mailto:${contactInfo.general_email_support}`} className="text-[#616161] hover:text-[#1a1a1a] hover:underline break-words">
                                                    {contactInfo.general_email_support}
                                                </a>
                                            )}
                                            {contactInfo.general_email_info && (
                                                <a href={`mailto:${contactInfo.general_email_info}`} className="text-[#616161] hover:text-[#1a1a1a] hover:underline break-words">
                                                    {contactInfo.general_email_info}
                                                </a>
                                            )}
                                        </div>
                                    </li>
                                )}
                            </ul>
                        </div>

                        {/* Newsletter */}
                        <div>
                            <h5 className="text-xs font-semibold text-[#1a1a1a] mb-2">Newsletter</h5>
                            <form onSubmit={handleNewsletterSubmit} className="flex gap-1.5">
                                <input
                                    type="email"
                                    value={newsletterEmail}
                                    onChange={(e) => setNewsletterEmail(e.target.value)}
                                    disabled={newsletterLoading}
                                    placeholder="Your email address"
                                    className="flex-1 min-w-0 bg-white border border-gray-300 rounded-md py-1.5 px-3 text-xs text-[#1a1a1a] focus:outline-none focus:border-[#0067B8] disabled:opacity-50"
                                />
                                <button
                                    type="submit"
                                    disabled={newsletterLoading}
                                    className="px-3.5 py-1.5 bg-[#0067B8] hover:bg-[#005da6] text-white text-xs font-semibold rounded-md transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
                                >
                                    {newsletterLoading ? '...' : 'Subscribe'}
                                </button>
                            </form>
                            {newsletterMessage && (
                                <p className={`text-[11px] mt-1.5 ${newsletterMessage.type === 'success' ? 'text-[#107c10]' : 'text-red-600'}`}>
                                    {newsletterMessage.text}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Bottom Legal Bar */}
                <div className="pt-6 flex flex-col sm:flex-row justify-between items-center gap-4 text-[11px] text-[#616161]">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-5 gap-y-1">
                        <Link href="/privacy-policy" className="hover:text-[#1a1a1a] hover:underline">Privacy Policy</Link>
                        <Link href="/terms-of-service" className="hover:text-[#1a1a1a] hover:underline">Terms of Service</Link>
                        <Link href="/cookie-policy" className="hover:text-[#1a1a1a] hover:underline">Cookie Policy</Link>
                        <button
                            type="button"
                            onClick={openPreferencesModal}
                            className="hover:text-[#1a1a1a] hover:underline cursor-pointer"
                        >
                            Cookie Preferences
                        </button>
                    </div>

                    <div className="text-center sm:text-right">
                        <span>&copy; {currentYear} {footerContent.copyright_text}</span>
                        {footerContent.developer_text && (
                            <span className="ml-3 text-[#616161]">{footerContent.developer_text}</span>
                        )}
                    </div>
                </div>
            </div>
        </footer>
    );
}
