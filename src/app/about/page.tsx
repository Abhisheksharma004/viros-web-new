"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";

export default function AboutPage() {
  const [isVisible, setIsVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // State for all dynamic content
  const [content, setContent] = useState<any>(null);
  const [stats, setStats] = useState<any[]>([]);
  const [features, setFeatures] = useState<any[]>([]);
  const [values, setValues] = useState<any[]>([]);
  const [milestones, setMilestones] = useState<any[]>([]);
  const [team, setTeam] = useState<any[]>([]);
  const [teamSearch, setTeamSearch] = useState('');
  const [activeMemberIdx, setActiveMemberIdx] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [contentRes, statsRes, featuresRes, valuesRes, milestonesRes, teamRes] = await Promise.all([
          fetch('/api/about/content'),
          fetch('/api/about/stats'),
          fetch('/api/about/features'),
          fetch('/api/about/values'),
          fetch('/api/about/milestones'),
          fetch('/api/team-members')
        ]);

        const contentData = await contentRes.json();
        const statsData = await statsRes.json();
        const featuresData = await featuresRes.json();
        const valuesData = await valuesRes.json();
        const milestonesData = await milestonesRes.json();
        const teamData = await teamRes.json();

        setContent(contentData);
        setStats(Array.isArray(statsData) ? statsData : []);
        setFeatures(Array.isArray(featuresData) ? featuresData : []);
        setValues(Array.isArray(valuesData) ? valuesData : []);
        setMilestones(Array.isArray(milestonesData) ? milestonesData : []);
        setTeam(Array.isArray(teamData) ? teamData : []);
      } catch (error) {
        console.error('Error fetching about page data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
    setIsVisible(true);
  }, []);

  // Fallback data for stats if database is empty
  const displayStats = stats.length > 0 ? stats : [
    { label: "Happy Clients", value: "500+", icon: null },
    { label: "Projects Delivered", value: "1000+", icon: null },
    { label: "Cities Served", value: "50+", icon: null },
    { label: "Uptime Guarantee", value: "99.9%", icon: null }
  ];

  // Fallback data for features if database is empty
  const displayFeatures = features.length > 0 ? features : [
    { title: "Label Printers", description: "Professional-grade thermal and direct thermal barcode label printers.", icon: null },
    { title: "Handheld Scanners", description: "High-performance handheld barcode scanners with advanced reading capabilities.", icon: null },
    { title: "Mobile TABs & Devices", description: "Rugged Android mobile computers and tablets with integrated barcode scanning.", icon: null },
    { title: "Labels & Ribbons", description: "Complete range of high-quality barcode labels and thermal transfer ribbons.", icon: null },
    { title: "IT Solutions", description: "Comprehensive IT infrastructure solutions including networking and servers.", icon: null },
    { title: "Software Solutions", description: "Custom barcode generation and inventory management software.", icon: null }
  ];

  // Fallback data for values if database is empty
  const displayValues = values.length > 0 ? values : [
    { title: "Quality Excellence", description: "We provide professional-grade barcode equipment and solutions.", icon: null },
    { title: "Technical Expertise", description: "Our team brings deep technical knowledge in barcode technology.", icon: null },
    { title: "Customer Success", description: "We build lasting partnerships with our clients.", icon: null },
    { title: "Innovation Focus", description: "We stay at the forefront of barcode technology.", icon: null }
  ];

  // Fallback data for milestones if database is empty
  const displayMilestones = milestones.length > 0 ? milestones : [
    { year: "2018", title: "Inception", description: "VIROS Entrepreneurs was founded with a vision to simplify barcode solutions." },
    { year: "2019", title: "Strategic Partnerships", description: "Secured key partnerships with major printer manufacturers." },
    { year: "2021", title: "National Expansion", description: "Expanded operations to serve clients across 20+ states in India." },
    { year: "2023", title: "Innovation & Software", description: "Launched our custom software development wing." },
    { year: "2024", title: "Market Leadership", description: "Recognized as a top barcode solutions provider with over 500+ satisfied clients." }
  ];

  // Fallback data for team if database is empty
  const fallbackTeam = [
    {
      id: 1,
      name: "Mr. Bibhransh Yadav",
      role: "Managing Director (MD)",
      image: "/team/bibhransh.jpg",
      bio: "Passionate entrepreneur and technology enthusiast with strong expertise in AIDC (Automatic Identification and Data Capture), barcode technology, and enterprise tech solutions.",
      linkedin: "#",
      instagram: "#"
    },
    {
      id: 2,
      name: "Rachna Rajput",
      role: "Account Manager",
      image: "/team/rachna.jpg",
      bio: "Account Manager with extensive experience in inventory management, stock control, purchase coordination, and day-to-day accounting operations.",
      linkedin: "#",
      instagram: "#"
    },
    {
      id: 3,
      name: "Shekhar",
      role: "System Administrator",
      image: "/team/shekhar.jpg",
      bio: "System administrator specializing in securing, maintaining, and scaling core IT infrastructure and network operations at Viros.",
      linkedin: "#",
      instagram: "#"
    }
  ];

  const displayTeam = [...(team.length > 0 ? team : fallbackTeam)].sort(
    (a, b) => (Number(a.display_order) || 0) - (Number(b.display_order) || 0)
  );

  const filteredTeam = displayTeam.filter((member) => {
    const q = teamSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      String(member.name || "").toLowerCase().includes(q) ||
      String(member.role || "").toLowerCase().includes(q) ||
      String(member.bio || "").toLowerCase().includes(q)
    );
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#04163b] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-[#0078D4] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white/70 text-sm font-light">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-black">
      {/* Deep Blue Surface Hero Section */}
      <section className="relative bg-[#04163b] text-white py-12 sm:py-16 lg:py-24 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_30%,rgba(0,120,212,0.28),transparent_60%)] pointer-events-none" />
        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
          <div
            className={`grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-12 transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
              }`}
          >
            {/* Left Editorial Content */}
            <div className="lg:col-span-6">
              <span className="inline-block text-xs font-medium uppercase tracking-widest text-[#38bdf8] mb-3">
                {content?.subtitle || "About VIROS Entrepreneurs"}
              </span>

              <h1 className="text-3xl sm:text-5xl lg:text-[54px] xl:text-[62px] font-light text-white leading-[1.06] tracking-tight mb-4 sm:mb-5">
                {content?.title || "Complete Barcode Solutions Provider"}
              </h1>

              <p className="text-sm sm:text-lg lg:text-xl font-light text-white/80 leading-relaxed max-w-2xl mb-7 sm:mb-8">
                {content?.description || "VIROS Entrepreneurs specializes in providing comprehensive barcode solutions including label printers, handheld scanners, mobile devices, and custom software solutions for modern business operations."}
              </p>

              <div className="flex flex-col xs:flex-row flex-wrap items-stretch xs:items-center gap-3 sm:gap-5">
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-sm font-medium rounded-full transition-all"
                >
                  Start Your Journey
                </Link>
                <a
                  href="#viros-journey"
                  className="inline-flex items-center justify-center min-h-[44px] gap-1 py-2 text-sm sm:text-base font-normal text-white hover:underline"
                >
                  <span>Explore our story</span>
                  <span aria-hidden="true" className="text-lg leading-none">&rsaquo;</span>
                </a>
              </div>
            </div>

            {/* Right Frosted Leadership & Team Showcase Image */}
            <div className="lg:col-span-6">
              <div className="rounded-[18px] sm:rounded-[22px] bg-white/[0.06] backdrop-blur-md border border-white/15 p-2.5 sm:p-3.5 shadow-2xl">
                <div className="relative aspect-[16/10] w-full rounded-[12px] sm:rounded-[16px] overflow-hidden bg-[#041b44]">
                  <Image
                    src="/event/3.jpeg"
                    alt="VIROS Entrepreneurs Leadership and Team"
                    fill
                    priority
                    unoptimized
                    sizes="(max-width: 1023px) 100vw, 50vw"
                    className="object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#04163b]/65 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#04163b]/85 backdrop-blur-md border border-white/15 text-white text-xs font-medium">
                    <span className="w-2 h-2 rounded-full bg-[#38bdf8]" />
                    <span>Enterprise AIDC &amp; IT Partner Since 2023</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Warm Cream Stats Section */}
      <section className="py-12 sm:py-16 bg-[#F9F7F1] border-b border-gray-200/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-14">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {displayStats.map((stat, index) => (
              <div
                key={index}
                className="bg-white rounded-[16px] sm:rounded-[20px] p-5 sm:p-7 border border-gray-200/70 flex flex-col justify-between"
              >
                <div className="text-3xl sm:text-4xl lg:text-5xl font-light text-[#0078D4] mb-2">
                  {stat.value}
                </div>
                <div className="text-xs sm:text-sm font-medium text-[#262626]">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Product Categories / What We Offer */}
      <section className="py-14 sm:py-20 lg:py-24 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-14">
          <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-2.5">
            <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block">
              What We Offer
            </span>
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-black tracking-tight">
              Our Product Categories
            </h2>
            <p className="text-sm sm:text-lg font-light text-[#424242] leading-relaxed">
              Everything you need for efficient barcode operations and business automation across multiple industries.
            </p>
          </div>

          <div
            className={`flex sm:grid sm:grid-cols-2 ${displayFeatures.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
              } gap-4 sm:gap-5 overflow-x-auto sm:overflow-visible snap-x snap-mandatory no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-2 sm:pb-0`}
          >
            {displayFeatures.map((feature, index) => (
              <div
                key={index}
                className="bg-[#F5F5F7] rounded-[16px] sm:rounded-[20px] p-6 sm:p-7 flex flex-col justify-between min-w-[78vw] sm:min-w-0 snap-center shrink-0 sm:shrink border border-gray-200/50 hover:border-[#0078D4]/25 transition-colors"
              >
                <div>
                  <div className="w-11 h-11 rounded-[12px] bg-[#0078D4]/10 text-[#0078D4] flex items-center justify-center mb-5">
                    {getSectionIcon(feature.title)}
                  </div>
                  <h3 className="text-lg sm:text-xl font-medium text-black mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-xs sm:text-sm font-light text-[#424242] leading-relaxed">
                    {feature.description}
                  </p>
                </div>
                <div className="pt-4">
                  <Link
                    href="/products"
                    className="text-xs sm:text-sm text-[#0078D4] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Explore category</span>
                    <span aria-hidden="true">&rsaquo;</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Deep Blue Mission & Vision Split Section */}
      <section className="py-14 sm:py-20 lg:py-24 bg-[#04163b] text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_75%,rgba(0,120,212,0.22),transparent_55%)] pointer-events-none" />
        <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-14 relative z-10">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            {/* Mission */}
            <div className="space-y-5">
              <span className="inline-block text-xs font-medium uppercase tracking-widest text-[#38bdf8]">
                Our Mission
              </span>
              <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-white leading-tight">
                Leading Barcode Technology Provider
              </h2>
              <p className="text-sm sm:text-lg font-light text-white/80 leading-relaxed">
                {content?.mission || "We specialize in providing comprehensive barcode solutions that streamline business operations across industries. From thermal label printers to mobile scanning devices, we deliver professional-grade equipment and software solutions."}
              </p>
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-[#38bdf8] shrink-0" />
                  <span className="text-sm sm:text-base font-light text-white/90">Professional-Grade Barcode Equipment</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-[#38bdf8] shrink-0" />
                  <span className="text-sm sm:text-base font-light text-white/90">Custom Software &amp; IT Solutions</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-[#38bdf8] shrink-0" />
                  <span className="text-sm sm:text-base font-light text-white/90">Multi-Industry Application Support</span>
                </div>
              </div>
            </div>

            {/* Vision */}
            <div className="bg-[#0b2a66]/75 backdrop-blur-md border border-white/15 rounded-[20px] p-7 sm:p-10 lg:p-12 space-y-5">
              <div className="h-[3px] w-20 bg-[#0078D4] rounded-full" />
              <span className="inline-block text-xs font-medium uppercase tracking-widest text-[#38bdf8]">
                Our Vision
              </span>
              <h2 className="text-2xl sm:text-4xl font-light text-white leading-tight">
                Serving Businesses Nationwide
              </h2>
              <p className="text-sm sm:text-lg font-light text-white/80 leading-relaxed">
                {content?.vision || "To be India's most trusted barcode solutions provider, delivering innovative technology and exceptional service that enables businesses to achieve operational excellence and competitive advantage."}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* The VIROS Journey / Milestones */}
      <section id="viros-journey" className="py-14 sm:py-20 lg:py-24 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-14">
          <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-2.5">
            <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block">
              Our History
            </span>
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-black tracking-tight">
              The VIROS Journey
            </h2>
            <p className="text-sm sm:text-lg font-light text-[#424242]">
              From humble beginnings to becoming a leader in barcode technology, explore the milestones that defined our path.
            </p>
          </div>

          <div className="relative max-w-5xl mx-auto">
            {/* Vertical Line */}
            <div className="absolute left-1/2 transform -translate-x-1/2 top-0 bottom-0 w-px bg-gray-200 hidden md:block" />

            <div className="space-y-6 sm:space-y-10">
              {displayMilestones.map((milestone, index) => (
                <div key={index} className={`relative flex items-center ${index % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'} flex-col`}>
                  <div className="absolute left-1/2 transform -translate-x-1/2 w-3.5 h-3.5 bg-[#0078D4] rounded-full ring-4 ring-white hidden md:block" />

                  <div className={`w-full md:w-1/2 ${index % 2 === 0 ? 'md:pr-10' : 'md:pl-10'}`}>
                    <div className="p-6 sm:p-7 rounded-[18px] bg-[#F5F5F7] border border-gray-200/70">
                      <span className="inline-block px-3 py-1 rounded-full bg-[#0078D4]/10 text-[#0078D4] text-sm font-semibold mb-3">
                        {milestone.year}
                      </span>
                      <h3 className="text-lg sm:text-xl font-medium text-black mb-1.5">{milestone.title}</h3>
                      <p className="text-xs sm:text-sm font-light text-[#424242] leading-relaxed">
                        {milestone.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Core Values Section (Warm Cream) */}
      <section className="py-14 sm:py-20 lg:py-24 bg-[#F9F7F1] border-y border-gray-200/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-14">
          <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-2.5">
            <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block">
              Our Core Values
            </span>
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-black tracking-tight">
              What Drives Us Forward
            </h2>
            <p className="text-sm sm:text-lg font-light text-[#424242]">
              Our core values are the foundation of everything we do, guiding every decision and solution we deliver.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {displayValues.map((value, index) => (
              <div
                key={index}
                className="bg-white rounded-[18px] p-6 sm:p-7 border border-gray-200/80 flex flex-col justify-between"
              >
                <div>
                  <div className="w-11 h-11 rounded-[12px] bg-[#0078D4]/10 text-[#0078D4] flex items-center justify-center mb-4">
                    {getSectionIcon(value.title)}
                  </div>
                  <div className="h-[3px] w-10 bg-[#0078D4] rounded-full mb-4" />
                  <h3 className="text-lg sm:text-xl font-medium text-black mb-2">
                    {value.title}
                  </h3>
                  <p className="text-xs sm:text-sm font-light text-[#424242] leading-relaxed">
                    {value.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Leadership Team Section — Smart Search Horizontal Card Showcase */}
      <section className="py-16 sm:py-24 bg-[#F9F7F1] overflow-hidden relative border-t border-gray-200/70">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-12 lg:gap-10">
            {/* Left Editorial Intro */}
            <div className="lg:col-span-5 space-y-4">
              <span className="text-xs font-medium uppercase tracking-widest text-[#0078D4] block">
                Leadership Team
              </span>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-light text-black tracking-tight">
                Meet the Visionaries
              </h2>
              <p className="text-sm sm:text-lg font-light text-[#424242] leading-relaxed max-w-md">
                Search by name, role, or expertise to quickly explore our leadership and technical team at VIROS.
              </p>

              {/* Selected Member Bio Preview */}
              {filteredTeam[activeMemberIdx] && (
                <div className="mt-6 bg-white/90 border border-gray-200/80 rounded-[16px] p-5 max-w-md shadow-xs">
                  <div className="text-xs font-semibold text-[#0078D4] uppercase tracking-wider mb-1">
                    {filteredTeam[activeMemberIdx].role}
                  </div>
                  <div className="text-base font-medium text-black mb-1.5">
                    {filteredTeam[activeMemberIdx].name}
                  </div>
                  <p className="text-xs sm:text-sm font-light text-[#424242] leading-relaxed">
                    {filteredTeam[activeMemberIdx].bio}
                  </p>
                </div>
              )}
            </div>

            {/* Right: Concentric Halo + Pill Search Bar + Staggered Horizontal Team Cards */}
            <div className="lg:col-span-7 relative flex flex-col items-center">
              {/* Soft Concentric Atmospheric Rings */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] rounded-full bg-[#0078D4]/[0.06] pointer-events-none flex items-center justify-center">
                <div className="w-[230px] h-[230px] sm:w-[320px] sm:h-[320px] rounded-full bg-[#0078D4]/[0.08]" />
              </div>

              <div className="relative z-10 w-full max-w-2xl space-y-6">
                {/* Pill Search Input */}
                <div className="max-w-md mx-auto">
                  <div className="relative bg-white rounded-full shadow-sm border border-gray-200/90 flex items-center px-5 py-3 focus-within:border-[#0078D4] focus-within:ring-2 focus-within:ring-[#0078D4]/15 transition-all">
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 text-[#616161] mr-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <input
                      type="text"
                      value={teamSearch}
                      onChange={(e) => {
                        setTeamSearch(e.target.value);
                        setActiveMemberIdx(0);
                      }}
                      placeholder="Search for a team member..."
                      className="w-full bg-transparent text-sm text-[#1a1a1a] outline-none"
                    />
                    {teamSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setTeamSearch('');
                          setActiveMemberIdx(0);
                        }}
                        className="text-xs text-[#616161] hover:text-black ml-2 cursor-pointer"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                {/* 2-Column Staggered Vertical Scrolling Collaborator Cards (Faded Bottom Window) */}
                {filteredTeam.length === 0 ? (
                  <div className="bg-white/90 rounded-[16px] p-8 text-center border border-gray-200/70">
                    <p className="text-sm text-[#616161]">No team member found for &ldquo;{teamSearch}&rdquo;.</p>
                  </div>
                ) : teamSearch.trim() ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    {filteredTeam.map((member, index) => {
                      const isHighlighted = index === activeMemberIdx;
                      return (
                        <div
                          key={member.id || index}
                          onMouseEnter={() => setActiveMemberIdx(index)}
                          onClick={() => setActiveMemberIdx(index)}
                          className="cursor-pointer"
                        >
                          <TeamCard member={member} isHighlighted={isHighlighted} />
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="relative h-[300px] sm:h-[360px] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent_0%,black_14%,black_72%,transparent_100%)]">
                    {/* Mobile: Single-column vertical scroll (wrapper avoids display:flex overriding sm:hidden) */}
                    <div className="sm:hidden">
                      <div className="animate-marquee-vertical px-3">
                        {[0, 1].map((dup) => (
                          <div key={`mob-dup-${dup}`} className="flex flex-col gap-3 pb-3">
                            {filteredTeam.map((member, idx) => (
                              <div
                                key={`mob-${dup}-${member.id || idx}-${idx}`}
                                onClick={() => setActiveMemberIdx(displayTeam.indexOf(member))}
                                className="cursor-pointer"
                              >
                                <TeamCard member={member} isHighlighted={displayTeam.indexOf(member) === activeMemberIdx} />
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Desktop/Tablet: 2-column staggered vertical scroll ("tedha-medha" offset without side clipping) */}
                    <div className="hidden sm:grid sm:grid-cols-2 gap-6 h-[360px] px-4 sm:px-6">
                      {/* Left Column (Even indices, staggered mid-cycle via negative animationDelay) */}
                      <div className="h-[360px] px-2">
                        <div
                          className="animate-marquee-vertical"
                          style={{ animationDuration: "13s", animationDelay: "-2.2s" }}
                        >
                          {(() => {
                            const leftItems = filteredTeam.filter((_, i) => i % 2 === 0);
                            const half = leftItems.length === 1 ? [...leftItems, ...leftItems] : leftItems;
                            return [0, 1].map((dup) => (
                              <div key={`left-dup-${dup}`} className="flex flex-col gap-5 pb-5">
                                {half.map((member, idx) => (
                                  <div
                                    key={`left-${dup}-${member.id || idx}-${idx}`}
                                    onMouseEnter={() => setActiveMemberIdx(displayTeam.indexOf(member))}
                                    onClick={() => setActiveMemberIdx(displayTeam.indexOf(member))}
                                    className="cursor-pointer -translate-x-1 -rotate-[0.6deg] hover:rotate-0 transition-transform duration-300"
                                  >
                                    <TeamCard member={member} isHighlighted={displayTeam.indexOf(member) === activeMemberIdx} />
                                  </div>
                                ))}
                              </div>
                            ));
                          })()}
                        </div>
                      </div>

                      {/* Right Column (Odd indices, slower pace & opposite gentle tilt for natural mosaic stagger) */}
                      <div className="h-[360px] px-2">
                        <div className="animate-marquee-vertical" style={{ animationDuration: "16s" }}>
                          {(() => {
                            const rightItems = filteredTeam.filter((_, i) => i % 2 === 1);
                            const source = rightItems.length > 0 ? rightItems : filteredTeam;
                            const half = source.length === 1 ? [...source, ...source] : source;
                            return [0, 1].map((dup) => (
                              <div key={`right-dup-${dup}`} className="flex flex-col gap-5 pb-5">
                                {half.map((member, idx) => (
                                  <div
                                    key={`right-${dup}-${member.id || idx}-${idx}`}
                                    onMouseEnter={() => setActiveMemberIdx(displayTeam.indexOf(member))}
                                    onClick={() => setActiveMemberIdx(displayTeam.indexOf(member))}
                                    className="cursor-pointer translate-x-1 rotate-[0.6deg] hover:rotate-0 transition-transform duration-300"
                                  >
                                    <TeamCard member={member} isHighlighted={displayTeam.indexOf(member) === activeMemberIdx} />
                                  </div>
                                ))}
                              </div>
                            ));
                          })()}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Deep Blue CTA Banner */}
      <section className="py-14 sm:py-20 bg-[#F9F7F1] border-t border-gray-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-14">
          <div className="rounded-[20px] bg-[#04163b] text-white p-8 sm:p-12 lg:p-14 text-center space-y-6">
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-white leading-tight">
              Ready to Optimize Your Operations?
            </h2>
            <p className="text-sm sm:text-lg font-light text-white/80 max-w-3xl mx-auto leading-relaxed">
              Get premium barcode labels, thermal ribbons, and professional printer services to streamline your business operations with VIROS Entrepreneurs.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 pt-2">
              <Link
                href="/contact"
                className="px-6 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] text-white text-sm font-medium rounded-full transition-colors"
              >
                Get Quote for Labels
              </Link>
              <Link
                href="/products"
                className="px-6 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 text-sm font-medium rounded-full transition-colors"
              >
                View Products
              </Link>
              <Link
                href="/certificates"
                className="px-6 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 text-sm font-medium rounded-full transition-colors"
              >
                View Certificates
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function getSectionIcon(title: string) {
  const t = (title || "").toLowerCase();

  if (t.includes("printer")) {
    return (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 9V3h12v6M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2" />
        <rect x="6" y="14" width="12" height="7" rx="1" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (t.includes("scanner") || t.includes("handheld")) {
    return (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 7V5a2 2 0 012-2h2M17 3h2a2 2 0 012 2v2M21 17v2a2 2 0 01-2 2h-2M7 21H5a2 2 0 01-2-2v-2" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 8v8M11 8v8M15 8v8M18 8v8" />
      </svg>
    );
  }

  if (t.includes("tab") || t.includes("mobile") || t.includes("device")) {
    return (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <rect x="5" y="2" width="14" height="20" rx="2" strokeLinecap="round" strokeLinejoin="round" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01" />
      </svg>
    );
  }

  if (t.includes("label") || t.includes("ribbon")) {
    return (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M3 11l8.586 8.586a2 2 0 002.828 0l6.172-6.172a2 2 0 000-2.828L12 2H5a2 2 0 00-2 2v7z" />
      </svg>
    );
  }

  if (t.includes("software") || t.includes("code")) {
    return (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    );
  }

  if (t.includes("quality") || t.includes("excellence")) {
    return (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    );
  }

  if (t.includes("technical") || t.includes("expertise")) {
    return (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
      </svg>
    );
  }

  if (t.includes("customer") || t.includes("success")) {
    return (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    );
  }

  if (t.includes("innovation") || t.includes("focus")) {
    return (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
      </svg>
    );
  }

  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2" />
    </svg>
  );
}

function TeamCard({ member, isHighlighted }: { member: any; isHighlighted: boolean }) {
  const [imageError, setImageError] = useState(false);

  return (
    <div
      className={`rounded-[16px] p-4 sm:p-5 flex items-center gap-4 border transition-all duration-300 ${isHighlighted
        ? "bg-white border-gray-200/90 shadow-lg opacity-100 scale-[1.02]"
        : "bg-white/70 border-white/80 shadow-xs opacity-75 hover:opacity-100 hover:bg-white"
        }`}
    >
      {/* Left Circular Portrait Avatar */}
      <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden bg-[#F5F5F7] shrink-0 ring-2 ring-white shadow-xs flex items-center justify-center">
        {member.image && !imageError ? (
          <Image
            src={member.image}
            alt={member.name}
            fill
            className="object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full bg-[#04163b] text-white flex items-center justify-center font-light text-xl">
            {member.name ? member.name.charAt(0).toUpperCase() : 'V'}
          </div>
        )}
      </div>

      {/* Right Name, Role & Social Icons */}
      <div className="min-w-0 flex-1">
        <h3 className="text-sm sm:text-base font-semibold text-[#1a1a1a] leading-snug truncate">
          {member.name}
        </h3>
        <p className="text-xs text-[#616161] truncate mt-0.5">
          {member.role}
        </p>

        {/* Compact App-Style Social Icons */}
        <div className="mt-2 flex items-center gap-2">
          {member.linkedin && (
            <a
              href={member.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="w-6 h-6 rounded-[6px] bg-[#0078D4]/10 text-[#0078D4] hover:bg-[#0078D4] hover:text-white flex items-center justify-center transition-colors"
              aria-label={`${member.name} LinkedIn`}
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
              </svg>
            </a>
          )}
          {member.instagram && (
            <a
              href={member.instagram}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="w-6 h-6 rounded-[6px] bg-[#04163b]/10 text-[#04163b] hover:bg-[#04163b] hover:text-white flex items-center justify-center transition-colors"
              aria-label={`${member.name} Instagram`}
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
              </svg>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
