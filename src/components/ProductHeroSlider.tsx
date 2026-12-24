"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Mail, Sparkles } from "lucide-react";
import InquiryPopup from "@/components/InquiryPopup";

export interface SliderProduct {
    id?: number;
    name: string;
    category?: string;
    tagline?: string;
    description?: string;
    image_url?: string;
    image?: string;
    media_type?: "image" | "video";
    video_url?: string;
    specs?: string[];
}

interface ProductHeroSliderProps {
    products?: SliderProduct[];
}

const getYouTubeVideoId = (url: string): string | null => {
    const patterns = [
        /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
        /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
        /youtube\.com\/v\/([a-zA-Z0-9_-]{11})/,
        /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    ];

    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match) return match[1];
    }
    return null;
};

const isValidImageUrl = (url?: string): boolean => {
    if (!url) return false;
    return url.startsWith("http://") || url.startsWith("https://") || url.startsWith("/");
};

const parsePrimaryImage = (imageUrl?: string): string => {
    if (!imageUrl) return "/logo.png";
    let extracted = imageUrl.trim();
    if (extracted.startsWith("[") && extracted.endsWith("]")) {
        try {
            const parsed = JSON.parse(extracted);
            if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === "string") {
                extracted = parsed[0].trim();
            }
        } catch {
            // ignore parse error
        }
    }
    if (extracted.includes(",")) {
        extracted = extracted.split(",")[0].trim();
    }
    return isValidImageUrl(extracted) ? extracted : "/logo.png";
};

export default function ProductHeroSlider({ products: initialProducts }: ProductHeroSliderProps) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPopupOpen, setIsPopupOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<{
        name: string;
        category: string;
        image: string;
        description: string;
        specs: string[];
    } | null>(null);

    const featuredProducts = initialProducts && initialProducts.length > 0 ? initialProducts : [];

    const handleNext = useCallback(() => {
        if (featuredProducts.length <= 1) return;
        setCurrentIndex((prev) => (prev + 1) % featuredProducts.length);
    }, [featuredProducts.length]);

    useEffect(() => {
        if (featuredProducts.length <= 1) return;
        const timer = setInterval(handleNext, 6000);
        return () => clearInterval(timer);
    }, [featuredProducts.length, handleNext]);

    if (featuredProducts.length === 0) return null;

    const safeIndex = currentIndex % featuredProducts.length;
    const activeProduct = featuredProducts[safeIndex];
    const activeImage = parsePrimaryImage(activeProduct.image_url || activeProduct.image);
    const youtubeId =
        activeProduct.media_type === "video" && activeProduct.video_url
            ? getYouTubeVideoId(activeProduct.video_url)
            : null;

    const handleInquiry = (product: SliderProduct) => {
        setSelectedProduct({
            name: product.name,
            category: product.category || "Hardware",
            image: parsePrimaryImage(product.image_url || product.image),
            description: product.description || "",
            specs: product.specs || [],
        });
        setIsPopupOpen(true);
    };

    return (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 py-4 sm:py-6">
            <div className="relative overflow-hidden">
                <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 py-2 sm:py-4">
                    {/* Left: Product Spotlight Info */}
                    <div key={`text-${safeIndex}`} className="lg:col-span-7 space-y-4 animate-fade-in-up">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#04163b] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                <Sparkles className="w-3 h-3" aria-hidden />
                                Featured Spotlight
                            </span>
                            {activeProduct.category ? (
                                <span className="inline-flex items-center rounded-full border border-gray-200/80 bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#616161]">
                                    {activeProduct.category}
                                </span>
                            ) : null}
                        </div>

                        <div className="space-y-2">
                            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-light text-[#1a1a1a] tracking-tight leading-snug">
                                {activeProduct.name}
                            </h2>
                            {activeProduct.tagline ? (
                                <p className="text-sm sm:text-base font-medium text-[#0078D4]">
                                    {activeProduct.tagline}
                                </p>
                            ) : null}
                            {activeProduct.description ? (
                                <p className="text-xs sm:text-sm text-[#616161] line-clamp-2 max-w-2xl leading-relaxed">
                                    {activeProduct.description}
                                </p>
                            ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                            <button
                                type="button"
                                onClick={() => handleInquiry(activeProduct)}
                                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0078D4] hover:bg-[#106ebe] px-5 py-2.5 text-xs sm:text-sm font-medium text-white shadow-xs transition-colors cursor-pointer"
                            >
                                <Mail className="w-4 h-4" aria-hidden />
                                Get Quote
                            </button>
                            <Link
                                href="/contact"
                                className="inline-flex items-center justify-center rounded-full bg-[#04163b] hover:bg-[#0078D4] px-5 py-2.5 text-xs sm:text-sm font-medium text-white shadow-xs transition-colors"
                            >
                                Request Demo
                            </Link>
                        </div>
                    </div>

                    {/* Right: Clean Product Visual Frame */}
                    <div className="lg:col-span-5">
                        <div
                            key={`media-${safeIndex}`}
                            className="relative h-52 sm:h-64 lg:h-72 w-full overflow-hidden flex items-center justify-center animate-fade-in-scale"
                        >
                            {youtubeId ? (
                                <iframe
                                    src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&mute=1&loop=1&playlist=${youtubeId}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1`}
                                    className="w-full h-full rounded-lg pointer-events-none"
                                    allow="autoplay; encrypted-media"
                                    allowFullScreen
                                    title={activeProduct.name}
                                />
                            ) : (
                                <Image
                                    src={activeImage}
                                    alt={activeProduct.name}
                                    fill
                                    className="object-contain p-4"
                                    priority
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {selectedProduct && (
                <InquiryPopup
                    isOpen={isPopupOpen}
                    onClose={() => setIsPopupOpen(false)}
                    productName={selectedProduct.name}
                    productCategory={selectedProduct.category}
                    productImage={selectedProduct.image}
                    productDescription={selectedProduct.description}
                    productSpecs={selectedProduct.specs}
                />
            )}
        </div>
    );
}
