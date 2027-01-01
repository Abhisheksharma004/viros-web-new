"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, useMemo } from "react";
import InquiryPopup from "./InquiryPopup";
import {
    Package, Eye,
    FileText, Download, MessageSquareQuote, ArrowRight,
    Sparkles, X, RefreshCw, ShoppingBag
} from "lucide-react";

interface Product {
    id: number;
    name: string;
    category: string;
    image_url: string;
    images?: string[];
    media_type?: "image" | "video";
    video_url?: string;
    description: string;
    tagline?: string;
    price_display?: string;
    is_featured: boolean;
    stock_status: string;
    specs?: string[];
    slug?: string;
    pdf_url?: string;
}

// Helper to safely extract images
const parseProductImages = (imageUrl?: string): string[] => {
    if (!imageUrl) return ["/logo.png"];
    try {
        if (imageUrl.startsWith("[") && imageUrl.endsWith("]")) {
            const parsed = JSON.parse(imageUrl);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed.filter((img) => typeof img === "string" && img.trim() !== "");
            }
        }
    } catch { }
    if (imageUrl.includes(",")) {
        return imageUrl.split(",").map((s) => s.trim()).filter(Boolean);
    }
    return [imageUrl.trim()].filter(Boolean);
};

const isValidImageUrl = (url?: string): boolean => {
    if (!url) return false;
    return url.startsWith("http://") || url.startsWith("https://") || url.startsWith("/");
};

export default function FeaturedProducts() {
    const router = useRouter();
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeCategory, setActiveCategory] = useState("All");

    // Interactive card images hover
    const [cardActiveImg, setCardActiveImg] = useState<{ [key: number]: number }>({});

    // 1. Modals - Inquiry Popup State
    const [isPopupOpen, setIsPopupOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<{
        name: string;
        category: string;
        image: string;
        description: string;
        specs: string[];
    } | null>(null);

    // 2. Quick View Modal State
    const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
    const [quickViewActiveImgIdx, setQuickViewActiveImgIdx] = useState(0);

    const handleInquiry = (product: Product) => {
        const imgs = product.images && product.images.length > 0 ? product.images : parseProductImages(product.image_url);
        setSelectedProduct({
            name: product.name,
            category: product.category,
            image: imgs[0] || "/logo.png",
            description: product.description || product.tagline || "",
            specs: product.specs || []
        });
        setIsPopupOpen(true);
    };

    // Open Dedicated Buy Now Page
    const handleOpenBuyNow = (product: Product) => {
        const params = new URLSearchParams();
        if (product.id) params.set("id", String(product.id));
        if (product.name) params.set("name", product.name);
        if (product.price_display) params.set("price", product.price_display);
        if (product.category) params.set("category", product.category);
        if (product.image_url) params.set("img", product.image_url);
        router.push(`/buy-now?${params.toString()}`);
    };



    // Fisher-Yates random shuffle algorithm
    const shuffleArray = <T,>(array: T[]): T[] => {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    };

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const response = await fetch("/api/products", { cache: "no-store" });
                if (response.ok) {
                    const data: Array<Omit<Product, "specs" | "is_featured"> & {
                        specs?: string | string[];
                        is_featured?: boolean | number;
                    }> = await response.json();
                    const parsedData: Product[] = data.map((p) => {
                        const imgs = parseProductImages(p.image_url);
                        return {
                            ...p,
                            images: imgs,
                            specs: typeof p.specs === "string" ? JSON.parse(p.specs || "[]") : (p.specs || []),
                            is_featured: Boolean(p.is_featured),
                            stock_status: p.stock_status || "In Stock"
                        };
                    });
                    // Shuffle array on every page load so refreshed page displays new random products
                    setProducts(shuffleArray(parsedData));
                }
            } catch (error) {
                console.error("Error fetching products:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchProducts();
    }, []);

    const extractPriceNumber = (priceStr?: string): number => {
        if (!priceStr) return 0;
        const match = priceStr.replace(/[^0-9.]/g, "");
        return parseFloat(match) || 0;
    };

    // Format price with INR currency symbol
    const formatPriceDisplay = (priceStr?: string): string => {
        if (!priceStr) return "Contact for Quote";
        const num = extractPriceNumber(priceStr);
        if (num <= 0) return "Contact for Quote";
        return `₹${num.toLocaleString("en-IN")}`;
    };


    // Filter categories
    const categories = useMemo(() => {
        const unique = Array.from(new Set(products.map(p => p.category)));
        return ["All", ...unique.slice(0, 5)];
    }, [products]);

    // Filtered list (1 Spotlight + up to 6 Grid Cards = 7 items)
    const displayProducts = useMemo(() => {
        let filtered = products;
        if (activeCategory !== "All") {
            filtered = filtered.filter(p => p.category.toLowerCase() === activeCategory.toLowerCase());
        }
        return filtered.slice(0, 7);
    }, [products, activeCategory]);

    const spotlightProduct = displayProducts[0] || null;
    const gridProducts = displayProducts.slice(1);

    return (
        <section id="featured-products" className="py-14 sm:py-20 lg:py-24 bg-[#F8FAFC] antialiased text-slate-900 relative overflow-hidden">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 space-y-8 sm:space-y-10">
                {/* Asymmetric Split Header */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                    <div className="space-y-2.5 max-w-2xl">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0078D4]/10 text-[#0078D4] text-xs font-semibold uppercase tracking-wider">
                            <Sparkles className="w-3.5 h-3.5" /> Enterprise Hardware Showcase
                        </span>
                        <h2 className="text-2xl sm:text-4xl lg:text-[42px] font-semibold text-slate-900 tracking-tight leading-tight">
                            Meet the future of AIDC
                        </h2>
                        <p className="text-sm sm:text-base text-slate-600">
                            Industrial barcode printers, scanners, mobile computers &amp; consumables built for high-velocity business.
                        </p>
                    </div>

                    {/* Controls: Category Pills + Shuffle + Explore All */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                        <div className="inline-flex max-w-full overflow-x-auto no-scrollbar items-center gap-1 p-1 bg-white border border-slate-200 rounded-full shadow-2xs">
                            {categories.map((cat) => (
                                <button
                                    key={cat}
                                    onClick={() => setActiveCategory(cat)}
                                    className={`px-3.5 py-1.5 min-h-[34px] rounded-full text-xs sm:text-sm whitespace-nowrap shrink-0 transition-all cursor-pointer ${activeCategory === cat
                                        ? "bg-slate-900 text-white font-medium shadow-xs"
                                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                                        }`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                onClick={() => setProducts((prev) => shuffleArray(prev))}
                                title="Shuffle Products"
                                aria-label="Shuffle Products"
                                className="p-2.5 min-w-[38px] min-h-[38px] bg-white border border-slate-200 hover:bg-slate-100 active:scale-95 text-slate-700 rounded-full transition-all flex items-center justify-center cursor-pointer shadow-2xs"
                            >
                                <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                            <Link
                                href="/products"
                                className="px-4 py-2 min-h-[38px] bg-[#0078D4] hover:bg-[#106ebe] text-white text-xs sm:text-sm font-medium rounded-full transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shadow-xs"
                            >
                                Explore All <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Loading Skeleton */}
                {loading ? (
                    <div className="space-y-6">
                        <div className="bg-slate-900/90 rounded-3xl p-8 lg:p-12 animate-pulse h-[320px]" />
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="bg-white border border-slate-200 rounded-2xl p-6 animate-pulse space-y-4 h-[380px]">
                                    <div className="h-44 bg-slate-100 rounded-xl" />
                                    <div className="h-5 bg-slate-200 rounded w-2/3" />
                                    <div className="h-4 bg-slate-100 rounded w-full" />
                                </div>
                            ))}
                        </div>
                    </div>
                ) : displayProducts.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-3xl p-10 sm:p-16 text-center shadow-xs">
                        <Package className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                        <h3 className="text-xl font-semibold text-slate-900">No featured products in this category</h3>
                        <p className="text-sm text-slate-500 mt-1">Please explore our complete catalog.</p>
                        <Link
                            href="/products"
                            className="mt-5 inline-flex items-center gap-1.5 px-6 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] text-white text-sm font-medium rounded-full"
                        >
                            View Full Store
                        </Link>
                    </div>
                ) : (
                    <div className="space-y-6 sm:space-y-8">
                        {/* 1. Hero Spotlight Card */}
                        {spotlightProduct && (() => {
                            const sImages = spotlightProduct.images && spotlightProduct.images.length > 0
                                ? spotlightProduct.images
                                : parseProductImages(spotlightProduct.image_url);
                            const sActiveIdx = cardActiveImg[spotlightProduct.id] || 0;
                            const sDisplayImg = sImages[sActiveIdx] || sImages[0] || "/logo.png";
                            const sValidImg = isValidImageUrl(sDisplayImg);
                            const sHasPrice = extractPriceNumber(spotlightProduct.price_display) > 0;

                            return (
                                <div className="relative rounded-3xl bg-gradient-to-br from-[#0B1628] via-[#112240] to-[#0E1E38] text-white overflow-hidden shadow-xl border border-slate-800/80">
                                    <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#0078D4]/20 rounded-full blur-3xl pointer-events-none" />
                                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 p-6 sm:p-8 lg:p-10 items-center relative z-10">
                                        {/* Left Copy */}
                                        <div className="lg:col-span-7 space-y-4">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="px-3 py-1 rounded-full bg-[#0078D4] text-white text-[11px] font-semibold uppercase tracking-wider">
                                                    Spotlight Pick
                                                </span>
                                                <span className="px-3 py-1 rounded-full bg-white/10 text-slate-200 text-[11px] font-medium uppercase tracking-wider">
                                                    {spotlightProduct.category}
                                                </span>
                                                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-medium">
                                                    &bull; {spotlightProduct.stock_status}
                                                </span>
                                            </div>

                                            <h3
                                                onClick={() => {
                                                    setQuickViewProduct(spotlightProduct);
                                                    setQuickViewActiveImgIdx(0);
                                                }}
                                                className="text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight leading-tight hover:text-[#60A5FA] transition-colors cursor-pointer"
                                            >
                                                {spotlightProduct.name}
                                            </h3>

                                            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl line-clamp-2">
                                                {spotlightProduct.tagline || spotlightProduct.description || "High-performance enterprise AIDC hardware engineered for continuous industrial workflows."}
                                            </p>

                                            {/* Top Specs */}
                                            {spotlightProduct.specs && spotlightProduct.specs.length > 0 && (
                                                <div className="flex flex-wrap gap-2 pt-1">
                                                    {spotlightProduct.specs.slice(0, 3).map((spec, idx) => (
                                                        <span key={idx} className="px-3 py-1 rounded-lg bg-white/10 border border-white/10 text-xs text-slate-200">
                                                            {spec}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}

                                            {/* Price + Actions */}
                                            <div className="pt-2 flex flex-wrap items-center gap-3 sm:gap-4">
                                                <div className="mr-2">
                                                    <span className="text-xl sm:text-2xl font-semibold text-white">
                                                        {formatPriceDisplay(spotlightProduct.price_display)}
                                                    </span>
                                                    {sHasPrice && (
                                                        <span className="text-xs text-slate-400 ml-1.5">(Incl. GST)</span>
                                                    )}
                                                </div>

                                                {sHasPrice && (
                                                    <button
                                                        onClick={() => handleOpenBuyNow(spotlightProduct)}
                                                        className="px-5 py-2.5 bg-[#0078D4] hover:bg-[#1a8ae0] text-white text-xs sm:text-sm font-semibold rounded-full inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
                                                    >
                                                        <ShoppingBag className="w-4 h-4" /> Buy Now
                                                    </button>
                                                )}

                                                <button
                                                    onClick={() => handleInquiry(spotlightProduct)}
                                                    className="px-5 py-2.5 bg-white text-slate-900 hover:bg-slate-100 text-xs sm:text-sm font-semibold rounded-full inline-flex items-center gap-1.5 transition-all cursor-pointer"
                                                >
                                                    <MessageSquareQuote className="w-4 h-4" /> Request Quote
                                                </button>

                                                <button
                                                    onClick={() => {
                                                        setQuickViewProduct(spotlightProduct);
                                                        setQuickViewActiveImgIdx(0);
                                                    }}
                                                    className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-medium rounded-full inline-flex items-center gap-1.5 transition-all cursor-pointer"
                                                >
                                                    <Eye className="w-4 h-4" /> Quick View
                                                </button>

                                                {spotlightProduct.pdf_url && (
                                                    <a
                                                        href={spotlightProduct.pdf_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        download
                                                        className="px-3.5 py-2.5 bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-medium rounded-full inline-flex items-center gap-1.5 transition-all"
                                                    >
                                                        <FileText className="w-3.5 h-3.5" /> Datasheet
                                                    </a>
                                                )}
                                            </div>
                                        </div>

                                        {/* Right Product Image Stage */}
                                        <div className="lg:col-span-5 flex flex-col items-center">
                                            <div
                                                onClick={() => {
                                                    setQuickViewProduct(spotlightProduct);
                                                    setQuickViewActiveImgIdx(0);
                                                }}
                                                className="w-full h-56 sm:h-64 lg:h-72 bg-white rounded-2xl p-6 flex items-center justify-center shadow-inner cursor-pointer group"
                                            >
                                                {sValidImg ? (
                                                    <img
                                                        src={sDisplayImg}
                                                        alt={spotlightProduct.name}
                                                        className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-500"
                                                    />
                                                ) : (
                                                    <Package className="w-16 h-16 text-slate-300" />
                                                )}
                                            </div>
                                            {sImages.length > 1 && (
                                                <div className="flex items-center justify-center gap-1.5 mt-3">
                                                    {sImages.map((_, idx) => (
                                                        <button
                                                            key={idx}
                                                            onClick={() => setCardActiveImg((prev) => ({ ...prev, [spotlightProduct.id]: idx }))}
                                                            aria-label={`View image ${idx + 1}`}
                                                            className={`h-1.5 rounded-full transition-all cursor-pointer ${sActiveIdx === idx ? "w-5 bg-[#60A5FA]" : "w-1.5 bg-white/30 hover:bg-white/60"}`}
                                                        />
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })()}

                        {/* 2. Curated 3-Column Hardware Cards */}
                        {gridProducts.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                                {gridProducts.map((product) => {
                                    const productImages = product.images && product.images.length > 0
                                        ? product.images
                                        : parseProductImages(product.image_url);

                                    const activeIndex = cardActiveImg[product.id] || 0;
                                    const displayImg = productImages[activeIndex] || productImages[0] || "/logo.png";
                                    const isImgValid = isValidImageUrl(displayImg);
                                    const hasPrice = extractPriceNumber(product.price_display) > 0;

                                    return (
                                        <div
                                            key={product.id}
                                            className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden flex flex-col justify-between group hover:shadow-xl hover:border-[#0078D4]/30 transition-all duration-300"
                                        >
                                            {/* Top Studio Stage */}
                                            <div className="relative bg-gradient-to-b from-slate-50 to-slate-100/70 p-5 h-56 flex items-center justify-center">
                                                {/* Category Pill */}
                                                <span className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded-full bg-white/95 border border-slate-200/80 text-[10px] font-semibold uppercase tracking-wider text-[#0078D4] shadow-2xs">
                                                    {product.category}
                                                </span>

                                                {/* Quick View Button */}
                                                <button
                                                    onClick={() => {
                                                        setQuickViewProduct(product);
                                                        setQuickViewActiveImgIdx(0);
                                                    }}
                                                    title="Quick View"
                                                    aria-label={`Quick view ${product.name}`}
                                                    className="absolute top-3.5 right-3.5 p-2 rounded-full bg-white/95 border border-slate-200/80 text-slate-600 hover:text-[#0078D4] hover:border-[#0078D4]/40 shadow-2xs transition-all cursor-pointer"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </button>

                                                <div
                                                    onClick={() => {
                                                        setQuickViewProduct(product);
                                                        setQuickViewActiveImgIdx(0);
                                                    }}
                                                    className="w-full h-40 flex items-center justify-center cursor-pointer"
                                                >
                                                    {isImgValid ? (
                                                        <img
                                                            src={displayImg}
                                                            alt={product.name}
                                                            className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-500"
                                                        />
                                                    ) : (
                                                        <Package className="w-14 h-14 text-slate-300" />
                                                    )}
                                                </div>

                                                {/* Multi-image dots */}
                                                {productImages.length > 1 && (
                                                    <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-white/80 backdrop-blur-xs px-2 py-1 rounded-full">
                                                        {productImages.map((_, idx) => (
                                                            <button
                                                                key={idx}
                                                                onMouseEnter={() => setCardActiveImg((prev) => ({ ...prev, [product.id]: idx }))}
                                                                onClick={() => setCardActiveImg((prev) => ({ ...prev, [product.id]: idx }))}
                                                                aria-label={`Image ${idx + 1}`}
                                                                className={`h-1.5 rounded-full transition-all cursor-pointer ${activeIndex === idx ? "w-4 bg-[#0078D4]" : "w-1.5 bg-slate-300"}`}
                                                            />
                                                        ))}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Card Body */}
                                            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                                                <div className="space-y-2">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                            {product.stock_status}
                                                        </span>
                                                        {product.pdf_url && (
                                                            <a
                                                                href={product.pdf_url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                download
                                                                className="text-[11px] text-slate-500 hover:text-[#0078D4] inline-flex items-center gap-1"
                                                            >
                                                                <FileText className="w-3 h-3" /> PDF
                                                            </a>
                                                        )}
                                                    </div>

                                                    <h3
                                                        onClick={() => {
                                                            setQuickViewProduct(product);
                                                            setQuickViewActiveImgIdx(0);
                                                        }}
                                                        className="text-lg font-semibold text-slate-900 leading-snug hover:text-[#0078D4] cursor-pointer transition-colors line-clamp-1"
                                                    >
                                                        {product.name}
                                                    </h3>

                                                    <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
                                                        {product.tagline || product.description || "High performance enterprise hardware"}
                                                    </p>

                                                    {product.specs && product.specs.length > 0 && (
                                                        <div className="flex flex-wrap gap-1.5 pt-1">
                                                            {product.specs.slice(0, 2).map((spec, idx) => (
                                                                <span key={idx} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] truncate max-w-full">
                                                                    {spec}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Card Footer: Price + Buttons */}
                                                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                                                    <div>
                                                        <div className="text-base font-semibold text-slate-900">
                                                            {formatPriceDisplay(product.price_display)}
                                                        </div>
                                                        {hasPrice && (
                                                            <div className="text-[10px] text-slate-500">Incl. GST</div>
                                                        )}
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        {hasPrice ? (
                                                            <>
                                                                <button
                                                                    onClick={() => handleOpenBuyNow(product)}
                                                                    className="px-4 py-2 bg-[#0078D4] hover:bg-[#106ebe] text-white text-xs font-semibold rounded-full transition-colors cursor-pointer"
                                                                >
                                                                    Buy Now
                                                                </button>
                                                                <button
                                                                    onClick={() => handleInquiry(product)}
                                                                    title="Request Quote"
                                                                    aria-label={`Request quote for ${product.name}`}
                                                                    className="p-2 border border-slate-200 hover:border-[#0078D4] text-slate-700 hover:text-[#0078D4] rounded-full transition-colors cursor-pointer"
                                                                >
                                                                    <MessageSquareQuote className="w-4 h-4" />
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <button
                                                                onClick={() => handleInquiry(product)}
                                                                className="px-4 py-2 bg-slate-900 hover:bg-[#0078D4] text-white text-xs font-semibold rounded-full inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                                            >
                                                                <MessageSquareQuote className="w-3.5 h-3.5" /> Get Quote
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* QUICK VIEW MODAL */}
            {quickViewProduct && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center z-50 p-0 sm:p-4 overflow-y-auto">
                    <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-gray-200 max-h-[92dvh] flex flex-col">
                        <div className="p-3.5 sm:p-4 bg-[#f2f2f2] border-b border-gray-200 flex items-center justify-between shrink-0">
                            <span className="text-xs font-semibold text-[#1a1a1a] uppercase tracking-wider flex items-center gap-1.5">
                                <Eye className="w-4 h-4 text-[#0067B8]" /> Product Specifications &amp; Overview
                            </span>
                            <button
                                onClick={() => setQuickViewProduct(null)}
                                className="p-1.5 min-w-[36px] min-h-[36px] flex items-center justify-center text-[#616161] hover:text-[#1a1a1a] cursor-pointer"
                                aria-label="Close quick view"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {(() => {
                            const pImages = quickViewProduct.images && quickViewProduct.images.length > 0
                                ? quickViewProduct.images
                                : parseProductImages(quickViewProduct.image_url);
                            const currentActiveImg = pImages[quickViewActiveImgIdx] || pImages[0] || "/logo.png";
                            const isImgValid = isValidImageUrl(currentActiveImg);

                            return (
                                <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-5 sm:space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                                        <div className="md:col-span-5 space-y-3">
                                            <div className="aspect-square bg-[#f7f7f7] border border-gray-200 p-4 flex items-center justify-center relative">
                                                {isImgValid ? (
                                                    <img
                                                        src={currentActiveImg}
                                                        alt={quickViewProduct.name}
                                                        className="w-full h-full object-contain"
                                                    />
                                                ) : (
                                                    <Package className="w-16 h-16 text-gray-300" />
                                                )}
                                                {pImages.length > 1 && (
                                                    <span className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/70 text-white text-[10px]">
                                                        {quickViewActiveImgIdx + 1} / {pImages.length}
                                                    </span>
                                                )}
                                            </div>

                                            {pImages.length > 1 && (
                                                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                                                    {pImages.map((thumb, idx) => (
                                                        <button
                                                            key={idx}
                                                            onClick={() => setQuickViewActiveImgIdx(idx)}
                                                            className={`w-12 h-12 border-2 overflow-hidden p-0.5 shrink-0 cursor-pointer ${quickViewActiveImgIdx === idx ? "border-[#0067B8]" : "border-gray-200 opacity-60 hover:opacity-100"}`}
                                                        >
                                                            <img src={thumb} alt="" className="w-full h-full object-contain" />
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        <div className="md:col-span-7 space-y-3">
                                            <span className="text-[11px] font-semibold text-[#616161] uppercase">
                                                {quickViewProduct.category}
                                            </span>
                                            <h2 className="text-xl font-semibold text-[#1a1a1a] leading-snug">
                                                {quickViewProduct.name}
                                            </h2>

                                            {/* Price */}
                                            <div className="pt-1">
                                                <div className="flex items-baseline gap-1.5">
                                                    <span className={`font-semibold ${extractPriceNumber(quickViewProduct.price_display) > 0 ? "text-2xl text-[#1a1a1a]" : "text-lg text-[#0067B8]"}`}>
                                                        {formatPriceDisplay(quickViewProduct.price_display)}
                                                    </span>
                                                    {extractPriceNumber(quickViewProduct.price_display) > 0 && (
                                                        <span className="text-xs text-[#616161]">
                                                            (Incl. GST)
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-xs font-semibold text-[#107c10] block mt-0.5">
                                                    {quickViewProduct.stock_status}
                                                </span>
                                            </div>

                                            <p className="text-xs text-[#616161] leading-relaxed pt-2 border-t border-gray-200">
                                                {quickViewProduct.description || quickViewProduct.tagline || "No description provided."}
                                            </p>

                                            {/* Action CTAs in Modal */}
                                            <div className="pt-3 border-t border-gray-200 flex flex-wrap gap-2">
                                                {extractPriceNumber(quickViewProduct.price_display) > 0 && (
                                                    <button
                                                        onClick={() => {
                                                            const p = quickViewProduct;
                                                            setQuickViewProduct(null);
                                                            handleOpenBuyNow(p);
                                                        }}
                                                        className="px-5 py-2.5 bg-[#0067B8] hover:bg-[#005da6] text-white text-xs font-semibold rounded-[2px] flex items-center gap-1.5 cursor-pointer"
                                                    >
                                                        Buy Now
                                                    </button>
                                                )}

                                                <button
                                                    onClick={() => {
                                                        const p = quickViewProduct;
                                                        setQuickViewProduct(null);
                                                        handleInquiry(p);
                                                    }}
                                                    className="px-5 py-2.5 bg-white hover:bg-[#f2f2f2] text-[#0067B8] border border-[#0067B8] text-xs font-semibold rounded-[2px] flex items-center gap-1.5 cursor-pointer"
                                                >
                                                    <MessageSquareQuote className="w-4 h-4" /> Request Quote
                                                </button>

                                                {quickViewProduct.pdf_url && (
                                                    <a
                                                        href={quickViewProduct.pdf_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        download
                                                        className="px-4 py-2.5 bg-[#f2f2f2] hover:bg-gray-200 text-[#1a1a1a] text-xs font-semibold rounded-[2px] flex items-center gap-1.5 transition-colors"
                                                    >
                                                        <FileText className="w-4 h-4 text-[#0067B8]" /> Datasheet (PDF)
                                                        <Download className="w-3.5 h-3.5 ml-0.5" />
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Specifications Sheet Table */}
                                    {quickViewProduct.specs && quickViewProduct.specs.length > 0 && (
                                        <div className="border border-gray-200 rounded-lg overflow-hidden">
                                            <div className="bg-[#f2f2f2] px-4 py-2 border-b border-gray-200 font-semibold text-xs text-[#1a1a1a] uppercase">
                                                Technical Specifications
                                            </div>
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-xs">
                                                    <tbody className="divide-y divide-gray-200">
                                                        {quickViewProduct.specs.map((spec, i) => {
                                                            const isKV = spec.includes(":");
                                                            const k = isKV ? spec.split(":")[0].trim() : "Feature";
                                                            const v = isKV ? spec.split(":").slice(1).join(":").trim() : spec;
                                                            return (
                                                                <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-[#f7f7f7]"}>
                                                                    <td className="py-2.5 px-3 sm:px-4 font-semibold text-[#616161] w-[38%] sm:w-1/3 border-r border-gray-200 break-words">{k}</td>
                                                                    <td className="py-2.5 px-3 sm:px-4 text-[#1a1a1a] break-words">{v}</td>
                                                                </tr>
                                                            );
                                                        })}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })()}

                        <div className="p-3.5 bg-[#f2f2f2] border-t border-gray-200 flex items-center justify-end shrink-0">
                            <button
                                onClick={() => setQuickViewProduct(null)}
                                className="px-4 py-1.5 bg-white border border-gray-300 text-[#1a1a1a] text-xs font-semibold rounded-[2px] hover:bg-gray-100 cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* INQUIRY POPUP */}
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
        </section>
    );
}
