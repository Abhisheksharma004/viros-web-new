"use client";

import { useState } from "react";

const faqs = [
    {
        q: "Which OEM barcode printer and scanner brands does VIROS supply?",
        a: "VIROS is an authorized partner for leading global AIDC brands including Zebra, Honeywell, TSC, and Sato, providing genuine hardware, spare parts, and manufacturer-backed warranties.",
    },
    {
        q: "Do you provide Annual Maintenance Contracts (AMC) and on-site installation?",
        a: "Yes. Our engineering team provides end-to-end on-site installation, driver and ERP integration, preventive maintenance, and rapid-turnaround AMC support across India.",
    },
    {
        q: "Can VIROS manufacture custom barcode labels and thermal ribbons?",
        a: "Yes. We manufacture custom-sized thermal transfer labels, direct thermal labels, asset tags, and wax/resin ribbons tailored to warehouse, healthcare, retail, and industrial environments.",
    },
    {
        q: "Do your AIDC solutions integrate with existing ERP or WMS software?",
        a: "Yes. Our scanners, mobile computers, RFID readers, and warehouse management software integrate seamlessly with SAP, Oracle, Tally, and custom enterprise ERPs.",
    },
    {
        q: "How can I request a bulk quote or product datasheet?",
        a: "You can click 'Request quote' or 'Quick view' on any product card to submit an inquiry directly, or download technical PDF datasheets where available.",
    },
    {
        q: "How do I check warranty status for hardware purchased from VIROS?",
        a: "Visit our Warranty page from the top navigation bar to check coverage details or raise a service request with your device serial number.",
    },
];

export default function FaqSection() {
    const [openIndices, setOpenIndices] = useState<number[]>([0]);

    const toggleIndex = (idx: number) => {
        setOpenIndices((prev) =>
            prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
        );
    };

    const expandAll = () => setOpenIndices(faqs.map((_, i) => i));
    const collapseAll = () => setOpenIndices([]);

    return (
        <section id="surface-business-home-faq" className="py-12 sm:py-20 lg:py-24 bg-white text-black border-t border-gray-200">
            <div className="max-w-4xl mx-auto px-4 sm:px-8 lg:px-10">
                {/* Header Row with Expand All / Collapse All */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-5 sm:pb-8 border-b border-gray-200">
                    <h2 className="text-2xl sm:text-[32px] font-light text-black">
                        Frequently asked questions
                    </h2>
                    <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm text-[#0078D4]">
                        <button
                            type="button"
                            onClick={expandAll}
                            className="min-h-[40px] inline-flex items-center hover:underline cursor-pointer"
                        >
                            Expand all +
                        </button>
                        <span className="text-gray-300">|</span>
                        <button
                            type="button"
                            onClick={collapseAll}
                            className="min-h-[40px] inline-flex items-center hover:underline cursor-pointer"
                        >
                            Collapse all &mdash;
                        </button>
                    </div>
                </div>

                {/* Accordion Rows */}
                <div className="divide-y divide-gray-200 border-b border-gray-200">
                    {faqs.map((item, idx) => {
                        const isOpen = openIndices.includes(idx);
                        return (
                            <div key={idx} className="py-4 sm:py-5">
                                <button
                                    type="button"
                                    onClick={() => toggleIndex(idx)}
                                    className="w-full min-h-[44px] flex items-center justify-between gap-4 sm:gap-6 text-left cursor-pointer group"
                                >
                                    <span className="text-base sm:text-xl font-normal text-black group-hover:text-[#0078D4] transition-colors leading-snug">
                                        {item.q}
                                    </span>
                                    <span className="text-2xl font-light text-[#424242] shrink-0">
                                        {isOpen ? "\u2212" : "+"}
                                    </span>
                                </button>
                                {isOpen && (
                                    <p className="mt-2.5 sm:mt-3 text-sm sm:text-base font-light text-[#424242] leading-relaxed pr-2 sm:pr-8">
                                        {item.a}
                                    </p>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
