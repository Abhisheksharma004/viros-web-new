"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
    ShoppingBag, ShieldCheck, Truck, CheckCircle2,
    Lock, ArrowLeft, KeyRound, Clock, AlertCircle,
    Phone, MapPin, CreditCard,
    Check, Zap, RefreshCw, ChevronRight, FileText,
    QrCode, Copy, Smartphone
} from "lucide-react";

interface ProductItem {
    id: number | string;
    name: string;
    category?: string;
    price_display?: string;
    image_url?: string;
    images?: string[];
    description?: string;
    stock_status?: string;
}

function extractPriceNumber(priceDisplay?: string): number {
    if (!priceDisplay) return 12000;
    const cleaned = priceDisplay.replace(/[^0-9]/g, "");
    const parsed = parseInt(cleaned, 10);
    return isNaN(parsed) || parsed <= 0 ? 12000 : parsed;
}

function BuyNowPageContent() {
    const searchParams = useSearchParams();
    const router = useRouter();

    const productId = searchParams.get("id");
    const paramName = searchParams.get("name") || searchParams.get("product");
    const paramPrice = searchParams.get("price");
    const paramCategory = searchParams.get("category");
    const paramImg = searchParams.get("img");

    const [product, setProduct] = useState<ProductItem | null>(null);
    const [isLoadingProduct, setIsLoadingProduct] = useState(true);
    const [qty, setQty] = useState(1);

    // Form State
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone: "",
        address: "",
        city: "",
        pincode: "",
        state: "",
        company: "",
        gstin: "",
        orderNotes: "",
        utrNumber: ""
    });

    const [paymentMethod] = useState<string>("UPI / Bank Transfer");
    const [copiedUpi, setCopiedUpi] = useState(false);

    // Step State: details (1) -> otp (2) -> payment (3) -> success (4)
    const [step, setStep] = useState<"details" | "otp" | "payment" | "success">("details");
    const [enteredOtp, setEnteredOtp] = useState("");
    const [otpError, setOtpError] = useState("");
    const [isSendingOtp, setIsSendingOtp] = useState(false);
    const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
    const [isCompletingOrder, setIsCompletingOrder] = useState(false);
    const [otpTimer, setOtpTimer] = useState(0);

    // Success State
    const [orderSuccess, setOrderSuccess] = useState<{
        orderId: string;
        productName: string;
        totalAmount: number;
        qty: number;
    } | null>(null);

    // Fetch product details
    useEffect(() => {
        const loadProduct = async () => {
            setIsLoadingProduct(true);
            if (productId) {
                try {
                    const res = await fetch(`/api/products/${productId}`);
                    if (res.ok) {
                        const data = await res.json();
                        setProduct(data);
                        setIsLoadingProduct(false);
                        return;
                    }
                } catch (err) {
                    console.error("Failed to load product by ID:", err);
                }
            }

            // Fallback to URL query params if direct ID fetch is not found
            if (paramName) {
                setProduct({
                    id: productId || "custom",
                    name: decodeURIComponent(paramName),
                    price_display: paramPrice ? decodeURIComponent(paramPrice) : "₹12,000",
                    category: paramCategory ? decodeURIComponent(paramCategory) : "Hardware",
                    image_url: paramImg ? decodeURIComponent(paramImg) : "/logo.png"
                });
            } else {
                // Fetch first featured product as fallback
                try {
                    const res = await fetch("/api/products");
                    if (res.ok) {
                        const data = await res.json();
                        const list = data.products || data || [];
                        if (list.length > 0) {
                            setProduct(list[0]);
                        }
                    }
                } catch (e) {
                    console.error("Fallback load error:", e);
                }
            }
            setIsLoadingProduct(false);
        };

        loadProduct();
    }, [productId, paramName, paramPrice, paramCategory, paramImg]);

    // OTP Countdown Timer
    useEffect(() => {
        let interval: ReturnType<typeof setInterval> | null = null;
        if (otpTimer > 0) {
            interval = setInterval(() => {
                setOtpTimer((prev) => prev - 1);
            }, 1000);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [otpTimer]);

    // Pricing calculation
    const unitPrice = extractPriceNumber(product?.price_display);
    const subtotal = unitPrice * qty;
    const deliveryFee = 0; // FREE Express Delivery
    const totalAmount = subtotal + deliveryFee;

    // Dynamic UPI Payment parameters
    const upiPa = "viros9141@kotak";
    const upiPn = "Viros Entrepreneurs IT Solutions Private Limited";
    const upiTn = product?.name ? `VIROS Order - ${product.name}`.slice(0, 45) : "VIROS Product Order";
    const dynamicUpiUrl = `upi://pay?pa=${encodeURIComponent(upiPa)}&pn=${encodeURIComponent(upiPn)}&tn=${encodeURIComponent(upiTn)}&am=${totalAmount.toFixed(2)}&cu=INR`;
    const dynamicQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=10&data=${encodeURIComponent(dynamicUpiUrl)}`;

    const handleCopyUpi = () => {
        if (typeof navigator !== "undefined" && navigator.clipboard) {
            navigator.clipboard.writeText(upiPa);
            setCopiedUpi(true);
            setTimeout(() => setCopiedUpi(false), 2500);
        }
    };

    // Send 7-Digit OTP
    const handleSendBookingOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!product) return;

        if (!formData.name.trim() || !formData.email.trim() || !formData.phone.trim() || !formData.address.trim() || !formData.city.trim() || !formData.pincode.trim()) {
            setOtpError("Please fill in all mandatory fields with asterisks (*).");
            return;
        }

        setIsSendingOtp(true);
        setOtpError("");

        try {
            const res = await fetch("/api/products/order-otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "send_otp",
                    email: formData.email.trim(),
                    name: formData.name.trim(),
                    productName: product.name
                })
            });

            const data = await res.json();
            if (res.ok && data.success) {
                setStep("otp");
                setOtpTimer(60);
                setEnteredOtp("");
                window.scrollTo({ top: 0, behavior: "smooth" });
            } else {
                setOtpError(data.error || "Failed to send 7-digit OTP. Please check email address and try again.");
            }
        } catch (err) {
            console.error("Failed to send OTP:", err);
            setOtpError("Network error. Please try again.");
        } finally {
            setIsSendingOtp(false);
        }
    };

    // Resend OTP
    const handleResendOtp = async () => {
        if (!product || isSendingOtp) return;
        setIsSendingOtp(true);
        setOtpError("");

        try {
            const res = await fetch("/api/products/order-otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "send_otp",
                    email: formData.email.trim(),
                    name: formData.name.trim(),
                    productName: product.name
                })
            });

            const data = await res.json();
            if (res.ok && data.success) {
                setOtpTimer(60);
                setEnteredOtp("");
            } else {
                setOtpError(data.error || "Failed to resend OTP.");
            }
        } catch {
            setOtpError("Failed to resend OTP.");
        } finally {
            setIsSendingOtp(false);
        }
    };

    // STEP 2: Verify 7-Digit OTP & Proceed to Payment
    const handleVerifyOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!product) return;

        const cleanOtp = enteredOtp.trim();
        if (cleanOtp.length !== 7) {
            setOtpError("Please enter the complete 7-digit security OTP sent to your email");
            return;
        }

        setIsVerifyingOtp(true);
        setOtpError("");

        try {
            const res = await fetch("/api/products/order-otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "verify_otp",
                    email: formData.email.trim(),
                    otp: cleanOtp
                })
            });

            const data = await res.json();
            if (res.ok && data.success) {
                setStep("payment");
                setOtpError("");
                window.scrollTo({ top: 0, behavior: "smooth" });
            } else {
                setOtpError(data.error || "Invalid 7-digit OTP. Please check your email inbox or spam folder.");
            }
        } catch (err) {
            console.error("OTP verification error:", err);
            setOtpError("Error verifying OTP. Please try again.");
        } finally {
            setIsVerifyingOtp(false);
        }
    };

    // STEP 3: Complete & Confirm Order Booking with UTR
    const handleCompleteOrder = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!product) return;

        setIsCompletingOrder(true);
        setOtpError("");

        try {
            const res = await fetch("/api/products/order-otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "create_order",
                    email: formData.email.trim(),
                    name: formData.name.trim(),
                    orderData: {
                        productName: product.name,
                        category: product.category || "Hardware",
                        qty: qty,
                        priceDisplay: product.price_display || `₹${unitPrice.toLocaleString("en-IN")}`,
                        totalAmount: totalAmount,
                        paymentMethod: paymentMethod,
                        name: formData.name.trim(),
                        phone: formData.phone.trim(),
                        address: formData.address.trim(),
                        city: formData.city.trim(),
                        pincode: formData.pincode.trim(),
                        state: formData.state.trim() || undefined,
                        company: formData.company.trim() || undefined,
                        gstin: formData.gstin.trim() || undefined,
                        orderNotes: formData.orderNotes.trim() || undefined,
                        utrNumber: formData.utrNumber.trim() || undefined
                    }
                })
            });

            const data = await res.json();
            if (res.ok && data.success) {
                setOrderSuccess({
                    orderId: data.orderId || "VRS-CONFIRMED",
                    productName: product.name,
                    totalAmount: totalAmount,
                    qty: qty
                });
                setStep("success");
                window.scrollTo({ top: 0, behavior: "smooth" });
            } else {
                setOtpError(data.error || "Failed to complete order booking. Please try again.");
            }
        } catch (err) {
            console.error("Order completion error:", err);
            setOtpError("Network error while completing order. Please try again.");
        } finally {
            setIsCompletingOrder(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#F9F7F1] text-[#1a1a1a] font-sans pb-16 selection:bg-[#0078D4] selection:text-white">
            {/* Top Navigation Bar */}
            <header className="bg-[#04163b] text-white shadow-sm sticky top-0 z-40 border-b border-white/10">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 py-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => router.back()}
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" /> Back
                        </button>
                        <div className="h-5 w-px bg-white/20 hidden sm:block"></div>
                        <h1 className="text-sm sm:text-base font-medium tracking-tight flex items-center gap-2">
                            <ShoppingBag className="w-4 h-4 text-[#38bdf8]" />
                            Express Checkout
                        </h1>
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                        <span className="hidden md:flex items-center gap-1.5 text-white/85 bg-white/10 border border-white/15 px-3 py-1 rounded-full text-[11px] font-medium">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#38bdf8]" /> 100% Genuine OEM Hardware
                        </span>
                        <span className="text-[11px] font-medium text-white/90 flex items-center gap-1">
                            <Lock className="w-3 h-3 text-emerald-400" /> 256-Bit SSL Encrypted
                        </span>
                    </div>
                </div>
            </header>

            {/* Stepper Progress Bar (4 Steps) */}
            <div className="bg-white border-b border-gray-200/80">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 py-3 flex items-center justify-center gap-2 sm:gap-4 text-xs font-medium text-[#616161] overflow-x-auto">
                    <div className={`flex items-center gap-1.5 shrink-0 ${step === "details" ? "text-[#0078D4] font-semibold" : "text-emerald-700"}`}>
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-semibold text-white ${step === "details" ? "bg-[#0078D4]" : "bg-emerald-600"}`}>
                            {step !== "details" ? "✓" : "1"}
                        </span>
                        <span>Delivery Details</span>
                    </div>

                    <ChevronRight className="w-3.5 h-3.5 text-gray-300 shrink-0" />

                    <div className={`flex items-center gap-1.5 shrink-0 ${step === "otp" ? "text-[#0078D4] font-semibold" : step === "payment" || step === "success" ? "text-emerald-700" : "text-gray-400"}`}>
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-semibold ${step === "otp" ? "bg-[#0078D4] text-white" : step === "payment" || step === "success" ? "bg-emerald-600 text-white" : "bg-gray-200 text-gray-600"}`}>
                            {step === "payment" || step === "success" ? "✓" : "2"}
                        </span>
                        <span>7-Digit Email OTP</span>
                    </div>

                    <ChevronRight className="w-3.5 h-3.5 text-gray-300 shrink-0" />

                    <div className={`flex items-center gap-1.5 shrink-0 ${step === "payment" ? "text-[#0078D4] font-semibold" : step === "success" ? "text-emerald-700" : "text-gray-400"}`}>
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-semibold ${step === "payment" ? "bg-[#0078D4] text-white" : step === "success" ? "bg-emerald-600 text-white" : "bg-gray-200 text-gray-600"}`}>
                            {step === "success" ? "✓" : "3"}
                        </span>
                        <span>UPI Payment &amp; UTR</span>
                    </div>

                    <ChevronRight className="w-3.5 h-3.5 text-gray-300 shrink-0" />

                    <div className={`flex items-center gap-1.5 shrink-0 ${step === "success" ? "text-emerald-700 font-semibold" : "text-gray-400"}`}>
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-semibold ${step === "success" ? "bg-emerald-600 text-white" : "bg-gray-200 text-gray-600"}`}>
                            4
                        </span>
                        <span>Confirmed</span>
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <main className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 py-6 sm:py-8">
                {isLoadingProduct ? (
                    <div className="bg-white rounded-2xl p-12 text-center space-y-3 shadow-xs border border-gray-200/80">
                        <RefreshCw className="w-8 h-8 text-[#0078D4] animate-spin mx-auto" />
                        <h3 className="text-sm font-semibold text-[#1a1a1a]">Loading Product Booking Details...</h3>
                    </div>
                ) : !product ? (
                    <div className="bg-white rounded-2xl p-12 text-center space-y-4 shadow-xs border border-gray-200/80 max-w-md mx-auto">
                        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
                        <h3 className="text-base font-semibold text-[#1a1a1a]">Product Not Found</h3>
                        <p className="text-xs text-[#616161]">Please select a product from our catalog to proceed with Buy Now checkout.</p>
                        <Link
                            href="/products"
                            className="inline-block px-6 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] text-white text-xs font-medium rounded-full shadow-xs transition-colors"
                        >
                            Browse Products Catalog
                        </Link>
                    </div>
                ) : step === "success" && orderSuccess ? (
                    /* ========================================================================= */
                    /* STEP 4: ORDER SUCCESS CELEBRATION CARD                                    */
                    /* ========================================================================= */
                    <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-200/80 overflow-hidden text-center p-6 sm:p-10 space-y-5 animate-in zoom-in-95 duration-200">
                        <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto ring-8 ring-emerald-50/70">
                            <CheckCircle2 className="w-10 h-10" />
                        </div>

                        <div>
                            <h2 className="text-2xl font-light text-[#1a1a1a] tracking-tight">
                                Hardware Booking Confirmed!
                            </h2>
                            <p className="text-xs text-[#616161] mt-1">
                                Thank you, <strong className="text-[#1a1a1a]">{formData.name}</strong>. Your express order has been placed successfully.
                            </p>
                            <span className="inline-block px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-xs font-semibold border border-emerald-200/80 mt-3">
                                7-Digit Security OTP Verified
                            </span>
                        </div>

                        {/* Order Summary Slip */}
                        <div className="bg-[#F5F5F7]/70 rounded-xl p-5 border border-gray-200/80 text-left space-y-2.5 text-xs max-w-lg mx-auto">
                            <div className="flex justify-between border-b border-gray-200/80 pb-2">
                                <span className="text-[#616161] font-semibold uppercase tracking-wider">Order Reference ID:</span>
                                <strong className="font-mono text-sm font-semibold text-[#0078D4]">#{orderSuccess.orderId}</strong>
                            </div>
                            <div className="flex justify-between border-b border-gray-200/80 pb-2">
                                <span className="text-[#616161] font-medium">Product Item:</span>
                                <strong className="text-[#1a1a1a] text-right truncate max-w-[220px]">{orderSuccess.productName}</strong>
                            </div>
                            <div className="flex justify-between border-b border-gray-200/80 pb-2">
                                <span className="text-[#616161] font-medium">Quantity:</span>
                                <span className="text-[#1a1a1a] font-semibold">{orderSuccess.qty} Unit(s)</span>
                            </div>
                            <div className="flex justify-between border-b border-gray-200/80 pb-2">
                                <span className="text-[#616161] font-medium">Payment Mode:</span>
                                <span className="font-semibold text-[#1a1a1a]">UPI / Bank Transfer</span>
                            </div>
                            {formData.utrNumber && (
                                <div className="flex justify-between border-b border-gray-200/80 pb-2">
                                    <span className="text-[#616161] font-medium">Payment UTR ID:</span>
                                    <span className="font-mono font-semibold text-[#0078D4]">{formData.utrNumber}</span>
                                </div>
                            )}
                            <div className="flex justify-between border-b border-gray-200/80 pb-2">
                                <span className="text-[#616161] font-medium">Delivery Destination:</span>
                                <span className="text-[#1a1a1a] text-right truncate max-w-[220px]">
                                    {formData.city} ({formData.pincode})
                                </span>
                            </div>
                            <div className="flex justify-between pt-1 text-sm font-semibold">
                                <span className="text-[#1a1a1a]">Total Payable Amount:</span>
                                <strong className="text-base text-emerald-700 font-semibold">
                                    ₹{orderSuccess.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </strong>
                            </div>
                        </div>

                        {/* Success Dynamic QR Code */}
                        <div className="bg-[#EEF5FC] rounded-xl p-4 border border-[#0078D4]/20 max-w-lg mx-auto flex flex-col sm:flex-row items-center gap-4 text-left">
                            <div className="p-2 bg-white rounded-xl border border-[#0078D4]/30 shadow-xs shrink-0">
                                <img
                                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=10&data=${encodeURIComponent(`upi://pay?pa=${encodeURIComponent(upiPa)}&pn=${encodeURIComponent(upiPn)}&tn=${encodeURIComponent(upiTn)}&am=${orderSuccess.totalAmount.toFixed(2)}&cu=INR`)}`}
                                    alt="UPI QR Code"
                                    className="w-28 h-28 object-contain"
                                />
                            </div>
                            <div className="space-y-1.5 text-xs flex-1">
                                <div className="font-semibold text-[#1a1a1a] flex items-center gap-1.5">
                                    <QrCode className="w-4 h-4 text-[#0078D4]" /> Scan &amp; Complete Payment
                                </div>
                                <p className="text-[11px] text-[#616161]">
                                    Scan with Google Pay, PhonePe, Paytm, or Kotak 811.
                                </p>
                                <div className="flex items-center gap-2 pt-1">
                                    <code className="font-mono font-semibold text-[11px] text-[#0078D4] bg-white px-2.5 py-0.5 rounded-full border border-[#0078D4]/20">
                                        {upiPa}
                                    </code>
                                    <button
                                        type="button"
                                        onClick={handleCopyUpi}
                                        className="px-2.5 py-1 bg-white hover:bg-gray-100 text-[#262626] rounded-full text-[10px] font-medium border border-gray-200 flex items-center gap-1 transition-colors cursor-pointer"
                                    >
                                        {copiedUpi ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                                        {copiedUpi ? "Copied" : "Copy"}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <p className="text-xs text-[#616161] max-w-md mx-auto leading-relaxed">
                            A confirmation email and tax invoice copy have been sent to <strong className="text-[#1a1a1a]">{formData.email}</strong>. Our dispatch executive will contact you at <strong className="text-[#1a1a1a]">{formData.phone}</strong> for delivery coordination.
                        </p>

                        <div className="pt-3 flex flex-wrap justify-center gap-3">
                            <Link
                                href={`/track-order?orderRef=${orderSuccess.orderId}`}
                                className="px-6 py-2.5 bg-[#04163b] hover:bg-[#0078D4] text-white text-xs font-medium rounded-full shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                                <Truck className="w-4 h-4" /> Track Order Status Live
                            </Link>

                            <Link
                                href="/products"
                                className="px-6 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] text-white text-xs font-medium rounded-full shadow-xs transition-colors cursor-pointer"
                            >
                                Browse More Products
                            </Link>
                        </div>
                    </div>
                ) : (
                    /* ========================================================================= */
                    /* STEP 1, 2 & 3: TWO-COLUMN CHECKOUT LAYOUT                                 */
                    /* ========================================================================= */
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* LEFT COLUMN (Forms, OTP & Payment) */}
                        <div className="lg:col-span-8 space-y-5">
                            {/* Selected Product Card */}
                            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                <div className="flex items-center gap-3.5">
                                    <div className="w-16 h-16 bg-[#F5F5F7] rounded-xl border border-gray-200/70 p-1.5 flex items-center justify-center shrink-0">
                                        <img
                                            src={
                                                (product.images && product.images[0]) ||
                                                product.image_url ||
                                                "/logo.png"
                                            }
                                            alt={product.name}
                                            className="w-full h-full object-contain"
                                        />
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-semibold text-[#0078D4] uppercase tracking-wider bg-[#0078D4]/10 px-2.5 py-0.5 rounded-full">
                                            {product.category || "Hardware"}
                                        </span>
                                        <h2 className="text-sm sm:text-base font-semibold text-[#1a1a1a] mt-1 line-clamp-1">
                                            {product.name}
                                        </h2>
                                        <div className="flex items-center flex-wrap gap-2 mt-0.5">
                                            <span className="text-base font-semibold text-[#1a1a1a]">
                                                ₹{unitPrice.toLocaleString("en-IN")}
                                            </span>
                                            <span className="text-[11px] text-[#616161] font-medium">
                                                (Incl. GST)
                                            </span>
                                            <span className="text-[11px] text-emerald-700 font-semibold">
                                                ✓ In Stock (Express Dispatch)
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 self-end sm:self-center">
                                    <span className="text-xs font-medium text-[#616161]">Quantity:</span>
                                    <div className="flex items-center border border-gray-200/80 rounded-full bg-white overflow-hidden shadow-2xs">
                                        <button
                                            type="button"
                                            onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                                            disabled={qty <= 1 || step !== "details"}
                                            className="px-3 py-1.5 text-sm font-semibold text-[#262626] hover:bg-[#F5F5F7] disabled:opacity-40 cursor-pointer"
                                        >
                                            -
                                        </button>
                                        <span className="px-3.5 py-1.5 text-xs font-semibold text-[#1a1a1a] border-x border-gray-200/80 bg-[#F5F5F7]/60">
                                            {qty}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setQty((prev) => prev + 1)}
                                            disabled={step !== "details"}
                                            className="px-3 py-1.5 text-sm font-semibold text-[#262626] hover:bg-[#F5F5F7] disabled:opacity-40 cursor-pointer"
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {step === "otp" ? (
                                <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#0078D4]/30 shadow-sm space-y-5 animate-in fade-in-50">
                                    <div className="text-center space-y-1.5">
                                        <div className="w-12 h-12 rounded-full bg-[#0078D4]/10 text-[#0078D4] flex items-center justify-center mx-auto mb-2">
                                            <KeyRound className="w-6 h-6" />
                                        </div>
                                        <h3 className="text-lg font-semibold text-[#1a1a1a]">
                                            Step 2: Enter 7-Digit Email OTP
                                        </h3>
                                        <p className="text-xs text-[#616161]">
                                            We have sent a 7-digit security OTP to verify your booking:<br />
                                            <strong className="text-[#1a1a1a] font-semibold text-sm">{formData.email}</strong>
                                        </p>
                                    </div>

                                    {otpError && (
                                        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold text-center flex items-center justify-center gap-1.5">
                                            <AlertCircle className="w-4 h-4 shrink-0" />
                                            <span>{otpError}</span>
                                        </div>
                                    )}

                                    <form onSubmit={handleVerifyOtp} className="space-y-4 max-w-sm mx-auto">
                                        <div className="space-y-1.5 text-center">
                                            <label className="block text-xs font-semibold text-[#262626] uppercase tracking-wider">
                                                7-Digit OTP Code
                                            </label>
                                            <input
                                                type="text"
                                                maxLength={7}
                                                autoFocus
                                                required
                                                placeholder="•••••••"
                                                value={enteredOtp}
                                                onChange={(e) => {
                                                    const val = e.target.value.replace(/[^0-9]/g, "").slice(0, 7);
                                                    setEnteredOtp(val);
                                                    setOtpError("");
                                                }}
                                                className="w-full text-center tracking-[8px] text-2xl font-mono font-semibold py-3 px-4 bg-[#F5F5F7] border border-[#0078D4]/40 rounded-xl focus:bg-white focus:border-[#0078D4] outline-none text-[#0078D4]"
                                            />
                                            <p className="text-[11px] text-[#616161]">
                                                Enter the 7 numbers received on your email.
                                            </p>
                                        </div>

                                        <div className="flex items-center justify-between text-xs pt-1 border-t border-gray-100">
                                            <button
                                                type="button"
                                                onClick={() => setStep("details")}
                                                className="text-[#616161] hover:text-[#1a1a1a] font-medium cursor-pointer"
                                            >
                                                ← Edit Delivery Details
                                            </button>

                                            {otpTimer > 0 ? (
                                                <span className="text-[#616161] flex items-center gap-1 font-mono text-[11px]">
                                                    <Clock className="w-3.5 h-3.5 text-gray-400" />
                                                    Resend in {otpTimer}s
                                                </span>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={handleResendOtp}
                                                    disabled={isSendingOtp}
                                                    className="text-[#0078D4] font-semibold hover:underline cursor-pointer"
                                                >
                                                    {isSendingOtp ? "Sending..." : "Resend OTP"}
                                                </button>
                                            )}
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={isVerifyingOtp || enteredOtp.length !== 7}
                                            className="w-full py-3 bg-[#0078D4] hover:bg-[#106ebe] disabled:opacity-50 text-white font-medium text-xs rounded-full shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                            <CheckCircle2 className="w-4 h-4" />
                                            {isVerifyingOtp ? "Verifying OTP..." : "Verify OTP & Proceed to Payment →"}
                                        </button>
                                    </form>
                                </div>
                            ) : step === "payment" ? (
                                <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#0078D4]/30 shadow-sm space-y-5 animate-in fade-in-50">
                                    <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                                        <div>
                                            <h3 className="text-sm font-semibold text-[#1a1a1a] flex items-center gap-2">
                                                <CreditCard className="w-4 h-4 text-[#0078D4]" />
                                                Pay via UPI
                                            </h3>
                                            <p className="text-xs text-[#616161] mt-0.5">
                                                Scan the QR code or pay directly using any UPI app
                                            </p>
                                        </div>
                                        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/80 flex items-center gap-1">
                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Verified
                                        </span>
                                    </div>

                                    <div className="bg-[#F5F5F7]/70 rounded-xl p-4 sm:p-5 border border-gray-200/80 space-y-4">
                                        <div className="flex flex-col sm:flex-row items-center gap-5">
                                            <div className="shrink-0 flex flex-col items-center">
                                                <div className="p-2.5 bg-white rounded-xl border border-gray-200/80 shadow-xs">
                                                    <img
                                                        src={dynamicQrUrl}
                                                        alt="UPI QR Code"
                                                        className="w-36 h-36 sm:w-40 sm:h-40 object-contain rounded"
                                                    />
                                                </div>
                                                <span className="text-[11px] text-[#616161] font-medium mt-1.5 flex items-center gap-1">
                                                    <QrCode className="w-3 h-3 text-[#0078D4]" /> Scan to pay
                                                </span>
                                            </div>

                                            <div className="flex-1 space-y-3 w-full text-center sm:text-left">
                                                <div>
                                                    <span className="text-[11px] font-medium text-[#616161]">Amount to Pay</span>
                                                    <div className="text-2xl font-semibold text-[#1a1a1a] tracking-tight">
                                                        ₹{totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </div>
                                                </div>

                                                <div className="bg-white px-3.5 py-2.5 rounded-xl border border-gray-200/80 flex items-center justify-between gap-3 text-xs">
                                                    <div className="text-left min-w-0 space-y-1">
                                                        <p className="text-[11px] font-medium text-[#1a1a1a] truncate" title={upiPn}>
                                                            {upiPn}
                                                        </p>
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="text-[11px] text-[#616161]">UPI ID:</span>
                                                            <code className="font-mono font-semibold text-xs text-[#0078D4]">
                                                                {upiPa}
                                                            </code>
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={handleCopyUpi}
                                                        className="px-3 py-1.5 bg-[#F5F5F7] hover:bg-gray-200/70 text-[#262626] rounded-full text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                                                        title="Copy UPI ID"
                                                    >
                                                        {copiedUpi ? (
                                                            <>
                                                                <Check className="w-3 h-3 text-emerald-600" />
                                                                <span className="text-emerald-700">Copied</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Copy className="w-3 h-3" />
                                                                <span>Copy</span>
                                                            </>
                                                        )}
                                                    </button>
                                                </div>

                                                <div>
                                                    <a
                                                        href={dynamicUpiUrl}
                                                        className="inline-flex w-full sm:w-auto px-5 py-2 bg-[#0078D4] hover:bg-[#106ebe] text-white text-xs font-medium rounded-full shadow-xs items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                                    >
                                                        <Smartphone className="w-3.5 h-3.5" /> Pay with UPI App
                                                    </a>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="pt-3.5 border-t border-gray-200/80">
                                            <label className="block text-xs font-medium text-[#262626] mb-1.5 flex items-center justify-between">
                                                <span>UTR / Reference Number</span>
                                                <span className="text-[11px] text-[#616161] font-normal">Optional</span>
                                            </label>
                                            <input
                                                type="text"
                                                maxLength={32}
                                                placeholder="Enter 12-digit UTR number after payment"
                                                value={formData.utrNumber}
                                                onChange={(e) => setFormData({ ...formData, utrNumber: e.target.value })}
                                                className="w-full px-3.5 py-2.5 bg-white border border-gray-200/80 rounded-xl text-xs focus:border-[#0078D4] focus:ring-1 focus:ring-[#0078D4] outline-none text-[#1a1a1a] font-mono tracking-wide placeholder:font-sans placeholder:text-gray-400"
                                            />
                                        </div>
                                    </div>

                                    <form onSubmit={handleCompleteOrder} className="space-y-2.5 pt-1">
                                        <button
                                            type="submit"
                                            disabled={isCompletingOrder}
                                            className="w-full py-3 bg-[#04163b] hover:bg-[#0078D4] disabled:opacity-50 text-white font-medium text-xs rounded-full shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                            <Zap className="w-4 h-4" />
                                            {isCompletingOrder ? "Confirming Order..." : "Confirm & Place Order"}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setStep("otp")}
                                            className="text-xs text-[#616161] hover:text-[#1a1a1a] block text-center mx-auto cursor-pointer"
                                        >
                                            ← Back
                                        </button>
                                    </form>
                                </div>
                            ) : (
                                <form onSubmit={handleSendBookingOtp} className="space-y-5">
                                    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/80 shadow-xs space-y-4">
                                        <h3 className="text-xs font-semibold text-[#1a1a1a] uppercase tracking-wider flex items-center gap-2 border-b border-gray-100 pb-2.5">
                                            <MapPin className="w-4 h-4 text-[#0078D4]" />
                                            1. Delivery Destination &amp; Contact Details
                                        </h3>

                                        {otpError && (
                                            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold flex items-center gap-2">
                                                <AlertCircle className="w-4 h-4 shrink-0" />
                                                <span>{otpError}</span>
                                            </div>
                                        )}

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                                            <div>
                                                <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                                                    Full Customer Name *
                                                </label>
                                                <input
                                                    type="text"
                                                    required
                                                    placeholder="e.g. Abhishek Kumar"
                                                    value={formData.name}
                                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                                    className="w-full px-3.5 py-2.5 bg-[#F5F5F7]/70 border border-gray-200/80 rounded-xl text-xs focus:bg-white focus:border-[#0078D4] outline-none text-[#1a1a1a]"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                                                    Mobile Number (WhatsApp) *
                                                </label>
                                                <input
                                                    type="tel"
                                                    required
                                                    placeholder="e.g. 9876543210"
                                                    value={formData.phone}
                                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                                    className="w-full px-3.5 py-2.5 bg-[#F5F5F7]/70 border border-gray-200/80 rounded-xl text-xs focus:bg-white focus:border-[#0078D4] outline-none text-[#1a1a1a]"
                                                />
                                            </div>

                                            <div className="sm:col-span-2">
                                                <label className="block text-[11px] font-semibold text-[#262626] mb-1 flex items-center justify-between">
                                                    <span>Email Address *</span>
                                                    <span className="text-[#0078D4] text-[10px] font-normal">Instant verification code sent here</span>
                                                </label>
                                                <input
                                                    type="email"
                                                    required
                                                    placeholder="e.g. abhishek@company.com"
                                                    value={formData.email}
                                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                                    className="w-full px-3.5 py-2.5 bg-[#F5F5F7]/70 border border-gray-200/80 rounded-xl text-xs focus:bg-white focus:border-[#0078D4] outline-none text-[#1a1a1a] font-medium"
                                                />
                                            </div>

                                            <div className="sm:col-span-2">
                                                <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                                                    Full Delivery Address (Street / Flat / Landmark) *
                                                </label>
                                                <textarea
                                                    required
                                                    rows={2}
                                                    placeholder="e.g. Office #402, 4th Floor, Tech Hub Building, Industrial Area"
                                                    value={formData.address}
                                                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                                    className="w-full px-3.5 py-2.5 bg-[#F5F5F7]/70 border border-gray-200/80 rounded-xl text-xs focus:bg-white focus:border-[#0078D4] outline-none text-[#1a1a1a]"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                                                    City / Town *
                                                </label>
                                                <input
                                                    type="text"
                                                    required
                                                    placeholder="e.g. Patna / Mumbai / Delhi"
                                                    value={formData.city}
                                                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                                    className="w-full px-3.5 py-2.5 bg-[#F5F5F7]/70 border border-gray-200/80 rounded-xl text-xs focus:bg-white focus:border-[#0078D4] outline-none text-[#1a1a1a]"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                                                    Pincode *
                                                </label>
                                                <input
                                                    type="text"
                                                    required
                                                    maxLength={6}
                                                    placeholder="e.g. 800001"
                                                    value={formData.pincode}
                                                    onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                                                    className="w-full px-3.5 py-2.5 bg-[#F5F5F7]/70 border border-gray-200/80 rounded-xl text-xs focus:bg-white focus:border-[#0078D4] outline-none text-[#1a1a1a]"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                                                    State (Optional)
                                                </label>
                                                <input
                                                    type="text"
                                                    placeholder="e.g. Bihar / Maharashtra"
                                                    value={formData.state}
                                                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                                                    className="w-full px-3.5 py-2.5 bg-[#F5F5F7]/70 border border-gray-200/80 rounded-xl text-xs focus:bg-white focus:border-[#0078D4] outline-none text-[#1a1a1a]"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                                                    Company Name (Optional)
                                                </label>
                                                <input
                                                    type="text"
                                                    placeholder="e.g. Sharma Tech Ltd"
                                                    value={formData.company}
                                                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                                                    className="w-full px-3.5 py-2.5 bg-[#F5F5F7]/70 border border-gray-200/80 rounded-xl text-xs focus:bg-white focus:border-[#0078D4] outline-none text-[#1a1a1a]"
                                                />
                                            </div>

                                            <div className="sm:col-span-2">
                                                <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                                                    GSTIN Number (Optional for Tax Credit)
                                                </label>
                                                <input
                                                    type="text"
                                                    placeholder="e.g. 27AAAAA0000A1Z5"
                                                    value={formData.gstin}
                                                    onChange={(e) => setFormData({ ...formData, gstin: e.target.value })}
                                                    className="w-full px-3.5 py-2.5 bg-[#F5F5F7]/70 border border-gray-200/80 rounded-xl text-xs focus:bg-white focus:border-[#0078D4] outline-none text-[#1a1a1a] font-mono uppercase"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={isSendingOtp}
                                        className="w-full py-3.5 bg-[#04163b] hover:bg-[#0078D4] disabled:opacity-50 text-white font-medium text-xs rounded-full shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                                    >
                                        <Zap className="w-4 h-4" />
                                        {isSendingOtp ? "Sending 7-Digit OTP to Email..." : "Proceed to OTP Verification →"}
                                    </button>
                                </form>
                            )}
                        </div>

                        <div className="lg:col-span-4 space-y-4 sticky top-20">
                            <div className="bg-white rounded-2xl p-5 border border-gray-200/80 shadow-xs space-y-4 text-xs">
                                <h3 className="text-xs font-semibold text-[#1a1a1a] uppercase tracking-wider border-b border-gray-100 pb-2.5 flex items-center justify-between">
                                    <span>Price Summary</span>
                                    <span className="text-[#616161] font-normal">({qty} Unit{qty > 1 ? "s" : ""})</span>
                                </h3>

                                <div className="space-y-2.5">
                                    <div className="flex justify-between text-[#616161]">
                                        <span>Item Price ({qty} × ₹{unitPrice.toLocaleString("en-IN")}):</span>
                                        <strong className="text-[#1a1a1a]">₹{subtotal.toLocaleString("en-IN")}</strong>
                                    </div>
                                    <div className="flex justify-between text-[#616161]">
                                        <span>Nationwide Express Delivery:</span>
                                        <span className="text-emerald-700 font-semibold">FREE</span>
                                    </div>
                                    <div className="flex justify-between text-[#616161]">
                                        <span>VIROS OEM Warranty:</span>
                                        <span className="text-[#0078D4] font-semibold">1 Year Included</span>
                                    </div>
                                    <div className="flex justify-between text-[#616161]">
                                        <span>7-Digit OTP Verification:</span>
                                        <span className="text-[#0078D4] font-semibold">Included</span>
                                    </div>

                                    <div className="border-t border-gray-100 pt-3 flex justify-between items-baseline">
                                        <div>
                                            <span className="text-sm font-semibold text-[#1a1a1a] block">Total Amount:</span>
                                            <span className="text-[10px] text-[#616161]">Inclusive of all taxes</span>
                                        </div>
                                        <span className="text-xl font-semibold text-[#04163b]">
                                            ₹{totalAmount.toLocaleString("en-IN")}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Trust & Guarantee Strip */}
                            <div className="bg-white rounded-2xl p-4 border border-gray-200/80 shadow-xs space-y-2.5 text-xs text-[#616161]">
                                <div className="flex items-start gap-2.5">
                                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                    <span><strong className="text-[#1a1a1a]">100% Genuine Guarantee:</strong> Direct OEM certified barcode &amp; RFID hardware.</span>
                                </div>
                                <div className="flex items-start gap-2.5">
                                    <Truck className="w-4 h-4 text-[#0078D4] shrink-0 mt-0.5" />
                                    <span><strong className="text-[#1a1a1a]">Express Logistics:</strong> Safe shipping via Blue Dart, Delhivery, DTDC with live tracking.</span>
                                </div>
                                <div className="flex items-start gap-2.5">
                                    <Phone className="w-4 h-4 text-[#0078D4] shrink-0 mt-0.5" />
                                    <span><strong className="text-[#1a1a1a]">Direct Support:</strong> Call us at <strong className="text-[#1a1a1a]">+91 8377929141</strong> for queries.</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}

export default function BuyNowPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-[#F9F7F1] flex items-center justify-center p-6">
                <div className="text-center space-y-3">
                    <RefreshCw className="w-8 h-8 text-[#0078D4] animate-spin mx-auto" />
                    <p className="text-xs font-semibold text-[#616161]">Loading Express Checkout...</p>
                </div>
            </div>
        }>
            <BuyNowPageContent />
        </Suspense>
    );
}
