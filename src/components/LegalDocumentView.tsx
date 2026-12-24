"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ShieldCheck, FileText, Cookie, ArrowRight, Building2 } from "lucide-react";

interface LegalDocumentViewProps {
  fieldKey: "terms_of_service" | "privacy_policy";
  eyebrow: string;
  title: string;
  subtitle: string;
}

const LEGAL_LINKS = [
  { href: "/terms-of-service", label: "Terms of Service", key: "terms_of_service" as const, icon: FileText },
  { href: "/privacy-policy", label: "Privacy Policy", key: "privacy_policy" as const, icon: ShieldCheck },
  { href: "/cookie-policy", label: "Cookie Policy", key: "cookie_policy" as const, icon: Cookie },
];

export default function LegalDocumentView({
  fieldKey,
  eyebrow,
  title,
  subtitle,
}: LegalDocumentViewProps) {
  const [content, setContent] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);

    const fetchContent = async () => {
      try {
        const response = await fetch("/api/legal/content");
        if (response.ok) {
          const data = await response.json();
          if (data && data[fieldKey]) {
            setContent(data[fieldKey]);
          }
        }
      } catch (error) {
        console.error(`Error fetching ${fieldKey}:`, error);
      } finally {
        setLoading(false);
      }
    };

    fetchContent();
  }, [fieldKey]);

  const HeaderIcon = fieldKey === "privacy_policy" ? ShieldCheck : FileText;

  return (
    <div className="min-h-screen bg-[#F9F7F1] text-black antialiased overflow-x-clip">
      {/* Deep Blue Surface Hero Section */}
      <section className="relative bg-[#04163b] text-white py-12 sm:py-16 lg:py-20 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_30%,rgba(0,120,212,0.28),transparent_60%)] pointer-events-none" />
        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
          <div
            className={`max-w-3xl transition-all duration-700 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            }`}
          >
            <span className="inline-block text-xs font-medium uppercase tracking-widest text-[#38bdf8] mb-3">
              {eyebrow}
            </span>
            <h1 className="text-3xl sm:text-5xl lg:text-[56px] font-light text-white leading-[1.08] tracking-tight mb-4">
              {title}
            </h1>
            <p className="text-sm sm:text-lg font-light text-white/80 leading-relaxed max-w-2xl">
              {subtitle}
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="py-10 sm:py-16 lg:py-20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
          {loading ? (
            <div className="bg-white rounded-[18px] sm:rounded-[20px] border border-gray-200/80 p-8 sm:p-12 flex flex-col items-center justify-center gap-3 min-h-[280px]">
              <div className="w-8 h-8 border-2 border-[#0078D4] border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-medium text-[#424242]">Loading document...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
              {/* Left Navigation & Governance Sidebar */}
              <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
                <div className="bg-white rounded-[16px] sm:rounded-[20px] border border-gray-200/80 p-5 sm:p-6 space-y-5">
                  <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
                    <div className="w-10 h-10 rounded-[12px] bg-[#0078D4]/10 text-[#0078D4] flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium uppercase tracking-wider text-[#0078D4]">
                        Enterprise Governance
                      </div>
                      <div className="text-sm font-medium text-black leading-snug">
                        VIROS Entrepreneurs IT Solutions Pvt. Ltd.
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#616161] px-2 pb-1">
                      Legal Documents
                    </div>
                    {LEGAL_LINKS.map((item) => {
                      const Icon = item.icon;
                      const isActive = item.key === fieldKey;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={`flex items-center justify-between px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                            isActive
                              ? "bg-[#0078D4] text-white"
                              : "text-[#262626] hover:bg-[#F5F5F7]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className="w-4 h-4 shrink-0" />
                            <span>{item.label}</span>
                          </span>
                          <ArrowRight className={`w-3.5 h-3.5 ${isActive ? "text-white" : "text-[#616161]"}`} />
                        </Link>
                      );
                    })}
                  </div>
                </div>

                {/* Help Box */}
                <div className="bg-[#04163b] text-white rounded-[16px] sm:rounded-[20px] p-5 sm:p-6 space-y-3 relative overflow-hidden">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.28),transparent_55%)] pointer-events-none" />
                  <div className="relative z-10 space-y-2.5">
                    <h3 className="text-base sm:text-lg font-light text-white">
                      Questions about this policy?
                    </h3>
                    <p className="text-xs text-white/75 font-light leading-relaxed">
                      Reach out to our legal and enterprise compliance team for clarification or formal documentation requests.
                    </p>
                    <Link
                      href="/contact"
                      className="inline-flex items-center justify-center min-h-[40px] w-full px-4 py-2 rounded-full bg-[#0078D4] hover:bg-[#106ebe] text-white text-xs font-medium transition-colors mt-1"
                    >
                      Contact Compliance Desk
                    </Link>
                  </div>
                </div>
              </aside>

              {/* Right Full Document Body */}
              <article className="lg:col-span-8 bg-white rounded-[16px] sm:rounded-[20px] border border-gray-200/80 shadow-xs overflow-hidden">
                <div className="h-[3px] w-full bg-[#0078D4]" />

                <div className="px-5 sm:px-8 lg:px-10 py-5 sm:py-6 bg-[#F5F5F7]/70 border-b border-gray-200/80 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-[10px] bg-[#0078D4]/10 text-[#0078D4] flex items-center justify-center shrink-0">
                    <HeaderIcon className="w-4 h-4" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-medium text-black">{title}</h2>
                </div>

                <div className="p-5 sm:p-8 lg:p-10">
                  <div
                    className="prose prose-sm sm:prose-base max-w-none text-[#424242] prose-headings:font-medium prose-headings:text-black prose-h2:text-xl prose-h2:mt-7 prose-h2:mb-3 prose-h3:text-base prose-h3:mt-5 prose-p:font-light prose-p:leading-relaxed prose-li:font-light prose-li:leading-relaxed prose-a:text-[#0078D4] prose-strong:text-black break-words overflow-hidden"
                    dangerouslySetInnerHTML={{
                      __html: content || "<p>No content available.</p>",
                    }}
                  />
                </div>
              </article>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
