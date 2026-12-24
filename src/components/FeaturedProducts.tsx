"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, useMemo } from "react";
import InquiryPopup from "./InquiryPopup";
import {
    Package, Eye, Zap, Truck, ShieldCheck,
    FileText, Download, MessageSquareQuote, ArrowRight,
    Sparkles, X, RefreshCw, ShoppingBag, CheckCircle,
    CheckCircle2, MapPin, CreditCard, Clock, KeyRound, Lock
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
    const [isVisible, setIsVisible] = useState(false);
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



    useEffect(() => {
        fetchProducts();

        const fallbackTimer = setTimeout(() => setIsVisible(true), 600);
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    clearTimeout(fallbackTimer);
                }
            },
            { threshold: 0, rootMargin: "0px 0px -50px 0px" }
        );

        const section = document.getElementById("featured-products");
        if (section) observer.observe(section);

        return () => {
            clearTimeout(fallbackTimer);
            if (section) observer.unobserve(section);
        };
    }, []);

    // Fisher-Yates random shuffle algorithm
    const shuffleArray = <T,>(array: T[]): T[] => {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    };

    const fetchProducts = async () => {
        try {
            const response = await fetch("/api/products", { cache: "no-store" });
            if (response.ok) {
                const data = await response.json();
                const parsedData: Product[] = data.map((p: any) => {
                    const imgs = parseProductImages(p.image_url);
                    return {
                        ...p,
                        images: imgs,
                        primary_image: imgs[0] || "/logo.png",
                        specs: typeof p.specs === "string" ? JSON.parse(p.specs || "[]") : (p.specs || []),
                        is_featured: Boolean(p.is_featured),
                        stock_status: p.stock_status || "In Stock"
                    };
                });
                // Shuffle array on every page load so refreshed page displays new random products
                const shuffled = shuffleArray(parsedData);
                setProducts(shuffled);
            }
        } catch (error) {
            console.error("Error fetching products:", error);
        } finally {
            setLoading(false);
        }
    };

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

    // Filtered list with dynamic random ordering on category switches
    const displayProducts = useMemo(() => {
        let filtered = products;
        if (activeCategory !== "All") {
            filtered = filtered.filter(p => p.category.toLowerCase() === activeCategory.toLowerCase());
        }
        return filtered.slice(0, 8);
    }, [products, activeCategory]);

    return (
        <section id="featured-products" className="py-12 sm:py-20 lg:py-28 bg-white antialiased text-black relative">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-14 space-y-8 sm:space-y-12">
                {/* Surface 2x2 Tiles Centered Header & Segmented Pill Tabs */}
                <div className="text-center space-y-3 sm:space-y-4">
                    <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light text-black tracking-tight">
                        Meet the future of AIDC
                    </h2>
                    <p className="text-sm sm:text-xl font-light text-[#262626] max-w-2xl mx-auto">
                        Industrial barcode printers, scanners, mobile computers &amp; consumables built for business.
                    </p>

                    {/* Segmented Pill Container (Horizontally Swipeable App Filter Rail on Mobile) */}
                    <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-2.5 sm:gap-2 pt-2">
                        <div className="inline-flex max-w-full overflow-x-auto no-scrollbar items-center gap-1 p-1 bg-[#F5F5F7] rounded-full">
                            {categories.map((cat) => (
                                <button
                                    key={cat}
                                    onClick={() => setActiveCategory(cat)}
                                    className={`px-3.5 sm:px-4 py-1.5 min-h-[34px] rounded-full text-xs sm:text-sm font-normal whitespace-nowrap shrink-0 transition-all cursor-pointer ${activeCategory === cat
                                        ? "bg-white text-black font-medium shadow-xs"
                                        : "text-[#424242] hover:text-black"
                                        }`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setProducts((prev) => shuffleArray(prev))}
                                title="Refresh Products"
                                aria-label="Refresh Products"
                                className="p-2.5 min-w-[38px] min-h-[38px] bg-[#F5F5F7] hover:bg-gray-200 active:scale-95 text-black rounded-full transition-all flex items-center justify-center cursor-pointer"
                            >
                                <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                            <Link
                                href="/products"
                                className="px-4 py-1.5 min-h-[38px] text-[#0078D4] hover:underline text-sm font-normal flex items-center gap-0.5 whitespace-nowrap"
                            >
                                Explore all <ChevronRightIcon className="w-4 h-4" />
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Surface 2x2 Flat #F5F5F7 Product Tiles Grid */}
                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="bg-[#F5F5F7] rounded-[16px] sm:rounded-[20px] p-6 sm:p-10 animate-pulse space-y-5 h-[360px] sm:h-[440px]">
                                <div className="h-7 bg-gray-200 rounded w-1/2 mx-auto" />
                                <div className="h-4 bg-gray-200 rounded w-2/3 mx-auto" />
                                <div className="h-44 sm:h-56 bg-white/60 rounded-xl mt-6" />
                            </div>
                        ))}
                    </div>
                ) : displayProducts.length === 0 ? (
                    <div className="bg-[#F5F5F7] rounded-[16px] sm:rounded-[20px] p-10 sm:p-16 text-center">
                        <Package className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <h3 className="text-xl font-light text-black">No featured products in this category</h3>
                        <p className="text-sm text-[#616161] mt-1">Please explore our complete catalog.</p>
                        <Link
                            href="/products"
                            className="mt-5 inline-flex items-center gap-1.5 px-6 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] text-white text-sm font-medium rounded-full"
                        >
                            View Full Store
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
                        {displayProducts.map((product) => {
                            const productImages = product.images && product.images.length > 0
                                ? product.images
                                : parseProductImages(product.image_url);

                            const activeIndex = cardActiveImg[product.id] || 0;
                            const displayImg = productImages[activeIndex] || productImages[0] || "/logo.png";
                            const isImgValid = isValidImageUrl(displayImg);

                            return (
                                <div
                                    key={product.id}
                                    className="bg-[#F5F5F7] rounded-[16px] sm:rounded-[20px] p-5 sm:p-7 lg:p-10 flex flex-col justify-between text-center group overflow-hidden"
                                >
                                    {/* Centered Top Copy (Surface Tile Pattern) */}
                                    <div className="max-w-md mx-auto space-y-2 sm:space-y-2.5">
                                        <span className="block text-[11px] sm:text-xs font-medium uppercase tracking-widest text-[#0078D4]">
                                            {product.category}
                                        </span>
                                        <h3
                                            onClick={() => {
                                                setQuickViewProduct(product);
                                                setQuickViewActiveImgIdx(0);
                                            }}
                                            className="text-xl sm:text-2xl lg:text-[30px] font-light text-black leading-tight hover:text-[#0078D4] cursor-pointer transition-colors"
                                        >
                                            {product.name}
                                        </h3>

                                        <p className="text-xs sm:text-base lg:text-lg font-light text-[#424242] line-clamp-2">
                                            {product.tagline || product.description || "High performance enterprise hardware"}
                                        </p>

                                        {/* Price & Stock */}
                                        <div className="pt-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-sm">
                                            <span className="font-medium text-black">
                                                {formatPriceDisplay(product.price_display)}
                                            </span>
                                            {extractPriceNumber(product.price_display) > 0 && (
                                                <span className="text-xs text-[#616161]">(Incl. GST)</span>
                                            )}
                                            <span className="text-xs text-[#107c10] font-medium">
                                                &bull; {product.stock_status}
                                            </span>
                                        </div>

                                        {/* Minimal Surface Text Links */}
                                        <div className="pt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:gap-5 text-xs sm:text-[15px]">
                                            {extractPriceNumber(product.price_display) > 0 ? (
                                                <button
                                                    onClick={() => handleOpenBuyNow(product)}
                                                    className="text-[#0078D4] hover:underline font-normal inline-flex items-center gap-0.5 cursor-pointer"
                                                >
                                                    <span>Buy now</span>
                                                    <span aria-hidden="true">&rsaquo;</span>
                                                </button>
                                            ) : null}

                                            <button
                                                onClick={() => handleInquiry(product)}
                                                className="text-[#0078D4] hover:underline font-normal inline-flex items-center gap-0.5 cursor-pointer"
                                            >
                                                <span>Request quote</span>
                                                <span aria-hidden="true">&rsaquo;</span>
                                            </button>

                                            <button
                                                onClick={() => {
                                                    setQuickViewProduct(product);
                                                    setQuickViewActiveImgIdx(0);
                                                }}
                                                className="text-[#262626] hover:text-[#0078D4] hover:underline font-normal inline-flex items-center gap-0.5 cursor-pointer"
                                            >
                                                <span>Quick view</span>
                                                <span aria-hidden="true">&rsaquo;</span>
                                            </button>

                                            {product.pdf_url && (
                                                <a
                                                    href={product.pdf_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    download
                                                    className="text-[#616161] hover:text-[#0078D4] hover:underline font-normal inline-flex items-center gap-1"
                                                >
                                                    <FileText className="w-3.5 h-3.5" /> Datasheet
                                                </a>
                                            )}
                                        </div>
                                    </div>

                                    {/* Large Studio Product Image Anchored at Bottom */}
                                    <div
                                        onClick={() => {
                                            setQuickViewProduct(product);
                                            setQuickViewActiveImgIdx(0);
                                        }}
                                        className="relative h-40 sm:h-52 lg:h-64 w-full mt-4 sm:mt-7 flex items-center justify-center cursor-pointer"
                                    >
                                        {isImgValid ? (
                                            <img
                                                src={displayImg}
                                                alt={product.name}
                                                className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-500"
                                            />
                                        ) : (
                                            <Package className="w-16 h-16 text-gray-300" />
                                        )}
                                    </div>

                                    {/* Dots for multi-images */}
                                    {productImages.length > 1 && (
                                        <div className="flex items-center justify-center gap-1.5 mt-4">
                                            {productImages.map((_, idx) => (
                                                <button
                                                    key={idx}
                                                    onMouseEnter={() => setCardActiveImg((prev) => ({ ...prev, [product.id]: idx }))}
                                                    className={`w-2 h-2 rounded-full transition-all cursor-pointer ${activeIndex === idx ? "bg-[#0078D4]" : "bg-gray-300"}`}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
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

function ChevronRightIcon(props: any) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="m9 18 6-6-6-6" />
        </svg>
    );
}
