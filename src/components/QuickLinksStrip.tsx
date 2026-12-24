import Link from "next/link";
import { Printer, ScanBarcode, Smartphone, Radio, Layers, Wrench } from "lucide-react";

const quickLinks = [
    {
        label: "Barcode Printers",
        href: "/products",
        icon: Printer,
    },
    {
        label: "Barcode Scanners",
        href: "/products",
        icon: ScanBarcode,
    },
    {
        label: "Mobile Computers",
        href: "/products",
        icon: Smartphone,
    },
    {
        label: "RFID Solutions",
        href: "/services",
        icon: Radio,
    },
    {
        label: "Labels & Ribbons",
        href: "/products",
        icon: Layers,
    },
    {
        label: "AMC & Support",
        href: "/warranty",
        icon: Wrench,
    },
];

export default function QuickLinksStrip() {
    return (
        <section className="bg-white py-8 sm:py-10">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-6">
                    {quickLinks.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.label}
                                href={item.href}
                                className="group flex flex-col items-center text-center gap-2.5 p-3 rounded-xl hover:bg-[#f4f7fc] transition-colors"
                            >
                                <div className="w-12 h-12 rounded-xl bg-[#f4f7fc] group-hover:bg-[#0067B8]/10 flex items-center justify-center text-[#1a1a1a] group-hover:text-[#0067B8] transition-colors">
                                    <Icon className="w-6 h-6 stroke-[1.75]" />
                                </div>
                                <span className="text-[13px] font-semibold text-[#0067B8] group-hover:underline underline-offset-4">
                                    {item.label}
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
