"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import ProductHeroSlider from "@/components/ProductHeroSlider";
import InquiryPopup from "@/components/InquiryPopup";
import { useState, useEffect, useMemo } from "react";
import {
    Search, X, SlidersHorizontal, ShieldCheck,
    Truck, Package, Eye,
    LayoutGrid, List as ListIcon, Zap,
    FileText, Download,
    ChevronRight,
    MessageSquareQuote, PhoneCall,
} from "lucide-react";

interface Product {
    id: number;
    slug?: string;
    name: string;
    category: string;
    image_url: string;
    images?: string[];
    media_type?: "image" | "video";
    video_url?: string;
    description: string;
    tagline?: string;
    price_display?: string;
    specs?: string[];
    is_featured: boolean;
    stock_status?: "In Stock" | "Low Stock" | "Out of Stock" | string;
    pdf_url?: string;
}

const CATEGORY_OPTIONS = ["All", "Printers", "Scanners", "Mobility", "Software", "Consumables", "Accessories"];

// Helper to safely extract primary image URL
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

// Check if string is a valid URL or local path
const isValidImageUrl = (url?: string): boolean => {
    if (!url) return false;
    return url.startsWith("http://") || url.startsWith("https://") || url.startsWith("/");
};

export default function FlipkartProductsStorefront() {
    const router = useRouter();
    const [products, setProducts] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Filters
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [stockFilter, setStockFilter] = useState("All");
    const [featuredOnly, setFeaturedOnly] = useState(false);
    const [hasPdfOnly, setHasPdfOnly] = useState(false);
    const [sortBy, setSortBy] = useState<"relevance" | "popular" | "price_low" | "price_high" | "newest">("relevance");
    const [viewMode, setViewMode] = useState<"list" | "grid">("list");

    // Active Card Image hover index: { [productId]: number }
    const [cardActiveImg, setCardActiveImg] = useState<{ [key: number]: number }>({});

    // 1. Inquiry Popup Modal State (Untouched & intact)
    const [isPopupOpen, setIsPopupOpen] = useState(false);
    const [inquiryProduct, setInquiryProduct] = useState<{
        name: string;
        category: string;
        image: string;
        description: string;
        specs: string[];
    } | null>(null);

    // 2. Quick View Modal State
    const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
    const [quickViewActiveImgIdx, setQuickViewActiveImgIdx] = useState(0);

    // Fetch Products from MySQL Database
    useEffect(() => {
        let active = true;

        const loadProducts = async () => {
            try {
                const res = await fetch("/api/products");
                if (!res.ok) throw new Error("Failed to fetch");
                const data = await res.json();
                const productsList = (data.products || data || []) as Array<
                    Product & { specs?: string | string[] }
                >;
                const parsedData: Product[] = productsList.map((p) => {
                    const imgs = parseProductImages(p.image_url);
                    return {
                        ...p,
                        images: imgs,
                        specs:
                            typeof p.specs === "string"
                                ? (JSON.parse(p.specs || "[]") as string[])
                                : (p.specs || []),
                        is_featured: Boolean(p.is_featured),
                        stock_status: p.stock_status || "In Stock",
                    };
                });
                if (active) setProducts(parsedData);
            } catch (err) {
                console.error("Failed to load products:", err);
            } finally {
                if (active) setIsLoading(false);
            }
        };

        void loadProducts();
        return () => {
            active = false;
        };
    }, []);

    // Extract numeric price for calculations and sorting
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


    // Category list with accurate counts
    const categoryList = useMemo(() => {
        const set = new Set(["All", ...CATEGORY_OPTIONS, ...products.map((p) => p.category)]);
        return Array.from(set).filter(Boolean);
    }, [products]);

    // Filter and sort products
    const filteredProducts = useMemo(() => {
        return products
            .filter((p) => {
                const query = searchQuery.toLowerCase().trim();
                const matchSearch =
                    !query ||
                    p.name.toLowerCase().includes(query) ||
                    p.category.toLowerCase().includes(query) ||
                    (p.description && p.description.toLowerCase().includes(query)) ||
                    (p.tagline && p.tagline.toLowerCase().includes(query)) ||
                    (p.specs && p.specs.some((s) => s.toLowerCase().includes(query)));

                const matchCategory =
                    selectedCategory === "All" || p.category.toLowerCase() === selectedCategory.toLowerCase();

                const matchStock =
                    stockFilter === "All" || p.stock_status?.toLowerCase() === stockFilter.toLowerCase();

                const matchFeatured = !featuredOnly || p.is_featured;
                const matchPdf = !hasPdfOnly || Boolean(p.pdf_url);

                return matchSearch && matchCategory && matchStock && matchFeatured && matchPdf;
            })
            .sort((a, b) => {
                if (sortBy === "popular" || sortBy === "relevance") {
                    return (b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0);
                }
                if (sortBy === "price_low") {
                    return extractPriceNumber(a.price_display) - extractPriceNumber(b.price_display);
                }
                if (sortBy === "price_high") {
                    return extractPriceNumber(b.price_display) - extractPriceNumber(a.price_display);
                }
                if (sortBy === "newest") {
                    return (b.id || 0) - (a.id || 0);
                }
                return 0;
            });
    }, [products, searchQuery, selectedCategory, stockFilter, featuredOnly, hasPdfOnly, sortBy]);

    const resetFilters = () => {
        setSearchQuery("");
        setSelectedCategory("All");
        setStockFilter("All");
        setFeaturedOnly(false);
        setHasPdfOnly(false);
        setSortBy("relevance");
    };

    // Open Inquiry Popup (Existing functionality untouched)
    const handleOpenInquiry = (product: Product) => {
        const imgs = product.images && product.images.length > 0 ? product.images : parseProductImages(product.image_url);
        setInquiryProduct({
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

    return (
        <div className="bg-[#F9F7F1] min-h-screen font-sans text-[#1a1a1a] antialiased selection:bg-[#0078D4] selection:text-white">
            {/* ENTERPRISE HERO & BREADCRUMB HEADER */}
            <section className="relative overflow-hidden bg-[#04163b] text-white border-b border-white/10">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,rgba(0,120,212,0.34),transparent_55%)]" />
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_90%,rgba(56,189,248,0.12),transparent_50%)]" />

                <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 py-6 sm:py-8 space-y-5">
                    {/* Top Breadcrumb + Trust Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-1.5 text-white/75">
                            <Link href="/" className="hover:text-white transition-colors">Home</Link>
                            <ChevronRight className="w-3.5 h-3.5 text-white/45" />
                            <span>Enterprise Hardware</span>
                            <ChevronRight className="w-3.5 h-3.5 text-white/45" />
                            <span className="font-semibold text-[#38bdf8]">
                                {selectedCategory === "All" ? "All Products" : selectedCategory}
                            </span>
                        </div>

                        <div className="flex items-center gap-3 sm:gap-4 font-medium">
                            <span className="hidden md:flex items-center gap-1.5 text-white/80">
                                <ShieldCheck className="w-4 h-4 text-[#38bdf8]" /> 100% Genuine OEM Hardware
                            </span>
                            <span className="hidden lg:flex items-center gap-1.5 text-white/80">
                                <Zap className="w-4 h-4 text-[#38bdf8]" /> PAN-India Dispatch &amp; AMC
                            </span>
                            <Link
                                href="/track-order"
                                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 px-3.5 py-1.5 text-[11px] font-semibold text-white transition-colors"
                            >
                                <Truck className="w-3.5 h-3.5 text-[#38bdf8]" /> Track Order
                            </Link>
                        </div>
                    </div>

                    {/* Title & Search Bar */}
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
                        <div className="max-w-2xl space-y-2">
                            <span className="inline-block text-[11px] font-semibold uppercase tracking-widest text-[#38bdf8]">
                                Enterprise AIDC &amp; IT Hardware
                            </span>
                            <h1 className="text-2xl sm:text-4xl lg:text-[2.65rem] font-light text-white tracking-tight leading-tight">
                                {selectedCategory === "All" ? "Industrial Hardware & Barcode Catalog" : `${selectedCategory} Catalog`}
                            </h1>
                            <p className="text-xs sm:text-sm text-white/75">
                                Showing <span className="font-semibold text-white">{filteredProducts.length}</span> of{" "}
                                <span className="font-semibold text-white">{products.length}</span> enterprise devices available for instant quote &amp; dispatch.
                            </p>
                        </div>

                        <div className="relative w-full lg:max-w-md">
                            <Search className="w-4 h-4 text-white/60 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                placeholder="Search products, brands, model (e.g. ZT411, Thermal Printer)..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-10 py-2.5 rounded-full bg-white/10 border border-white/20 text-sm text-white placeholder:text-white/55 focus:bg-white/15 focus:border-[#38bdf8] focus:ring-2 focus:ring-[#38bdf8]/30 outline-none transition-all"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery("")}
                                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/60 hover:text-white cursor-pointer"
                                    aria-label="Clear search"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* HERO SLIDER (FEATURED PRODUCTS) */}
            {products.some((p) => p.is_featured) && (
                <section className="bg-white border-b border-gray-200/80">
                    <ProductHeroSlider products={products.filter((p) => p.is_featured)} />
                </section>
            )}

            {/* MAIN CATALOG CONTAINER */}
            <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 py-6 sm:py-8 space-y-5">
                {/* Mobile Horizontal Category Pills */}
                <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {categoryList.map((cat) => {
                        const isSelected = selectedCategory.toLowerCase() === cat.toLowerCase();
                        return (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setSelectedCategory(cat)}
                                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                                    isSelected
                                        ? "bg-[#0078D4] text-white shadow-xs"
                                        : "bg-white text-[#262626] border border-gray-200/80 hover:border-[#0078D4]/40"
                                }`}
                            >
                                {cat}
                            </button>
                        );
                    })}
                </div>

                {/* TWO-COLUMN FLUENT CATALOG LAYOUT */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* LEFT SIDEBAR: FILTER PANEL */}
                    <aside className="lg:col-span-3 bg-white rounded-2xl border border-gray-200/80 shadow-xs divide-y divide-gray-200/80 overflow-hidden">
                        {/* Filter Title */}
                        <div className="p-4 flex items-center justify-between">
                            <span className="font-semibold text-xs text-[#1a1a1a] uppercase tracking-wider flex items-center gap-2">
                                <SlidersHorizontal className="w-4 h-4 text-[#0078D4]" /> Filters
                            </span>
                            {(searchQuery || selectedCategory !== "All" || stockFilter !== "All" || featuredOnly || hasPdfOnly) && (
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="text-xs font-semibold text-[#0078D4] hover:underline cursor-pointer"
                                >
                                    Clear all
                                </button>
                            )}
                        </div>

                        {/* Category Filter */}
                        <div className="p-4 space-y-2.5">
                            <span className="text-[11px] font-semibold text-[#616161] uppercase tracking-wider block">
                                Categories
                            </span>
                            <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
                                {categoryList.map((cat) => {
                                    const count = cat === "All"
                                        ? products.length
                                        : products.filter((p) => p.category.toLowerCase() === cat.toLowerCase()).length;
                                    const isSelected = selectedCategory.toLowerCase() === cat.toLowerCase();

                                    return (
                                        <button
                                            key={cat}
                                            type="button"
                                            onClick={() => setSelectedCategory(cat)}
                                            className={`w-full flex items-center justify-between text-xs py-2 px-3 rounded-xl transition-colors text-left cursor-pointer ${
                                                isSelected
                                                    ? "bg-[#0078D4]/10 text-[#0078D4] font-semibold"
                                                    : "text-[#262626] hover:bg-[#F5F5F7] font-medium"
                                            }`}
                                        >
                                            <span className="truncate">{cat}</span>
                                            <span className={`text-[11px] tabular-nums ${isSelected ? "text-[#0078D4]" : "text-[#616161]"}`}>
                                                ({count})
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Availability Filter */}
                        <div className="p-4 space-y-2.5">
                            <span className="text-[11px] font-semibold text-[#616161] uppercase tracking-wider block">
                                Availability
                            </span>
                            <div className="space-y-2">
                                {["All", "In Stock", "Low Stock"].map((status) => (
                                    <label
                                        key={status}
                                        className="flex items-center gap-2.5 text-xs text-[#262626] cursor-pointer font-medium hover:text-[#1a1a1a]"
                                    >
                                        <input
                                            type="radio"
                                            name="storeStockFilter"
                                            checked={stockFilter === status}
                                            onChange={() => setStockFilter(status)}
                                            className="w-3.5 h-3.5 accent-[#0078D4]"
                                        />
                                        <span>{status === "All" ? "All Availability" : status}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {/* Special Badges & Documents */}
                        <div className="p-4 space-y-2.5">
                            <span className="text-[11px] font-semibold text-[#616161] uppercase tracking-wider block">
                                Options
                            </span>
                            <div className="space-y-2.5">
                                <label className="flex items-center gap-2.5 text-xs text-[#262626] cursor-pointer font-medium">
                                    <input
                                        type="checkbox"
                                        checked={featuredOnly}
                                        onChange={(e) => setFeaturedOnly(e.target.checked)}
                                        className="w-4 h-4 rounded accent-[#0078D4]"
                                    />
                                    <div className="flex items-center gap-1.5">
                                        <span className="bg-[#04163b] text-[#38bdf8] text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full">
                                            Featured
                                        </span>
                                        <span>Top Enterprise Picks</span>
                                    </div>
                                </label>

                                <label className="flex items-center gap-2.5 text-xs text-[#262626] cursor-pointer font-medium">
                                    <input
                                        type="checkbox"
                                        checked={hasPdfOnly}
                                        onChange={(e) => setHasPdfOnly(e.target.checked)}
                                        className="w-4 h-4 rounded accent-[#0078D4]"
                                    />
                                    <div className="flex items-center gap-1.5">
                                        <FileText className="w-3.5 h-3.5 text-[#0078D4]" />
                                        <span>Technical Datasheet PDF</span>
                                    </div>
                                </label>
                            </div>
                        </div>

                        {/* Customer Support & Inquiry Banner */}
                        <div className="p-4 bg-[#04163b] text-white text-xs space-y-2.5">
                            <span className="font-semibold text-white flex items-center gap-1.5">
                                <PhoneCall className="w-4 h-4 text-[#38bdf8]" /> Need Bulk Pricing?
                            </span>
                            <p className="text-[11px] text-white/75 leading-relaxed">
                                Get special OEM &amp; corporate pricing with dedicated account management and AMC support.
                            </p>
                            <Link
                                href="/contact"
                                className="block w-full text-center py-2 bg-[#0078D4] hover:bg-[#106ebe] text-white font-medium rounded-full text-xs transition-colors"
                            >
                                Contact Sales Team
                            </Link>
                        </div>
                    </aside>

                    {/* RIGHT MAIN PRODUCTS CATALOG */}
                    <div className="lg:col-span-9 space-y-4">
                        {/* SORT BAR & VIEW SWITCHER */}
                        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs px-4 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto text-xs pb-1 sm:pb-0 w-full sm:w-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                                <span className="font-semibold text-[#1a1a1a] whitespace-nowrap">Sort By:</span>
                                {(
                                    [
                                        { id: "relevance", label: "Relevance" },
                                        { id: "popular", label: "Popularity" },
                                        { id: "price_low", label: "Price: Low to High" },
                                        { id: "price_high", label: "Price: High to Low" },
                                        { id: "newest", label: "Newest" },
                                    ] as const
                                ).map((tab) => (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setSortBy(tab.id)}
                                        className={`pb-1 px-1 whitespace-nowrap font-medium transition-all border-b-2 cursor-pointer ${
                                            sortBy === tab.id
                                                ? "text-[#0078D4] border-[#0078D4] font-semibold"
                                                : "text-[#616161] border-transparent hover:text-[#1a1a1a]"
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>

                            {/* View Switcher: List vs Grid */}
                            <div className="flex items-center gap-1 bg-[#F5F5F7] p-1 rounded-full border border-gray-200/80 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setViewMode("list")}
                                    title="List View"
                                    className={`p-1.5 rounded-full transition-all cursor-pointer ${viewMode === "list" ? "bg-white text-[#0078D4] shadow-xs" : "text-[#616161] hover:text-[#1a1a1a]"}`}
                                >
                                    <ListIcon className="w-4 h-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewMode("grid")}
                                    title="Grid View"
                                    className={`p-1.5 rounded-full transition-all cursor-pointer ${viewMode === "grid" ? "bg-white text-[#0078D4] shadow-xs" : "text-[#616161] hover:text-[#1a1a1a]"}`}
                                >
                                    <LayoutGrid className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {/* PRODUCT LISTINGS */}
                        {isLoading ? (
                            <div className="bg-white rounded-2xl p-16 border border-gray-200/80 text-center shadow-xs">
                                <div className="w-10 h-10 border-3 border-[#0078D4] border-t-transparent rounded-full animate-spin mx-auto"></div>
                                <p className="text-[#616161] text-sm font-medium mt-3">Loading hardware catalog...</p>
                            </div>
                        ) : filteredProducts.length === 0 ? (
                            <div className="bg-white rounded-2xl p-16 border border-gray-200/80 text-center shadow-xs">
                                <Package className="w-14 h-14 text-gray-300 mx-auto mb-2" />
                                <h3 className="text-base font-semibold text-[#1a1a1a]">No products match your search</h3>
                                <p className="text-xs text-[#616161] mt-1">Try searching with different keywords or reset your filters.</p>
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="mt-4 px-5 py-2 bg-[#0078D4] hover:bg-[#106ebe] text-white text-xs font-medium rounded-full cursor-pointer transition-colors"
                                >
                                    Reset All Filters
                                </button>
                            </div>
                        ) : viewMode === "list" ? (
                            /* ========================================================================= */
                            /* FLUENT HORIZONTAL LIST ROW                                                */
                            /* ========================================================================= */
                            <div className="space-y-3.5">
                                {filteredProducts.map((product) => {
                                    const productImages = product.images && product.images.length > 0
                                        ? product.images
                                        : parseProductImages(product.image_url);

                                    const activeIndex = cardActiveImg[product.id] || 0;
                                    const displayImg = productImages[activeIndex] || productImages[0] || "/logo.png";
                                    const isImgValid = isValidImageUrl(displayImg);

                                    return (
                                        <div
                                            key={product.id}
                                            className="bg-white rounded-2xl border border-gray-200/80 p-4 sm:p-5 hover:border-[#0078D4]/40 hover:shadow-md transition-all duration-200 flex flex-col md:flex-row gap-5 items-start relative group"
                                        >
                                            {/* Column 1: Image Gallery & Thumbnails */}
                                            <div className="w-full md:w-56 shrink-0 flex flex-col items-center">
                                                <div
                                                    onClick={() => {
                                                        setQuickViewProduct(product);
                                                        setQuickViewActiveImgIdx(0);
                                                    }}
                                                    className="w-full h-48 bg-[#F5F5F7]/60 rounded-xl flex items-center justify-center p-3 relative overflow-hidden border border-gray-200/60 cursor-pointer"
                                                >
                                                    {isImgValid ? (
                                                        <img
                                                            src={displayImg}
                                                            alt={product.name}
                                                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                                                        />
                                                    ) : (
                                                        <Package className="w-16 h-16 text-gray-300" />
                                                    )}

                                                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 bg-white/95 text-[#262626] border border-gray-200/80 text-[10px] font-semibold rounded-full uppercase">
                                                        {product.category}
                                                    </span>
                                                </div>

                                                {/* Multiple Thumbnail switcher */}
                                                {productImages.length > 1 && (
                                                    <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto max-w-full pb-1">
                                                        {productImages.map((thumb, idx) => (
                                                            <button
                                                                key={idx}
                                                                type="button"
                                                                onMouseEnter={() => setCardActiveImg((prev) => ({ ...prev, [product.id]: idx }))}
                                                                onClick={() => setCardActiveImg((prev) => ({ ...prev, [product.id]: idx }))}
                                                                className={`w-8 h-8 rounded-lg border overflow-hidden p-0.5 shrink-0 transition-all cursor-pointer ${activeIndex === idx ? "border-[#0078D4] ring-1 ring-[#0078D4]" : "border-gray-200 opacity-60 hover:opacity-100"}`}
                                                            >
                                                                <img src={thumb} alt="" className="w-full h-full object-contain" />
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Column 2: Product Title & Specs */}
                                            <div className="flex-1 space-y-2 min-w-0">
                                                <h3
                                                    onClick={() => {
                                                        setQuickViewProduct(product);
                                                        setQuickViewActiveImgIdx(0);
                                                    }}
                                                    className="font-semibold text-[#1a1a1a] text-base md:text-lg hover:text-[#0078D4] cursor-pointer transition-colors leading-snug"
                                                >
                                                    {product.name}
                                                </h3>

                                                {product.is_featured && (
                                                    <div className="flex items-center">
                                                        <span className="inline-flex items-center gap-1 bg-[#04163b] text-[#38bdf8] text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                                                            <Zap className="w-3 h-3" /> VIROS Featured
                                                        </span>
                                                    </div>
                                                )}

                                                {product.tagline && (
                                                    <p className="text-xs font-medium text-[#616161]">
                                                        {product.tagline}
                                                    </p>
                                                )}

                                                <ul className="text-xs text-[#424242] space-y-1.5 pt-1">
                                                    {product.specs && product.specs.length > 0 ? (
                                                        product.specs.slice(0, 4).map((spec, i) => (
                                                            <li key={i} className="flex items-center gap-2">
                                                                <span className="w-1.5 h-1.5 rounded-full bg-[#0078D4] shrink-0"></span>
                                                                <span className="line-clamp-1">{spec}</span>
                                                            </li>
                                                        ))
                                                    ) : (
                                                        <li className="text-[#616161]">
                                                            {product.description ? product.description.slice(0, 120) + "..." : "Standard industrial specifications apply."}
                                                        </li>
                                                    )}
                                                </ul>
                                            </div>

                                            {/* Column 3: Price, Stock, Buy Now & Quote CTAs */}
                                            <div className="w-full md:w-60 shrink-0 md:text-right flex flex-col justify-between h-full pt-3 md:pt-0 border-t md:border-t-0 border-gray-100 space-y-3">
                                                <div>
                                                    <div className="flex md:flex-col items-baseline md:items-end gap-2 md:gap-0.5">
                                                        <div className="flex items-baseline gap-1.5">
                                                            <span className={`font-semibold tracking-tight ${extractPriceNumber(product.price_display) > 0 ? "text-2xl text-[#1a1a1a]" : "text-lg text-[#0078D4]"}`}>
                                                                {formatPriceDisplay(product.price_display)}
                                                            </span>
                                                            {extractPriceNumber(product.price_display) > 0 && (
                                                                <span className="text-[11px] text-[#616161] font-medium whitespace-nowrap">
                                                                    (Incl. GST)
                                                                </span>
                                                            )}
                                                        </div>
                                                        {extractPriceNumber(product.price_display) > 0 && (
                                                            <div className="flex items-center gap-2 text-xs">
                                                                <span className="text-gray-400 line-through">
                                                                    ₹{Number(((extractPriceNumber(product.price_display) || 14000) * 1.3).toFixed(0)).toLocaleString("en-IN")}
                                                                </span>
                                                                <span className="text-emerald-700 font-semibold">25% off</span>
                                                            </div>
                                                        )}
                                                    </div>

                                                    <p className="text-[11px] text-[#616161] mt-1 flex items-center md:justify-end gap-1">
                                                        <Truck className="w-3.5 h-3.5 text-[#0078D4]" /> Delivery in 2–3 Days
                                                    </p>

                                                    <div className="mt-2 flex items-center md:justify-end">
                                                        {product.stock_status === "In Stock" ? (
                                                            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/80">
                                                                ● In Stock
                                                            </span>
                                                        ) : product.stock_status === "Low Stock" ? (
                                                            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200/80">
                                                                ● Low Stock
                                                            </span>
                                                        ) : (
                                                            <span className="text-[11px] font-semibold text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200/80">
                                                                ● Out of Stock
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Action Buttons: Buy Now + Quote + PDF */}
                                                <div className="space-y-2 pt-1">
                                                    {extractPriceNumber(product.price_display) > 0 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleOpenBuyNow(product)}
                                                            className="w-full py-2 bg-[#04163b] hover:bg-[#0078D4] text-white font-medium text-xs rounded-full shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                                                        >
                                                            <Zap className="w-3.5 h-3.5" /> Buy Now
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenInquiry(product)}
                                                        className="w-full py-2 bg-[#0078D4] hover:bg-[#106ebe] text-white font-medium text-xs rounded-full shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                                                    >
                                                        <MessageSquareQuote className="w-3.5 h-3.5" /> Get Quote / Inquiry
                                                    </button>

                                                    <div className="flex items-center gap-1.5">
                                                        {product.pdf_url && (
                                                            <a
                                                                href={product.pdf_url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                download
                                                                className="flex-1 py-1.5 bg-[#F5F5F7] hover:bg-gray-200/70 text-[#262626] text-[11px] font-medium rounded-full border border-gray-200/80 flex items-center justify-center gap-1 transition-colors"
                                                            >
                                                                <FileText className="w-3.5 h-3.5 text-[#0078D4]" /> PDF
                                                            </a>
                                                        )}

                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setQuickViewProduct(product);
                                                                setQuickViewActiveImgIdx(0);
                                                            }}
                                                            className="flex-1 py-1.5 bg-[#F5F5F7] hover:bg-gray-200/70 text-[#262626] text-[11px] font-medium rounded-full border border-gray-200/80 flex items-center justify-center gap-1 transition-colors cursor-pointer"
                                                        >
                                                            <Eye className="w-3.5 h-3.5 text-[#0078D4]" /> Quick View
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            /* ========================================================================= */
                            /* FLUENT GRID VIEW (3-COLUMN ENTERPRISE CARD VIEW)                          */
                            /* ========================================================================= */
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                {filteredProducts.map((product) => {
                                    const productImages = product.images && product.images.length > 0
                                        ? product.images
                                        : parseProductImages(product.image_url);

                                    const activeIndex = cardActiveImg[product.id] || 0;
                                    const displayImg = productImages[activeIndex] || productImages[0] || "/logo.png";
                                    const isImgValid = isValidImageUrl(displayImg);

                                    return (
                                        <div
                                            key={product.id}
                                            className="bg-white rounded-2xl border border-gray-200/80 p-4 hover:border-[#0078D4]/40 hover:shadow-md transition-all duration-200 flex flex-col justify-between group relative"
                                        >
                                            <div>
                                                <div
                                                    onClick={() => {
                                                        setQuickViewProduct(product);
                                                        setQuickViewActiveImgIdx(0);
                                                    }}
                                                    className="relative aspect-square w-full bg-[#F5F5F7]/60 rounded-xl flex items-center justify-center p-3 border border-gray-200/60 overflow-hidden cursor-pointer"
                                                >
                                                    {isImgValid ? (
                                                        <img
                                                            src={displayImg}
                                                            alt={product.name}
                                                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                                                        />
                                                    ) : (
                                                        <Package className="w-16 h-16 text-gray-300" />
                                                    )}

                                                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
                                                        <span className="px-2.5 py-0.5 bg-white/95 text-[#262626] border border-gray-200/80 text-[10px] font-semibold rounded-full uppercase">
                                                            {product.category}
                                                        </span>
                                                        {product.is_featured && (
                                                            <span className="bg-[#04163b] text-[#38bdf8] text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full shadow-xs">
                                                                Featured
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                {productImages.length > 1 && (
                                                    <div className="flex items-center justify-center gap-1.5 mt-2.5">
                                                        {productImages.map((_, idx) => (
                                                            <button
                                                                key={idx}
                                                                type="button"
                                                                onMouseEnter={() => setCardActiveImg((prev) => ({ ...prev, [product.id]: idx }))}
                                                                className={`w-2 h-2 rounded-full transition-all cursor-pointer ${activeIndex === idx ? "bg-[#0078D4] scale-125" : "bg-gray-300"}`}
                                                            />
                                                        ))}
                                                    </div>
                                                )}

                                                <div className="mt-3 space-y-1">
                                                    <h4
                                                        onClick={() => {
                                                            setQuickViewProduct(product);
                                                            setQuickViewActiveImgIdx(0);
                                                        }}
                                                        className="font-semibold text-[#1a1a1a] text-sm line-clamp-1 hover:text-[#0078D4] cursor-pointer transition-colors"
                                                    >
                                                        {product.name}
                                                    </h4>

                                                    <p className="text-[11px] text-[#616161] line-clamp-1">
                                                        {product.tagline || product.description || "Enterprise-grade hardware"}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="mt-3 pt-3 border-t border-gray-100 space-y-2.5">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-baseline gap-1">
                                                        <span className={`font-semibold ${extractPriceNumber(product.price_display) > 0 ? "text-base text-[#1a1a1a]" : "text-sm text-[#0078D4]"}`}>
                                                            {formatPriceDisplay(product.price_display)}
                                                        </span>
                                                        {extractPriceNumber(product.price_display) > 0 && (
                                                            <span className="text-[10px] text-[#616161] font-medium whitespace-nowrap">
                                                                (Incl. GST)
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className="text-[10px] text-emerald-700 font-semibold">
                                                        {product.stock_status}
                                                    </span>
                                                </div>

                                                {extractPriceNumber(product.price_display) > 0 ? (
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleOpenBuyNow(product)}
                                                            className="py-2 bg-[#04163b] hover:bg-[#0078D4] text-white font-medium text-xs rounded-full shadow-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                                                        >
                                                            <Zap className="w-3 h-3" /> Buy Now
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleOpenInquiry(product)}
                                                            className="py-2 bg-[#0078D4] hover:bg-[#106ebe] text-white font-medium text-xs rounded-full shadow-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                                                        >
                                                            <MessageSquareQuote className="w-3 h-3" /> Quote
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenInquiry(product)}
                                                        className="w-full py-2 bg-[#0078D4] hover:bg-[#106ebe] text-white font-medium text-xs rounded-full shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                                                    >
                                                        <MessageSquareQuote className="w-3.5 h-3.5" /> Get Quote / Inquiry
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ========================================================================= */}
            {/* FLUENT QUICK VIEW MODAL                                                   */}
            {/* ========================================================================= */}
            {quickViewProduct && (
                <div className="fixed inset-0 bg-[#04163b]/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto font-sans">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-gray-200/80 animate-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
                        <div className="px-5 py-3.5 bg-[#04163b] text-white flex items-center justify-between shrink-0">
                            <span className="text-xs font-semibold uppercase tracking-wider flex items-center gap-2 text-[#38bdf8]">
                                <Eye className="w-4 h-4" /> Product Specifications &amp; Overview
                            </span>
                            <button
                                type="button"
                                onClick={() => setQuickViewProduct(null)}
                                className="p-1.5 rounded-full text-white/75 hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {(() => {
                            const pImages = quickViewProduct.images && quickViewProduct.images.length > 0
                                ? quickViewProduct.images
                                : parseProductImages(quickViewProduct.image_url);
                            const currentActiveImg = pImages[quickViewActiveImgIdx] || pImages[0] || "/logo.png";
                            const isImgValid = isValidImageUrl(currentActiveImg);

                            return (
                                <div className="p-6 overflow-y-auto space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                                        <div className="md:col-span-5 space-y-3">
                                            <div className="aspect-square bg-[#F5F5F7]/60 rounded-xl border border-gray-200/80 p-4 flex items-center justify-center relative group">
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
                                                    <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 bg-[#04163b]/80 text-white text-[10px] font-medium rounded-full">
                                                        {quickViewActiveImgIdx + 1} / {pImages.length}
                                                    </span>
                                                )}
                                            </div>

                                            {pImages.length > 1 && (
                                                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                                                    {pImages.map((thumb, idx) => (
                                                        <button
                                                            key={idx}
                                                            type="button"
                                                            onClick={() => setQuickViewActiveImgIdx(idx)}
                                                            className={`w-12 h-12 rounded-lg border-2 overflow-hidden p-0.5 shrink-0 cursor-pointer ${quickViewActiveImgIdx === idx ? "border-[#0078D4]" : "border-gray-200 opacity-60 hover:opacity-100"}`}
                                                        >
                                                            <img src={thumb} alt="" className="w-full h-full object-contain" />
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        <div className="md:col-span-7 space-y-3">
                                            <span className="inline-block rounded-full bg-[#F5F5F7] border border-gray-200/80 px-2.5 py-0.5 text-[10px] font-semibold text-[#616161] uppercase tracking-wider">
                                                {quickViewProduct.category}
                                            </span>
                                            <h2 className="text-xl font-semibold text-[#1a1a1a] leading-snug">
                                                {quickViewProduct.name}
                                            </h2>

                                            {quickViewProduct.is_featured && (
                                                <div className="flex items-center">
                                                    <span className="bg-[#04163b] text-[#38bdf8] text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                                                        VIROS Featured
                                                    </span>
                                                </div>
                                            )}

                                            {/* Price */}
                                            <div className="pt-1">
                                                <div className="flex items-baseline gap-1.5">
                                                    <span className={`font-semibold ${extractPriceNumber(quickViewProduct.price_display) > 0 ? "text-2xl text-[#1a1a1a]" : "text-xl text-[#0078D4]"}`}>
                                                        {formatPriceDisplay(quickViewProduct.price_display)}
                                                    </span>
                                                    {extractPriceNumber(quickViewProduct.price_display) > 0 && (
                                                        <span className="text-xs text-[#616161] font-medium">
                                                            (Incl. GST)
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-xs font-semibold text-emerald-700 block mt-0.5">
                                                    {quickViewProduct.stock_status}
                                                </span>
                                            </div>

                                            <p className="text-xs text-[#424242] leading-relaxed pt-2 border-t border-gray-100">
                                                {quickViewProduct.description || quickViewProduct.tagline || "No description provided."}
                                            </p>

                                            {/* Action CTAs in Modal */}
                                            <div className="pt-3 border-t border-gray-100 flex flex-wrap gap-2">
                                                {extractPriceNumber(quickViewProduct.price_display) > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const p = quickViewProduct;
                                                            setQuickViewProduct(null);
                                                            handleOpenBuyNow(p);
                                                        }}
                                                        className="px-5 py-2.5 bg-[#04163b] hover:bg-[#0078D4] text-white text-xs font-medium rounded-full shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                                                    >
                                                        <Zap className="w-3.5 h-3.5" /> Buy Now
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const p = quickViewProduct;
                                                        setQuickViewProduct(null);
                                                        handleOpenInquiry(p);
                                                    }}
                                                    className="px-5 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] text-white text-xs font-medium rounded-full shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                                                >
                                                    <MessageSquareQuote className="w-4 h-4" /> Get Quote / Inquiry
                                                </button>

                                                {quickViewProduct.pdf_url && (
                                                    <a
                                                        href={quickViewProduct.pdf_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        download
                                                        className="px-4 py-2.5 bg-[#F5F5F7] hover:bg-gray-200/70 text-[#262626] border border-gray-200/80 text-xs font-medium rounded-full flex items-center gap-1.5 transition-colors"
                                                    >
                                                        <FileText className="w-4 h-4 text-[#0078D4]" /> Datasheet (PDF)
                                                        <Download className="w-3.5 h-3.5 ml-0.5" />
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Specifications Sheet Table */}
                                    {quickViewProduct.specs && quickViewProduct.specs.length > 0 && (
                                        <div className="border border-gray-200/80 rounded-xl overflow-hidden">
                                            <div className="bg-[#F5F5F7] px-4 py-2.5 border-b border-gray-200/80 font-semibold text-xs text-[#1a1a1a] uppercase tracking-wider">
                                                Technical Specifications
                                            </div>
                                            <table className="w-full text-xs">
                                                <tbody className="divide-y divide-gray-200/70">
                                                    {quickViewProduct.specs.map((spec, i) => {
                                                        const isKV = spec.includes(":");
                                                        const k = isKV ? spec.split(":")[0].trim() : "Feature";
                                                        const v = isKV ? spec.split(":").slice(1).join(":").trim() : spec;
                                                        return (
                                                            <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-[#F5F5F7]/50"}>
                                                                <td className="py-2.5 px-4 font-semibold text-[#616161] w-1/3 border-r border-gray-200/70">{k}</td>
                                                                <td className="py-2.5 px-4 text-[#1a1a1a] font-medium">{v}</td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            );
                        })()}

                        <div className="px-5 py-3 bg-[#F5F5F7] border-t border-gray-200/80 flex items-center justify-end shrink-0">
                            <button
                                type="button"
                                onClick={() => setQuickViewProduct(null)}
                                className="px-4 py-1.5 bg-white border border-gray-200/80 text-[#262626] text-xs font-medium rounded-full hover:bg-gray-100 cursor-pointer transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ========================================================================= */}
            {/* EXISTING INQUIRY POPUP (KEPT 100% INTACT AS REQUESTED)                   */}
            {/* ========================================================================= */}
            {inquiryProduct && (
                <InquiryPopup
                    isOpen={isPopupOpen}
                    onClose={() => setIsPopupOpen(false)}
                    productName={inquiryProduct.name}
                    productCategory={inquiryProduct.category}
                    productImage={inquiryProduct.image}
                    productDescription={inquiryProduct.description}
                    productSpecs={inquiryProduct.specs}
                />
            )}
        </div>
    );
}
