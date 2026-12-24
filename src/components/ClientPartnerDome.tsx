"use client";

import Image from "next/image";

interface Client {
    id: number;
    name: string;
    logo_url: string;
}

interface Partner {
    id: number;
    name: string;
    logo_url: string;
}

interface Stat {
    value: string;
    label: string;
    icon: React.ReactNode;
}

interface ClientPartnerDomeProps {
    clients: Client[];
    partners: Partner[];
    clientStats: Stat[];
    partnerStats: Stat[];
}

export default function ClientPartnerDome({
    clients,
    partners,
    clientStats,
    partnerStats,
}: ClientPartnerDomeProps) {
    const combinedStats = [...clientStats, ...partnerStats];

    return (
        <div className="space-y-8 sm:space-y-12">
            {/* Clean Modern Fluent 2 Stats Strip */}
            {combinedStats.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
                    {combinedStats.map((stat, idx) => (
                        <div
                            key={idx}
                            className="bg-[#f4f7fc] rounded-xl border border-gray-200/80 p-3.5 sm:p-4 flex flex-col items-start justify-between"
                        >
                            <div className="mb-1.5 sm:mb-2 scale-75 origin-left opacity-90">{stat.icon}</div>
                            <div>
                                <div className="text-lg sm:text-2xl font-semibold text-[#1a1a1a] leading-tight">
                                    {stat.value}
                                </div>
                                <div className="text-[11px] sm:text-xs text-[#616161] mt-0.5 leading-snug">
                                    {stat.label}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Enterprise Clients — Forward Marquee (Hidden per request) */}
            {false && clients.length > 0 && (
                <div className="space-y-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#616161]">
                        Enterprise Clients
                    </h3>
                    <div className="relative flex overflow-hidden group py-2 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
                        <div className="flex animate-marquee shrink-0 items-center gap-10 sm:gap-14 pr-10 sm:pr-14" style={{ animationDuration: "32s" }}>
                            {clients.map((client, index) => (
                                <div
                                    key={`client-a-${client.id || index}`}
                                    title={client.name}
                                    className="relative w-36 h-14 sm:w-40 sm:h-16 shrink-0 hover:scale-105 transition-transform duration-200"
                                >
                                    <Image
                                        src={client.logo_url}
                                        alt={client.name}
                                        fill
                                        className="object-contain"
                                    />
                                </div>
                            ))}
                        </div>
                        <div className="flex animate-marquee shrink-0 items-center gap-10 sm:gap-14 pr-10 sm:pr-14" aria-hidden="true" style={{ animationDuration: "32s" }}>
                            {clients.map((client, index) => (
                                <div
                                    key={`client-b-${client.id || index}`}
                                    title={client.name}
                                    className="relative w-36 h-14 sm:w-40 sm:h-16 shrink-0 hover:scale-105 transition-transform duration-200"
                                >
                                    <Image
                                        src={client.logo_url}
                                        alt={client.name}
                                        fill
                                        className="object-contain"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Strategic Partners — Reverse Marquee (Full Color) */}
            {partners.length > 0 && (
                <div className="space-y-4 pt-4 border-t border-gray-200/80">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#616161]">
                        Authorized OEM &amp; Technology Partners
                    </h3>
                    <div className="relative flex overflow-hidden group py-2 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
                        <div className="flex animate-marquee-reverse shrink-0 items-center gap-8 sm:gap-12 lg:gap-14 pr-8 sm:pr-12 lg:pr-14" style={{ animationDuration: "36s" }}>
                            {partners.map((partner, index) => (
                                <div
                                    key={`partner-a-${partner.id || index}`}
                                    title={partner.name}
                                    className="relative w-28 h-12 sm:w-36 sm:h-14 lg:w-40 lg:h-16 shrink-0 hover:scale-105 transition-transform duration-200"
                                >
                                    <Image
                                        src={partner.logo_url}
                                        alt={partner.name}
                                        fill
                                        className="object-contain"
                                    />
                                </div>
                            ))}
                        </div>
                        <div className="flex animate-marquee-reverse shrink-0 items-center gap-8 sm:gap-12 lg:gap-14 pr-8 sm:pr-12 lg:pr-14" aria-hidden="true" style={{ animationDuration: "36s" }}>
                            {partners.map((partner, index) => (
                                <div
                                    key={`partner-b-${partner.id || index}`}
                                    title={partner.name}
                                    className="relative w-28 h-12 sm:w-36 sm:h-14 lg:w-40 lg:h-16 shrink-0 hover:scale-105 transition-transform duration-200"
                                >
                                    <Image
                                        src={partner.logo_url}
                                        alt={partner.name}
                                        fill
                                        className="object-contain"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
