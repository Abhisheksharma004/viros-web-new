"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
    ChevronDown,
    ChevronRight,
    Cpu,
    Pill,
    ScanBarcode,
    Layers,
    HeartPulse,
    Sparkles
} from "lucide-react";

export default function Navbar() {
    const [isOpen, setIsOpen] = useState(false);
    const [isCompanyOpen, setIsCompanyOpen] = useState(false);
    const [isIndustryOpen, setIsIndustryOpen] = useState(false);
    const [selectedIndustry, setSelectedIndustry] = useState("automotive");
    const [isMobileCompanyOpen, setIsMobileCompanyOpen] = useState(false);
    const [isMobileIndustryOpen, setIsMobileIndustryOpen] = useState(false);
    const [activeMobileIndustry, setActiveMobileIndustry] = useState<string | null>("automotive");

    const pathname = usePathname();
    const menuRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const companyDropdownRef = useRef<HTMLDivElement>(null);
    const industryDropdownRef = useRef<HTMLDivElement>(null);
    const companyTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const [navbarContent, setNavbarContent] = useState({
        logo_url: '/newlogo.png',
        brand_title: '',
        brand_subtitle: ''
    });

    useEffect(() => {
        setIsOpen(false);
        setIsCompanyOpen(false);
        setIsIndustryOpen(false);
        setIsMobileCompanyOpen(false);
        setIsMobileIndustryOpen(false);
    }, [pathname]);

    useEffect(() => {
        const fetchNavbarContent = async () => {
            try {
                const response = await fetch('/api/navbar/content');
                if (response.ok) {
                    const data = await response.json();
                    if (data && !data.error) {
                        setNavbarContent(prev => ({ ...prev, ...data }));
                    }
                }
            } catch (error) {
                console.error('Error fetching navbar content:', error);
            }
        };

        fetchNavbarContent();
    }, []);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent | TouchEvent) {
            const target = event.target as Node;
            if (
                isOpen &&
                menuRef.current &&
                !menuRef.current.contains(target) &&
                buttonRef.current &&
                !buttonRef.current.contains(target)
            ) {
                setIsOpen(false);
            }
            if (
                companyDropdownRef.current &&
                !companyDropdownRef.current.contains(target)
            ) {
                setIsCompanyOpen(false);
            }
            if (
                industryDropdownRef.current &&
                !industryDropdownRef.current.contains(target)
            ) {
                setIsIndustryOpen(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("touchstart", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("touchstart", handleClickOutside);
        };
    }, [isOpen]);

    const handleMouseEnterCompany = () => {
        if (companyTimeoutRef.current) clearTimeout(companyTimeoutRef.current);
        setIsCompanyOpen(true);
    };

    const handleMouseLeaveCompany = () => {
        companyTimeoutRef.current = setTimeout(() => {
            setIsCompanyOpen(false);
        }, 150);
    };

    const activeLogoUrl = '/newlogo.png';
    const showSeparateText = false;

    const companySubItems = [
        { title: "About Us", href: "/about" },
        { title: "Certificates", href: "/certificates" },
        { title: "Careers", href: "/careers" },
        { title: "Contact Us", href: "/contact" }
    ];

    const industriesData = [
        {
            id: "automotive",
            name: "Automotive & EV",
            icon: Cpu,
            solutions: [
                { name: "Warehouse Intelligence", href: "/services" },
                { name: "Production Traceability", href: "/services" },
                { name: "Work-in-Progress Tracking", href: "/services" },
                { name: "Asset Tracking Intelligence", href: "/services" },
                { name: "Inventory Intelligence", href: "/services" },
                { name: "Product Inspection", href: "/services" },
                { name: "Energy & Line Monitoring", href: "/services" },
                { name: "Anti-Counterfeit Protection", href: "/services" },
                { name: "Check Weigh & Print Solution", href: "/services" }
            ]
        },
        {
            id: "pharma",
            name: "Pharmaceuticals & Biotech",
            icon: Pill,
            solutions: [
                { name: "Serialisation & Track and Trace", href: "/services" },
                { name: "Cold Chain Temperature Monitoring", href: "/services" },
                { name: "21 CFR Part 11 Compliance", href: "/services" },
                { name: "e-Batch Manufacturing Records", href: "/services" },
                { name: "High-Speed Vision Inspection", href: "/services" },
                { name: "Automated Warehouse Storage", href: "/services" }
            ]
        },
        {
            id: "healthcare",
            name: "Healthcare & Hospitals",
            icon: HeartPulse,
            solutions: [
                { name: "Patient ID & Wristband Tracking", href: "/services" },
                { name: "Surgical & Medical Device Traceability", href: "/services" },
                { name: "Lab Sample & Specimen Tracking", href: "/services" },
                { name: "Hospital Asset & Bed Management", href: "/services" },
                { name: "Pharmacy & Medication Verification", href: "/services" },
                { name: "Regulatory Compliance & Records", href: "/services" }
            ]
        },
        {
            id: "electronics",
            name: "Electronics & Tech",
            icon: Cpu,
            solutions: [
                { name: "PCB Inspection & Tracking", href: "/services" },
                { name: "Component-Level Traceability", href: "/services" },
                { name: "SMT Production Line Monitoring", href: "/services" },
                { name: "AI Defect Detection & Analytics", href: "/services" },
                { name: "Real-time WIP Tracking", href: "/services" },
                { name: "ESD & Quality Compliance", href: "/services" }
            ]
        },
        {
            id: "textile",
            name: "Textiles & Garments",
            icon: Layers,
            solutions: [
                { name: "Fabric Roll Inspection System", href: "/services" },
                { name: "Roll Tracking & Barcode Automation", href: "/services" },
                { name: "Yarn & Lot Inventory Management", href: "/services" },
                { name: "Loom Output & Efficiency Monitoring", href: "/services" },
                { name: "Quality Assurance Automation", href: "/services" },
                { name: "Automated Dispatch System", href: "/services" }
            ]
        },
        {
            id: "excise",
            name: "Government & Excise",
            icon: ScanBarcode,
            solutions: [
                { name: "Track & Trace Solution", href: "/services" },
                { name: "High-Speed Line Monitoring", href: "/services" },
                { name: "QR Code & Hologram Verification", href: "/services" },
                { name: "Dispatch & Supply Chain Control", href: "/services" }
            ]
        }
    ];

    const currentIndustryData = industriesData.find(ind => ind.id === selectedIndustry) || industriesData[0];
    const isCompanyActive = pathname === "/about" || pathname === "/certificates" || pathname === "/contact";

    return (
        <nav className="fixed w-full z-50 bg-white border-b border-gray-200/80">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <div className="shrink-0">
                        <Link href="/" className="flex items-center">
                            <Image
                                src={activeLogoUrl}
                                alt={navbarContent.brand_title || 'Viros Entrepreneurs IT Solutions Private Limited'}
                                width={280}
                                height={80}
                                className="h-10 sm:h-11 lg:h-12 w-auto object-contain"
                                priority
                            />
                            {showSeparateText && (
                                <div className="ml-3 flex flex-col">
                                    <span className="text-xl font-semibold text-[#1a1a1a]">
                                        {navbarContent.brand_title}
                                    </span>
                                    <span className="text-[#616161] text-xs font-normal tracking-wide">
                                        {navbarContent.brand_subtitle}
                                    </span>
                                </div>
                            )}
                        </Link>
                    </div>

                    {/* Desktop Menu (lg+ so 768px-1023px tablets get clean app drawer without wrapping) */}
                    <div className="hidden lg:block">
                        <div className="ml-4 xl:ml-8 flex items-center space-x-0.5 xl:space-x-2 whitespace-nowrap">
                            <NavLink href="/" active={pathname === "/"}>Home</NavLink>

                            {/* Simple & Clean Company Dropdown (Hoverable) */}
                            <div
                                ref={companyDropdownRef}
                                className="relative"
                                onMouseEnter={handleMouseEnterCompany}
                                onMouseLeave={handleMouseLeaveCompany}
                            >
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsCompanyOpen(prev => !prev);
                                        setIsIndustryOpen(false);
                                    }}
                                    aria-expanded={isCompanyOpen}
                                    className={`inline-flex items-center gap-1 px-3 py-2 text-[13px] font-normal transition-colors border-b-2 cursor-pointer ${isCompanyActive || isCompanyOpen
                                        ? "text-[#1a1a1a] border-[#1a1a1a] font-semibold"
                                        : "text-[#262626] border-transparent hover:border-[#262626]"
                                        }`}
                                >
                                    <span>Company</span>
                                    <ChevronDown
                                        className={`w-3.5 h-3.5 transition-transform duration-150 ${isCompanyOpen ? "rotate-180 text-[#1a1a1a]" : "text-[#616161]"
                                            }`}
                                    />
                                </button>

                                {/* Modern Fluent 2 Dropdown Menu */}
                                <div
                                    className={`absolute left-0 top-full pt-1.5 w-52 transition-all duration-150 z-50 ${isCompanyOpen
                                        ? "opacity-100 translate-y-0 pointer-events-auto visible"
                                        : "opacity-0 -translate-y-1 pointer-events-none invisible"
                                        }`}
                                >
                                    <div className="bg-white/95 backdrop-blur-xl border border-gray-200/80 rounded-xl shadow-xl p-1.5 space-y-0.5">
                                        {companySubItems.map((item) => {
                                            const isActive = pathname === item.href;
                                            return (
                                                <Link
                                                    key={item.href}
                                                    href={item.href}
                                                    onClick={() => setIsCompanyOpen(false)}
                                                    className={`block px-3.5 py-2 rounded-lg text-[13px] transition-colors ${isActive
                                                        ? "text-[#0067B8] bg-[#0067B8]/10 font-semibold"
                                                        : "text-[#262626] hover:bg-gray-100 hover:text-[#1a1a1a]"
                                                        }`}
                                                >
                                                    {item.title}
                                                </Link>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            {/* Industry Mega Menu (CLICK ONLY) */}
                            <div
                                ref={industryDropdownRef}
                                className="relative"
                            >
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsIndustryOpen(prev => !prev);
                                        setIsCompanyOpen(false);
                                    }}
                                    aria-expanded={isIndustryOpen}
                                    className={`inline-flex items-center gap-1 px-3 py-2 text-[13px] font-normal transition-colors border-b-2 cursor-pointer ${isIndustryOpen
                                        ? "text-[#1a1a1a] border-[#1a1a1a] font-semibold bg-[#f2f2f2]"
                                        : "text-[#262626] border-transparent hover:border-[#262626]"
                                        }`}
                                >
                                    <span>Industry</span>
                                    <ChevronDown
                                        className={`w-3.5 h-3.5 transition-transform duration-150 ${isIndustryOpen ? "rotate-180 text-[#1a1a1a]" : "text-[#616161]"
                                            }`}
                                    />
                                </button>

                                {/* Modern Fluent 2 Mega Menu Panel */}
                                <div
                                    className={`fixed left-1/2 -translate-x-1/2 top-[68px] w-[1000px] lg:w-[1060px] xl:w-[1120px] max-w-[95vw] transition-all duration-150 z-50 ${isIndustryOpen
                                        ? "opacity-100 translate-y-0 pointer-events-auto visible"
                                        : "opacity-0 -translate-y-1 pointer-events-none invisible"
                                        }`}
                                >
                                    <div className="bg-white/95 backdrop-blur-xl border border-gray-200/80 rounded-2xl shadow-2xl p-6 lg:p-8">
                                        <div className="flex gap-8">
                                            {/* Left Column: Industry Tabs (Click Only) */}
                                            <div className="w-68 pr-6 border-r border-gray-200 flex flex-col space-y-1 shrink-0">
                                                <div className="text-[11px] font-semibold tracking-wider text-[#616161] uppercase mb-2 px-3 flex items-center justify-between">
                                                    <span>Industries</span>
                                                    <Sparkles className="w-3.5 h-3.5 text-[#0067B8]" />
                                                </div>

                                                {industriesData.map((ind) => {
                                                    const Icon = ind.icon;
                                                    const isSelected = selectedIndustry === ind.id;
                                                    return (
                                                        <button
                                                            key={ind.id}
                                                            type="button"
                                                            onClick={() => setSelectedIndustry(ind.id)}
                                                            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${isSelected
                                                                ? "bg-[#0067B8]/10 text-[#0067B8] font-semibold"
                                                                : "text-[#262626] hover:bg-gray-100 font-normal"
                                                                }`}
                                                        >
                                                            <Icon className={`w-4 h-4 shrink-0 ${isSelected ? "text-[#0067B8]" : "text-[#616161]"}`} />
                                                            <span className="text-[13px] truncate">
                                                                {ind.name}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            {/* Right Area: Solutions & Sales Card */}
                                            <div className="flex-1 flex flex-col justify-between pl-2 min-w-0">
                                                <div>
                                                    <div className="text-xs font-semibold uppercase tracking-wider text-[#1a1a1a] mb-4 pb-2 border-b border-gray-200 flex items-center justify-between">
                                                        <span className="text-sm font-semibold text-[#1a1a1a]">{currentIndustryData.name}</span>
                                                    </div>

                                                    <div className="grid grid-cols-2 gap-y-2.5 gap-x-8">
                                                        {currentIndustryData.solutions.map((sol, idx) => (
                                                            <Link
                                                                key={idx}
                                                                href={sol.href}
                                                                onClick={() => setIsIndustryOpen(false)}
                                                                className="text-[13px] font-normal text-[#262626] hover:text-[#0067B8] hover:underline transition-colors flex items-center gap-2 py-1"
                                                            >
                                                                <span className="truncate">{sol.name}</span>
                                                            </Link>
                                                        ))}
                                                    </div>
                                                </div>

                                                {/* Bottom Sales Card */}
                                                <div className="mt-6 bg-[#f5f8fc] border border-[#0067B8]/15 rounded-xl p-4 flex items-center justify-between gap-4">
                                                    <div>
                                                        <h5 className="text-sm font-semibold text-[#1a1a1a]">
                                                            Need different solutions?
                                                        </h5>
                                                        <p className="text-xs text-[#616161] mt-0.5">
                                                            Get in touch with our experts to find the right solutions tailored to your business needs.
                                                        </p>
                                                    </div>
                                                    <Link
                                                        href="/contact"
                                                        onClick={() => setIsIndustryOpen(false)}
                                                        className="px-4 py-2 text-xs font-semibold text-white bg-[#0067B8] hover:bg-[#005da6] rounded-md transition-colors shrink-0 whitespace-nowrap"
                                                    >
                                                        Talk to sales
                                                    </Link>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <NavLink href="/products" active={pathname === "/products"}>Products</NavLink>
                            <NavLink href="/services" active={pathname === "/services"}>Services</NavLink>
                            <NavLink href="/partner-solutions" active={pathname === "/partner-solutions"}>Solution Partner</NavLink>
                            <NavLink href="/warranty" active={pathname === "/warranty"}>Warranty</NavLink>

                            <Link
                                href="/admin-login"
                                className="ml-2 xl:ml-3 px-4 py-1.5 rounded-full text-[12px] font-medium text-white bg-[#0078D4] hover:bg-[#106ebe] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                            >
                                Sign in
                            </Link>
                        </div>
                    </div>

                    {/* Mobile & Tablet Menu Button */}
                    <div className="-mr-1.5 flex lg:hidden">
                        <button
                            ref={buttonRef}
                            onClick={() => setIsOpen(!isOpen)}
                            type="button"
                            className="inline-flex items-center justify-center p-2.5 min-w-[44px] min-h-[44px] rounded-xl text-[#262626] hover:bg-gray-100 active:scale-95 focus:outline-none transition-all cursor-pointer"
                            aria-controls="mobile-menu"
                            aria-expanded={isOpen}
                        >
                            <span className="sr-only">Open main menu</span>
                            {!isOpen ? (
                                <svg
                                    className="block h-6 w-6"
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    aria-hidden="true"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="2"
                                        d="M4 6h16M4 12h16M4 18h16"
                                    />
                                </svg>
                            ) : (
                                <svg
                                    className="block h-6 w-6"
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    aria-hidden="true"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="2"
                                        d="M6 18L18 6M6 6l12 12"
                                    />
                                </svg>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile & Tablet App Menu Drawer */}
            {isOpen && (
                <div ref={menuRef} className="lg:hidden bg-white/98 backdrop-blur-xl border-b border-gray-200 shadow-xl max-h-[calc(100dvh-64px)] overflow-y-auto overscroll-contain" id="mobile-menu">
                    <div className="px-4 pt-3 pb-6 space-y-1.5 sm:px-6 max-w-2xl mx-auto">
                        <MobileNavLink href="/" active={pathname === "/"} onClick={() => setIsOpen(false)}>
                            Home
                        </MobileNavLink>

                        {/* Mobile Company Accordion */}
                        <div className="border border-gray-200 divide-y divide-gray-100 bg-white rounded-xl overflow-hidden">
                            <button
                                type="button"
                                onClick={() => setIsMobileCompanyOpen(prev => !prev)}
                                className={`w-full flex items-center justify-between px-4 py-3 text-sm font-medium transition-colors ${isCompanyActive ? "text-[#0078D4] bg-[#0078D4]/8 font-semibold" : "text-[#1a1a1a]"
                                    }`}
                            >
                                <span>Company</span>
                                <ChevronDown
                                    className={`w-4 h-4 transition-transform duration-200 text-[#616161] ${isMobileCompanyOpen ? "rotate-180 text-[#0078D4]" : ""
                                        }`}
                                />
                            </button>

                            {isMobileCompanyOpen && (
                                <div className="divide-y divide-gray-100 bg-[#F5F5F7]">
                                    {companySubItems.map((item) => {
                                        const isActive = pathname === item.href;
                                        return (
                                            <Link
                                                key={item.href}
                                                href={item.href}
                                                onClick={() => {
                                                    setIsOpen(false);
                                                    setIsMobileCompanyOpen(false);
                                                }}
                                                className={`block pl-7 pr-4 py-2.5 text-sm font-medium transition-colors ${isActive
                                                    ? "text-[#0078D4] bg-white font-semibold"
                                                    : "text-[#262626] hover:text-[#0078D4]"
                                                    }`}
                                            >
                                                {item.title}
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Mobile Industry Accordion */}
                        <div className="border border-gray-200 divide-y divide-gray-100 bg-white rounded-xl overflow-hidden">
                            <button
                                type="button"
                                onClick={() => setIsMobileIndustryOpen(prev => !prev)}
                                className={`w-full flex items-center justify-between px-4 py-3 text-sm font-medium transition-colors ${isMobileIndustryOpen ? "text-[#0078D4] bg-[#0078D4]/8 font-semibold" : "text-[#1a1a1a]"
                                    }`}
                            >
                                <span>Industry</span>
                                <ChevronDown
                                    className={`w-4 h-4 transition-transform duration-200 text-[#616161] ${isMobileIndustryOpen ? "rotate-180 text-[#0078D4]" : ""
                                        }`}
                                />
                            </button>

                            {isMobileIndustryOpen && (
                                <div className="divide-y divide-gray-100 bg-[#F5F5F7] p-2 space-y-2">
                                    {industriesData.map((ind) => {
                                        const Icon = ind.icon;
                                        const isExpanded = activeMobileIndustry === ind.id;
                                        return (
                                            <div key={ind.id} className="rounded-lg border border-gray-200 bg-white overflow-hidden">
                                                <button
                                                    type="button"
                                                    onClick={() => setActiveMobileIndustry(isExpanded ? null : ind.id)}
                                                    className="w-full flex items-center justify-between px-3 py-2.5 text-left text-xs font-semibold text-[#1a1a1a]"
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-6 h-6 rounded-full bg-[#0078D4]/10 text-[#0078D4] flex items-center justify-center">
                                                            <Icon className="w-3.5 h-3.5" />
                                                        </div>
                                                        <span>{ind.name}</span>
                                                    </div>
                                                    <ChevronRight className={`w-3.5 h-3.5 text-gray-400 transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                                                </button>

                                                {isExpanded && (
                                                    <div className="px-3 pb-3 pt-1 space-y-1.5 border-t border-gray-100 bg-gray-50/70">
                                                        {ind.solutions.map((sol, sIdx) => (
                                                            <Link
                                                                key={sIdx}
                                                                href={sol.href}
                                                                onClick={() => {
                                                                    setIsOpen(false);
                                                                    setIsMobileIndustryOpen(false);
                                                                }}
                                                                className="block py-1.5 text-xs text-[#262626] hover:text-[#0078D4] transition-colors"
                                                            >
                                                                &bull; {sol.name}
                                                            </Link>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}

                                    {/* Mobile Sales Button */}
                                    <div className="p-2">
                                        <Link
                                            href="/contact"
                                            onClick={() => {
                                                setIsOpen(false);
                                                setIsMobileIndustryOpen(false);
                                            }}
                                            className="block text-center w-full py-2.5 text-xs font-medium text-white bg-[#0078D4] hover:bg-[#106ebe] rounded-full transition-colors"
                                        >
                                            Talk to sales
                                        </Link>
                                    </div>
                                </div>
                            )}
                        </div>

                        <MobileNavLink href="/products" active={pathname === "/products"} onClick={() => setIsOpen(false)}>
                            Products
                        </MobileNavLink>
                        <MobileNavLink href="/services" active={pathname === "/services"} onClick={() => setIsOpen(false)}>
                            Services
                        </MobileNavLink>
                        <MobileNavLink href="/partner-solutions" active={pathname === "/partner-solutions"} onClick={() => setIsOpen(false)}>
                            Solution Partner
                        </MobileNavLink>
                        <MobileNavLink href="/warranty" active={pathname === "/warranty"} onClick={() => setIsOpen(false)}>
                            Warranty
                        </MobileNavLink>

                        <div className="pt-2">
                            <Link
                                href="/admin-login"
                                onClick={() => setIsOpen(false)}
                                className="flex items-center justify-center w-full px-4 py-2.5 rounded-full text-sm font-medium text-white bg-[#0078D4] hover:bg-[#106ebe] transition-colors"
                            >
                                Sign in
                            </Link>
                        </div>
                    </div>
                </div>
            )}
        </nav>
    );
}

const NavLink = ({ href, active, children }: { href: string; active?: boolean; children: React.ReactNode }) => (
    <Link
        href={href}
        className={`px-2.5 xl:px-3 py-2 text-[13px] whitespace-nowrap transition-colors border-b-2 ${active
            ? "text-[#1a1a1a] border-[#1a1a1a] font-semibold"
            : "text-[#262626] border-transparent hover:border-[#262626]"
            }`}
    >
        {children}
    </Link>
);

const MobileNavLink = ({
    href,
    active,
    children,
    onClick
}: {
    href: string;
    active?: boolean;
    children: React.ReactNode;
    onClick?: () => void
}) => (
    <Link
        href={href}
        onClick={onClick}
        className={`flex items-center min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${active
            ? "text-[#0078D4] bg-[#0078D4]/10 font-semibold"
            : "text-[#262626] hover:bg-[#F5F5F7] active:bg-gray-200/70"
            }`}
    >
        {children}
    </Link>
);