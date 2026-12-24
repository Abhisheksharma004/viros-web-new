"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
    ShoppingBag, Package, Search, Filter, RefreshCw,
    Download, Eye, Trash2, CheckCircle2, Clock, Truck,
    Phone, MapPin, X, Printer,
    MessageSquare, ExternalLink, Check,
    CreditCard, Wallet, Send, Link as LinkIcon,
    Copy, Edit3
} from "lucide-react";
import Toast from "@/components/Toast";
import Link from "next/link";

interface ProductOrder {
    id: number;
    order_ref: string;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    company_name?: string;
    gstin?: string;
    product_name: string;
    category?: string;
    quantity: number;
    unit_price?: string;
    total_amount: number;
    payment_method: string;
    delivery_address: string;
    city: string;
    pincode: string;
    state?: string;
    order_notes?: string;
    tracking_number?: string;
    tracking_link?: string;
    courier_name?: string;
    otp_verified: boolean;
    order_status: "confirmed" | "processing" | "dispatched" | "out_for_delivery" | "delivered" | "cancelled" | string;
    payment_status: "paid" | "pending_verification" | "unpaid" | "refunded" | string;
    utr_number?: string;
    created_at: string;
    updated_at: string;
}

const STATUS_OPTIONS = [
    { value: "all", label: "All Statuses" },
    { value: "confirmed", label: "Confirmed", color: "bg-blue-100 text-blue-800 border-blue-200" },
    { value: "processing", label: "Processing / Packing", color: "bg-purple-100 text-purple-800 border-purple-200" },
    { value: "dispatched", label: "Dispatched", color: "bg-amber-100 text-amber-800 border-amber-200" },
    { value: "out_for_delivery", label: "Out for Delivery", color: "bg-cyan-100 text-cyan-800 border-cyan-200" },
    { value: "delivered", label: "Delivered", color: "bg-emerald-100 text-emerald-800 border-emerald-200" },
    { value: "cancelled", label: "Cancelled", color: "bg-rose-100 text-rose-800 border-rose-200" },
];

const PAYMENT_STATUS_OPTIONS = [
    { value: "all", label: "All Payments" },
    { value: "paid", label: "Paid / Verified" },
    { value: "pending_verification", label: "Pending Verification" },
    { value: "unpaid", label: "Unpaid" },
    { value: "refunded", label: "Refunded" },
];

const COURIER_PRESETS = [
    { name: "Blue Dart", url: (awb: string) => `https://www.bluedart.com/tracking?trackNumber=${awb}` },
    { name: "Delhivery", url: (awb: string) => `https://www.delhivery.com/track/package/${awb}` },
    { name: "DTDC", url: (awb: string) => `https://www.dtdc.in/tracking/shipment-tracking.asp?strCnno=${awb}` },
    { name: "FedEx", url: (awb: string) => `https://www.fedex.com/fedextrack/?trknbr=${awb}` },
    { name: "Trackon", url: (awb: string) => `https://trackon.in/Tracking/MultiTracking?pin=${awb}` },
    { name: "DHL Express", url: (awb: string) => `https://www.dhl.com/in-en/home/tracking/tracking-express.html?submit=1&tracking-id=${awb}` },
    { name: "India Post Speed Post", url: () => `https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx` },
    { name: "Shadowfax", url: (awb: string) => `https://tracker.shadowfax.in/#/track?awb=${awb}` },
    { name: "Xpressbees", url: (awb: string) => `https://www.xpressbees.com/shipment/tracking?awbNo=${awb}` },
    { name: "Ekart Logistics", url: (awb: string) => `https://ekartlogistics.com/shipmenttrack/${awb}` },
    { name: "Other / Hand Delivery", url: () => "" },
];

export default function AdminOrdersManagementPage() {
    const [orders, setOrders] = useState<ProductOrder[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [paymentFilter, setPaymentFilter] = useState("all");

    // Modal & Actions
    const [selectedOrder, setSelectedOrder] = useState<ProductOrder | null>(null);
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
    const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
    const [copiedRef, setCopiedRef] = useState<string | null>(null);

    // 🚚 Dispatched Tracking Popup Modal State
    const [dispatchModalOrder, setDispatchModalOrder] = useState<ProductOrder | null>(null);
    const [dispatchForm, setDispatchForm] = useState({
        courier_name: "Blue Dart",
        tracking_number: "",
        tracking_link: "",
        order_notes: "",
        notify_customer: true
    });
    const [isSavingDispatch, setIsSavingDispatch] = useState(false);

    const showToast = (message: string, type: "success" | "error" = "success") => {
        setToast({ message, type });
    };

    // Fetch all orders
    const fetchOrders = useCallback(async () => {
        setIsLoading(true);
        try {
            const res = await fetch("/api/orders?limit=200", { cache: "no-store" });
            const data = await res.json();
            if (res.ok && data.success) {
                setOrders(data.orders || []);
            } else {
                showToast("Failed to fetch orders", "error");
            }
        } catch (err) {
            console.error("Orders fetch error:", err);
            showToast("Network error while loading orders", "error");
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchOrders();
        }, 0);
        return () => clearTimeout(timer);
    }, [fetchOrders]);

    // When status changes in dropdown:
    const handleStatusChange = (order: ProductOrder, newStatus: string) => {
        if (newStatus === "dispatched") {
            // Trigger Dispatched Tracking Popup Modal
            setDispatchModalOrder(order);
            const defaultCourier = order.courier_name || "Blue Dart";
            const currentAwb = order.tracking_number || "";
            const preset = COURIER_PRESETS.find(p => p.name === defaultCourier);
            const defaultLink = order.tracking_link || (preset && currentAwb ? preset.url(currentAwb) : "");

            setDispatchForm({
                courier_name: defaultCourier,
                tracking_number: currentAwb,
                tracking_link: defaultLink,
                order_notes: order.order_notes || "",
                notify_customer: true
            });
            return;
        }

        handleUpdateOrder(order.id, newStatus);
    };

    // Helper to auto-update tracking URL when courier or AWB changes
    const handleCourierOrAwbChange = (courierName: string, awb: string) => {
        const cleanAwb = awb.trim();
        const preset = COURIER_PRESETS.find(p => p.name.toLowerCase() === courierName.toLowerCase().trim());
        const generatedLink = preset && cleanAwb ? preset.url(cleanAwb) : dispatchForm.tracking_link;

        setDispatchForm(prev => ({
            ...prev,
            courier_name: courierName,
            tracking_number: awb,
            tracking_link: generatedLink
        }));
    };

    // Save Dispatched Details & Update Status
    const handleSaveDispatchDetails = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!dispatchModalOrder) return;

        setIsSavingDispatch(true);
        try {
            const res = await fetch(`/api/orders/${dispatchModalOrder.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    order_status: "dispatched",
                    courier_name: dispatchForm.courier_name,
                    tracking_number: dispatchForm.tracking_number.trim(),
                    tracking_link: dispatchForm.tracking_link.trim(),
                    order_notes: dispatchForm.order_notes.trim(),
                    notify_customer: dispatchForm.notify_customer
                })
            });

            const data = await res.json();
            if (res.ok && data.success) {
                showToast(`Order #${dispatchModalOrder.order_ref} marked as Dispatched with tracking!`);
                setOrders((prev) =>
                    prev.map((o) =>
                        o.id === dispatchModalOrder.id
                            ? {
                                ...o,
                                order_status: "dispatched",
                                courier_name: dispatchForm.courier_name,
                                tracking_number: dispatchForm.tracking_number.trim(),
                                tracking_link: dispatchForm.tracking_link.trim(),
                                order_notes: dispatchForm.order_notes.trim()
                            }
                            : o
                    )
                );
                if (selectedOrder && selectedOrder.id === dispatchModalOrder.id) {
                    setSelectedOrder((prev) =>
                        prev
                            ? {
                                ...prev,
                                order_status: "dispatched",
                                courier_name: dispatchForm.courier_name,
                                tracking_number: dispatchForm.tracking_number.trim(),
                                tracking_link: dispatchForm.tracking_link.trim(),
                                order_notes: dispatchForm.order_notes.trim()
                            }
                            : null
                    );
                }
                setDispatchModalOrder(null);
            } else {
                showToast(data.error || "Failed to update dispatch details", "error");
            }
        } catch {
            showToast("Error updating dispatch details", "error");
        } finally {
            setIsSavingDispatch(false);
        }
    };

    // Update order status or payment status
    const handleUpdateOrder = async (orderId: number, newOrderStatus?: string, newPaymentStatus?: string) => {
        setIsUpdatingStatus(true);
        try {
            const res = await fetch(`/api/orders/${orderId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    order_status: newOrderStatus,
                    payment_status: newPaymentStatus
                })
            });

            const data = await res.json();
            if (res.ok && data.success) {
                showToast("Order updated successfully!");
                setOrders((prev) =>
                    prev.map((o) => {
                        if (o.id === orderId) {
                            return {
                                ...o,
                                ...(newOrderStatus ? { order_status: newOrderStatus } : {}),
                                ...(newPaymentStatus ? { payment_status: newPaymentStatus } : {})
                            };
                        }
                        return o;
                    })
                );
                if (selectedOrder && selectedOrder.id === orderId) {
                    setSelectedOrder((prev) =>
                        prev
                            ? {
                                ...prev,
                                ...(newOrderStatus ? { order_status: newOrderStatus } : {}),
                                ...(newPaymentStatus ? { payment_status: newPaymentStatus } : {})
                            }
                            : null
                    );
                }
            } else {
                showToast(data.error || "Failed to update order", "error");
            }
        } catch {
            showToast("Error updating order", "error");
        } finally {
            setIsUpdatingStatus(false);
        }
    };

    // Delete order
    const handleDeleteOrder = async (orderId: number, ref: string) => {
        if (!confirm(`Are you sure you want to delete Order #${ref}?`)) return;

        try {
            const res = await fetch(`/api/orders/${orderId}`, { method: "DELETE" });
            const data = await res.json();
            if (res.ok && data.success) {
                showToast(`Order #${ref} deleted successfully`);
                setOrders((prev) => prev.filter((o) => o.id !== orderId));
                if (selectedOrder?.id === orderId) setSelectedOrder(null);
            } else {
                showToast(data.error || "Failed to delete order", "error");
            }
        } catch {
            showToast("Error deleting order", "error");
        }
    };

    // Copy Order Reference ID
    const handleCopyRef = (ref: string) => {
        navigator.clipboard.writeText(ref);
        setCopiedRef(ref);
        setTimeout(() => setCopiedRef(null), 2000);
        showToast(`Copied Order Ref: ${ref}`);
    };

    // Filtered orders
    const filteredOrders = useMemo(() => {
        return orders.filter((order) => {
            const matchesSearch =
                searchQuery === "" ||
                order.order_ref.toLowerCase().includes(searchQuery.toLowerCase()) ||
                order.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                order.customer_email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                order.customer_phone.includes(searchQuery) ||
                order.product_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (order.tracking_number && order.tracking_number.toLowerCase().includes(searchQuery.toLowerCase()));

            const matchesStatus = statusFilter === "all" || order.order_status === statusFilter;
            const matchesPayment = paymentFilter === "all" || order.payment_status === paymentFilter;

            return matchesSearch && matchesStatus && matchesPayment;
        });
    }, [orders, searchQuery, statusFilter, paymentFilter]);

    // Export Orders to CSV
    const exportToCSV = () => {
        if (orders.length === 0) return;
        const headers = ["Order Ref", "Customer Name", "Email", "Phone", "Product", "Quantity", "Total Amount", "Payment Method", "Payment Status", "Order Status", "Courier", "Tracking Number", "City", "Pincode", "Date"];
        const rows = filteredOrders.map(o => [
            o.order_ref,
            `"${o.customer_name}"`,
            o.customer_email,
            o.customer_phone,
            `"${o.product_name}"`,
            o.quantity,
            o.total_amount,
            o.payment_method,
            o.payment_status,
            o.order_status,
            `"${o.courier_name || ""}"`,
            `"${o.tracking_number || ""}"`,
            `"${o.city}"`,
            o.pincode,
            new Date(o.created_at).toISOString().split("T")[0]
        ]);

        const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `viros_orders_export_${new Date().toISOString().split("T")[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Metrics
    const metrics = useMemo(() => {
        const total = orders.length;
        const confirmed = orders.filter((o) => o.order_status === "confirmed").length;
        const processing = orders.filter((o) => o.order_status === "processing").length;
        const dispatched = orders.filter((o) => o.order_status === "dispatched").length;
        const delivered = orders.filter((o) => o.order_status === "delivered").length;
        const totalRevenue = orders
            .filter((o) => o.order_status !== "cancelled")
            .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

        return { total, confirmed, processing, dispatched, delivered, totalRevenue };
    }, [orders]);

    const getOrderStatusBadge = (status: string) => {
        const option = STATUS_OPTIONS.find((s) => s.value === status) || {
            label: status,
            color: "bg-gray-100 text-gray-800 border-gray-200"
        };
        return (
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${option.color}`}>
                <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                {option.label}
            </span>
        );
    };

    const getPaymentStatusBadge = (status: string) => {
        switch (status) {
            case "paid":
                return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">Paid / Verified</span>;
            case "pending_verification":
                return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">Pending Verification</span>;
            case "unpaid":
                return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">Unpaid</span>;
            case "refunded":
                return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-200">Refunded</span>;
            default:
                return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-gray-100 text-gray-700">{status}</span>;
        }
    };

    const dispatchInputClass =
        "w-full rounded-[10px] border border-gray-300 bg-white py-2 pl-9 pr-3 text-xs text-[#242424] outline-none transition placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15";

    return (
        <div className="space-y-3.5 pb-6 text-[#242424] sm:space-y-4">
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

            {/* Top Hero Header */}
            <section className="relative overflow-hidden rounded-[14px] border border-[#0078D4]/20 bg-[#04163b] px-4 py-3.5 text-white shadow-sm sm:px-5 sm:py-4">
                <div
                    className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full blur-2xl"
                    style={{
                        background:
                            "radial-gradient(circle, rgba(0,120,212,0.34) 0%, rgba(0,120,212,0) 72%)",
                    }}
                    aria-hidden
                />
                <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                            <ShoppingBag className="h-3 w-3" aria-hidden />
                            Orders &amp; Dispatch
                        </div>
                        <h1 className="mt-1.5 text-lg font-light tracking-tight text-white sm:text-xl">
                            Product Orders &amp; Hardware Bookings
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-300">
                            Manage Buy Now express orders, courier dispatch tracking numbers &amp; invoices.
                        </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void fetchOrders()}
                            disabled={isLoading}
                            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-50 sm:text-sm"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 text-[#38bdf8] ${isLoading ? "animate-spin" : ""}`} />
                            Refresh
                        </button>
                        <button
                            type="button"
                            onClick={exportToCSV}
                            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#0078D4] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] sm:text-sm"
                        >
                            <Download className="h-3.5 w-3.5" />
                            Export CSV
                        </button>
                    </div>
                </div>
            </section>

            {/* 1. METRICS OVERVIEW CARDS */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <div className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Total Bookings
                        </span>
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#0078D4]/10 text-[#0078D4]">
                            <ShoppingBag className="h-3.5 w-3.5" />
                        </span>
                    </div>
                    <span className="mt-1.5 block text-2xl font-semibold tracking-tight text-[#242424]">
                        {metrics.total}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-[#616161]">All time orders</span>
                </div>

                <div className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Confirmed
                        </span>
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#0078D4]/10 text-[#0078D4]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                        </span>
                    </div>
                    <span className="mt-1.5 block text-2xl font-semibold tracking-tight text-[#0078D4]">
                        {metrics.confirmed}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-[#616161]">OTP Verified</span>
                </div>

                <div className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Packing
                        </span>
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] bg-purple-500/10 text-purple-600">
                            <Clock className="h-3.5 w-3.5" />
                        </span>
                    </div>
                    <span className="mt-1.5 block text-2xl font-semibold tracking-tight text-purple-700">
                        {metrics.processing}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-[#616161]">Quality check</span>
                </div>

                <div className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Dispatched
                        </span>
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] bg-amber-500/10 text-amber-600">
                            <Truck className="h-3.5 w-3.5" />
                        </span>
                    </div>
                    <span className="mt-1.5 block text-2xl font-semibold tracking-tight text-amber-700">
                        {metrics.dispatched}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-[#616161]">With courier</span>
                </div>

                <div className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Delivered
                        </span>
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] bg-emerald-500/10 text-emerald-600">
                            <Package className="h-3.5 w-3.5" />
                        </span>
                    </div>
                    <span className="mt-1.5 block text-2xl font-semibold tracking-tight text-emerald-700">
                        {metrics.delivered}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-[#616161]">Complete</span>
                </div>

                <div className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                            Gross Value
                        </span>
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] bg-emerald-500/10 text-emerald-600">
                            <Wallet className="h-3.5 w-3.5" />
                        </span>
                    </div>
                    <span className="mt-1.5 block truncate text-xl font-semibold tracking-tight text-emerald-700">
                        ₹{metrics.totalRevenue.toLocaleString("en-IN")}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-[#616161]">Active orders</span>
                </div>
            </div>

            {/* 2. ORDERS TABLE & TOOLBAR */}
            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-sm">
                <div className="flex flex-col items-stretch justify-between gap-3 border-b border-gray-200/80 px-4 py-3.5 lg:flex-row lg:items-center">
                    <div>
                        <h2 className="text-sm font-semibold text-[#242424]">Customer Bookings</h2>
                        <p className="mt-0.5 text-xs text-[#616161]">
                            {isLoading ? "Loading orders…" : `Showing ${filteredOrders.length} order(s).`}
                        </p>
                    </div>

                    <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                        <div className="relative min-w-[240px] flex-1 sm:flex-initial lg:w-72">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616161]" />
                            <input
                                type="text"
                                placeholder="Search Order Ref, Customer, Phone, AWB..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full rounded-[10px] border border-gray-300 bg-white py-2 pl-9 pr-8 text-xs text-[#242424] outline-none transition placeholder:text-gray-400 focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery("")}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-[#242424]"
                                    aria-label="Clear search"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>

                        <div className="flex items-center gap-1.5 rounded-[10px] border border-gray-300 bg-white px-3 py-2">
                            <Filter className="h-3.5 w-3.5 text-[#616161]" />
                            <span className="text-xs font-semibold text-[#616161]">Status:</span>
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="cursor-pointer bg-transparent text-xs font-semibold text-[#242424] outline-none"
                            >
                                {STATUS_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex items-center gap-1.5 rounded-[10px] border border-gray-300 bg-white px-3 py-2">
                            <CreditCard className="h-3.5 w-3.5 text-[#616161]" />
                            <span className="text-xs font-semibold text-[#616161]">Payment:</span>
                            <select
                                value={paymentFilter}
                                onChange={(e) => setPaymentFilter(e.target.value)}
                                className="cursor-pointer bg-transparent text-xs font-semibold text-[#242424] outline-none"
                            >
                                {PAYMENT_STATUS_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                {isLoading ? (
                    <div className="space-y-3 p-12 text-center">
                        <RefreshCw className="mx-auto h-6 w-6 animate-spin text-[#0078D4]" />
                        <p className="text-xs font-semibold text-[#616161]">Loading customer orders...</p>
                    </div>
                ) : filteredOrders.length === 0 ? (
                    <div className="space-y-2 p-14 text-center">
                        <Package className="mx-auto h-10 w-10 text-gray-300" />
                        <h3 className="text-sm font-semibold text-[#242424]">No Orders Found</h3>
                        <p className="text-xs text-[#616161]">
                            No customer bookings match your current search or status filter.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-xs">
                            <thead>
                                <tr className="border-b border-gray-200/80 bg-[#F5F5F7]/80 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    <th className="px-4 py-2.5">Order Ref</th>
                                    <th className="px-4 py-2.5">Customer Details</th>
                                    <th className="px-4 py-2.5">Product &amp; Qty</th>
                                    <th className="px-4 py-2.5">Amount</th>
                                    <th className="px-4 py-2.5">Payment Status</th>
                                    <th className="px-4 py-2.5">Order Progress &amp; Dispatch</th>
                                    <th className="px-4 py-2.5">Date</th>
                                    <th className="px-4 py-2.5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {filteredOrders.map((order) => (
                                    <tr key={order.id} className="group transition-colors hover:bg-[#F5F5F7]/60">
                                        {/* Order Ref */}
                                        <td className="px-4 py-3 align-top font-mono font-semibold">
                                            <button
                                                type="button"
                                                onClick={() => handleCopyRef(order.order_ref)}
                                                className="flex cursor-pointer items-center gap-1 text-[#0078D4] hover:underline"
                                                title="Click to copy Reference ID"
                                            >
                                                #{order.order_ref}
                                                {copiedRef === order.order_ref ? (
                                                    <Check className="h-3 w-3 text-emerald-600" />
                                                ) : (
                                                    <Copy className="h-3 w-3 opacity-50" />
                                                )}
                                            </button>
                                            <span className="block font-sans text-[10px] text-[#616161]">
                                                ✓ 7-Digit OTP
                                            </span>
                                        </td>

                                        {/* Customer Details */}
                                        <td className="space-y-0.5 px-4 py-3 align-top">
                                            <strong className="block text-xs text-[#242424]">{order.customer_name}</strong>
                                            <div className="flex items-center gap-1 text-[11px] text-[#616161]">
                                                <Phone className="h-3 w-3 text-gray-400" /> {order.customer_phone}
                                            </div>
                                            <div className="max-w-[180px] truncate text-[11px] text-[#616161]">
                                                {order.customer_email}
                                            </div>
                                            <div className="flex items-center gap-1 text-[10px] text-gray-400">
                                                <MapPin className="h-3 w-3 text-gray-300" /> {order.city} ({order.pincode})
                                            </div>
                                        </td>

                                        {/* Product & Qty */}
                                        <td className="max-w-[200px] space-y-0.5 px-4 py-3 align-top">
                                            <strong className="line-clamp-1 block text-xs text-[#242424]">
                                                {order.product_name}
                                            </strong>
                                            <span className="block text-[11px] text-[#616161]">
                                                Qty: <strong className="text-[#242424]">{order.quantity}</strong> • {order.category || "Hardware"}
                                            </span>
                                        </td>

                                        {/* Amount & Method */}
                                        <td className="space-y-1 px-4 py-3 align-top">
                                            <span className="block text-sm font-semibold text-[#242424]">
                                                ₹{Number(order.total_amount || 0).toLocaleString("en-IN")}
                                            </span>
                                            <span className="inline-block rounded bg-[#F5F5F7] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#616161]">
                                                {order.payment_method}
                                            </span>
                                            {order.utr_number && (
                                                <div className="pt-0.5 font-mono text-[10px] font-semibold text-[#0078D4]">
                                                    UTR: {order.utr_number}
                                                </div>
                                            )}
                                        </td>

                                        {/* PAYMENT STATUS COLUMN */}
                                        <td className="space-y-1 px-4 py-3 align-top">
                                            <div>{getPaymentStatusBadge(order.payment_status)}</div>
                                            <select
                                                value={order.payment_status}
                                                onChange={(e) => handleUpdateOrder(order.id, undefined, e.target.value)}
                                                className="mt-1 cursor-pointer rounded-[8px] border border-gray-300 bg-white px-2 py-0.5 text-[11px] text-[#242424] outline-none focus:border-[#0078D4]"
                                            >
                                                <option value="paid">Paid / Verified</option>
                                                <option value="pending_verification">Pending Verification</option>
                                                <option value="unpaid">Unpaid</option>
                                                <option value="refunded">Refunded</option>
                                            </select>
                                        </td>

                                        {/* Order Progress Status with Dispatched Modal Trigger */}
                                        <td className="space-y-1 px-4 py-3 align-top">
                                            <div className="flex items-center gap-1.5">
                                                {getOrderStatusBadge(order.order_status)}
                                                {order.order_status === "dispatched" && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleStatusChange(order, "dispatched")}
                                                        title="Edit Tracking Details"
                                                        className="cursor-pointer p-0.5 text-gray-400 hover:text-[#0078D4]"
                                                    >
                                                        <Edit3 className="h-3 w-3" />
                                                    </button>
                                                )}
                                            </div>

                                            <select
                                                value={order.order_status}
                                                onChange={(e) => handleStatusChange(order, e.target.value)}
                                                className="mt-1 cursor-pointer rounded-[8px] border border-gray-300 bg-white px-2 py-0.5 text-[11px] text-[#242424] outline-none focus:border-[#0078D4]"
                                            >
                                                <option value="confirmed">Confirmed</option>
                                                <option value="processing">Processing/Packing</option>
                                                <option value="dispatched">Dispatched</option>
                                                <option value="out_for_delivery">Out for Delivery</option>
                                                <option value="delivered">Delivered</option>
                                                <option value="cancelled">Cancelled</option>
                                            </select>

                                            {/* Tracking Number Snippet */}
                                            {order.tracking_number && (
                                                <div className="pt-1">
                                                    <a
                                                        href={order.tracking_link || `/track-order?orderRef=${order.order_ref}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
                                                        title="Open tracking page"
                                                    >
                                                        <Truck className="h-2.5 w-2.5 text-emerald-600" />
                                                        {order.courier_name ? `${order.courier_name}: ` : ""}{order.tracking_number}
                                                    </a>
                                                </div>
                                            )}
                                        </td>

                                        {/* Date */}
                                        <td className="whitespace-nowrap px-4 py-3 align-top text-[11px] text-[#616161]">
                                            {new Date(order.created_at).toLocaleDateString("en-IN", {
                                                day: "2-digit",
                                                month: "short",
                                                year: "numeric"
                                            })}
                                            <span className="block text-[10px] text-gray-400">
                                                {new Date(order.created_at).toLocaleTimeString("en-IN", {
                                                    hour: "2-digit",
                                                    minute: "2-digit"
                                                })}
                                            </span>
                                        </td>

                                        {/* Actions */}
                                        <td className="px-4 py-3 align-top text-right">
                                            <div className="flex items-center justify-end gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedOrder(order)}
                                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-[#616161] transition hover:bg-[#0078D4]/10 hover:text-[#0078D4]"
                                                    title="View Full Order Slip"
                                                    aria-label="View Full Order Slip"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </button>

                                                <a
                                                    href={`https://wa.me/91${order.customer_phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hello ${order.customer_name}, regards from Viros Hardware regarding Order #${order.order_ref} (${order.product_name}). ${order.tracking_number ? `Your tracking number is ${order.tracking_number} (${order.courier_name || "Courier"}).` : ""}`)}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-emerald-600 transition hover:bg-emerald-50"
                                                    title="WhatsApp Customer"
                                                    aria-label="WhatsApp Customer"
                                                >
                                                    <MessageSquare className="h-4 w-4" />
                                                </a>

                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteOrder(order.id, order.order_ref)}
                                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-red-600 transition hover:bg-red-50"
                                                    title="Delete Order"
                                                    aria-label="Delete Order"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* POPUP MODAL: DISPATCH ORDER & CONSIGNMENT TRACKING DETAILS */}
            {dispatchModalOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => setDispatchModalOrder(null)}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative flex max-h-[min(92vh,760px)] w-full max-w-lg flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        {/* Modal Header */}
                        <div className="flex shrink-0 items-start justify-between gap-4 bg-[#04163b] px-5 py-4 text-white">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-white/15 bg-white/10 text-[#38bdf8]">
                                    <Truck className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                        Dispatch Tracking
                                    </p>
                                    <h3 className="text-base font-light tracking-tight text-white">
                                        Order #{dispatchModalOrder.order_ref}
                                    </h3>
                                    <p className="text-xs text-slate-300">
                                        Enter courier partner &amp; consignment tracking link
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDispatchModalOrder(null)}
                                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {/* Modal Form */}
                        <form onSubmit={handleSaveDispatchDetails} className="flex min-h-0 flex-1 flex-col">
                            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
                                {/* Order Quick Summary Card */}
                                <div className="flex items-start justify-between gap-3 rounded-[12px] border border-[#0078D4]/20 bg-[#0078D4]/5 p-3">
                                    <div>
                                        <strong className="block text-xs text-[#242424]">{dispatchModalOrder.customer_name}</strong>
                                        <span className="block text-[11px] text-[#616161]">
                                            Product: <strong className="text-[#242424]">{dispatchModalOrder.product_name}</strong> (Qty: {dispatchModalOrder.quantity})
                                        </span>
                                        <span className="block text-[11px] text-[#616161]">
                                            Location: {dispatchModalOrder.city} ({dispatchModalOrder.pincode})
                                        </span>
                                    </div>
                                    <span className="rounded-full border border-[#0078D4]/25 bg-white px-2.5 py-0.5 font-mono text-xs font-semibold text-[#0078D4]">
                                        #{dispatchModalOrder.order_ref}
                                    </span>
                                </div>

                                {/* 1. Courier Partner Input Field */}
                                <div className="space-y-1">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Courier / Logistics Partner *
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            list="courier-presets"
                                            required
                                            placeholder="e.g. Blue Dart, Delhivery, DTDC, Express Cargo, Speed Post"
                                            value={dispatchForm.courier_name}
                                            onChange={(e) => handleCourierOrAwbChange(e.target.value, dispatchForm.tracking_number)}
                                            className={`${dispatchInputClass} font-semibold`}
                                        />
                                        <Truck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616161]" />
                                        <datalist id="courier-presets">
                                            {COURIER_PRESETS.map((preset) => (
                                                <option key={preset.name} value={preset.name} />
                                            ))}
                                        </datalist>
                                    </div>
                                </div>

                                {/* 2. Tracking / AWB Number Input */}
                                <div className="space-y-1">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Tracking / AWB Number (Consignment No) *
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            required
                                            placeholder="e.g. 1234567890 / BD8392104"
                                            value={dispatchForm.tracking_number}
                                            onChange={(e) => handleCourierOrAwbChange(dispatchForm.courier_name, e.target.value)}
                                            className={`${dispatchInputClass} font-mono font-semibold uppercase`}
                                        />
                                        <Package className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616161]" />
                                    </div>
                                    <p className="text-[10px] text-[#616161]">
                                        Customer will receive this AWB code to track their package live.
                                    </p>
                                </div>

                                {/* 3. Direct Tracking Link / URL */}
                                <div className="space-y-1">
                                    <label className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        <span>Direct Courier Tracking Link (URL)</span>
                                        <span className="text-[10px] font-normal text-emerald-600">Auto-generated / Editable</span>
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="url"
                                            placeholder="https://www.bluedart.com/tracking?trackNumber=..."
                                            value={dispatchForm.tracking_link}
                                            onChange={(e) => setDispatchForm({ ...dispatchForm, tracking_link: e.target.value })}
                                            className={dispatchInputClass}
                                        />
                                        <LinkIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616161]" />
                                    </div>
                                </div>

                                {/* 4. Optional Dispatch Notes */}
                                <div className="space-y-1">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Dispatch Remarks / Internal Notes (Optional)
                                    </label>
                                    <textarea
                                        rows={2}
                                        placeholder="e.g. Shipped via Air Express Cargo. Expected delivery within 48 hours."
                                        value={dispatchForm.order_notes}
                                        onChange={(e) => setDispatchForm({ ...dispatchForm, order_notes: e.target.value })}
                                        className="w-full rounded-[10px] border border-gray-300 bg-white px-3 py-2 text-xs text-[#242424] outline-none transition focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15"
                                    />
                                </div>

                                {/* 5. Customer Notification Email Checkbox */}
                                <div className="flex items-center gap-2.5 rounded-[10px] border border-emerald-200 bg-emerald-50/70 p-3">
                                    <input
                                        type="checkbox"
                                        id="notify_customer"
                                        checked={dispatchForm.notify_customer}
                                        onChange={(e) => setDispatchForm({ ...dispatchForm, notify_customer: e.target.checked })}
                                        className="h-4 w-4 cursor-pointer rounded text-[#0078D4]"
                                    />
                                    <label htmlFor="notify_customer" className="cursor-pointer text-xs font-medium text-[#242424]">
                                        Send official <strong>Dispatch Notification Email</strong> with tracking link to{" "}
                                        <strong>{dispatchModalOrder.customer_email}</strong>
                                    </label>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5">
                                <button
                                    type="button"
                                    onClick={() => setDispatchModalOrder(null)}
                                    className="cursor-pointer rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-[#242424] transition hover:bg-gray-50 sm:text-sm"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSavingDispatch || !dispatchForm.tracking_number.trim()}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0078D4] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] disabled:opacity-50 sm:text-sm"
                                >
                                    <Send className="h-3.5 w-3.5" />
                                    {isSavingDispatch ? "Saving & Notifying..." : "Confirm & Mark Dispatched"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* 4. ORDER DETAILS & INVOICE SLIP MODAL */}
            {selectedOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => setSelectedOrder(null)}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="relative flex max-h-[min(92vh,820px)] w-full max-w-2xl flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        {/* Header */}
                        <div className="flex shrink-0 items-start justify-between gap-4 bg-[#04163b] px-5 py-4 text-white">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-white/15 bg-white/10 text-[#38bdf8]">
                                    <ShoppingBag className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                                        Order Slip
                                    </p>
                                    <h3 className="text-lg font-light tracking-tight text-white">
                                        Order #{selectedOrder.order_ref}
                                    </h3>
                                    <p className="text-xs text-slate-300">
                                        Placed on {new Date(selectedOrder.created_at).toLocaleString("en-IN")}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedOrder(null)}
                                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {/* Content */}
                        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 text-xs">
                            {/* Status & Payment Controls Strip */}
                            <div className="grid grid-cols-1 gap-4 rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-4 sm:grid-cols-2">
                                <div>
                                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Order Progress
                                    </span>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {getOrderStatusBadge(selectedOrder.order_status)}
                                        <select
                                            value={selectedOrder.order_status}
                                            onChange={(e) => handleStatusChange(selectedOrder, e.target.value)}
                                            disabled={isUpdatingStatus}
                                            className="cursor-pointer rounded-[8px] border border-gray-300 bg-white px-2 py-1 text-[11px] font-semibold text-[#242424] outline-none focus:border-[#0078D4]"
                                        >
                                            <option value="confirmed">Confirmed</option>
                                            <option value="processing">Processing/Packing</option>
                                            <option value="dispatched">Dispatched</option>
                                            <option value="out_for_delivery">Out for Delivery</option>
                                            <option value="delivered">Delivered</option>
                                            <option value="cancelled">Cancelled</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Payment Status
                                    </span>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {getPaymentStatusBadge(selectedOrder.payment_status)}
                                        <select
                                            value={selectedOrder.payment_status}
                                            onChange={(e) => handleUpdateOrder(selectedOrder.id, undefined, e.target.value)}
                                            disabled={isUpdatingStatus}
                                            className="cursor-pointer rounded-[8px] border border-gray-300 bg-white px-2 py-1 text-[11px] font-semibold text-[#242424] outline-none focus:border-[#0078D4]"
                                        >
                                            <option value="paid">Paid / Verified</option>
                                            <option value="pending_verification">Pending Verification</option>
                                            <option value="unpaid">Unpaid</option>
                                            <option value="refunded">Refunded</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {/* Consignment Tracking Info Strip */}
                            {selectedOrder.tracking_number && (
                                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-emerald-200 bg-emerald-50 p-3.5">
                                    <div>
                                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                                            Dispatch &amp; Tracking Details
                                        </span>
                                        <div className="mt-0.5 text-xs font-semibold text-[#242424]">
                                            {selectedOrder.courier_name || "Courier"}:{" "}
                                            <span className="font-mono text-emerald-800">{selectedOrder.tracking_number}</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {selectedOrder.tracking_link && (
                                            <a
                                                href={selectedOrder.tracking_link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
                                            >
                                                Track Online <ExternalLink className="h-3 w-3" />
                                            </a>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => handleStatusChange(selectedOrder, "dispatched")}
                                            className="cursor-pointer rounded-full border border-gray-300 bg-white px-3 py-1 text-[11px] font-semibold text-[#242424] transition hover:bg-gray-50"
                                        >
                                            Edit Tracking
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Item & Price Table */}
                            <div className="overflow-hidden rounded-[12px] border border-gray-200/80">
                                <div className="flex items-center justify-between border-b border-gray-200/80 bg-[#F5F5F7]/80 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    <span>Purchased Hardware</span>
                                    <span>Mode: {selectedOrder.payment_method.toUpperCase()}</span>
                                </div>
                                <table className="w-full">
                                    <tbody className="divide-y divide-gray-100">
                                        <tr>
                                            <td className="w-1/3 bg-[#F5F5F7]/50 p-3 font-semibold text-[#616161]">
                                                Product Name
                                            </td>
                                            <td className="p-3 font-semibold text-[#242424]">{selectedOrder.product_name}</td>
                                        </tr>
                                        <tr>
                                            <td className="bg-[#F5F5F7]/50 p-3 font-semibold text-[#616161]">Category</td>
                                            <td className="p-3 text-[#242424]">{selectedOrder.category || "Hardware"}</td>
                                        </tr>
                                        <tr>
                                            <td className="bg-[#F5F5F7]/50 p-3 font-semibold text-[#616161]">Quantity</td>
                                            <td className="p-3 font-semibold text-[#242424]">{selectedOrder.quantity} Unit(s)</td>
                                        </tr>
                                        <tr>
                                            <td className="bg-[#F5F5F7]/50 p-3 font-semibold text-[#616161]">Unit Price</td>
                                            <td className="p-3 text-[#242424]">{selectedOrder.unit_price || "Standard"}</td>
                                        </tr>
                                        <tr>
                                            <td className="bg-[#F5F5F7]/50 p-3 font-semibold text-[#616161]">
                                                Total Payable
                                            </td>
                                            <td className="p-3 text-base font-semibold text-emerald-700">
                                                ₹{Number(selectedOrder.total_amount || 0).toLocaleString("en-IN")}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td className="bg-[#F5F5F7]/50 p-3 font-semibold text-[#616161]">
                                                Payment Verification
                                            </td>
                                            <td className="p-3 font-semibold text-[#242424]">
                                                {getPaymentStatusBadge(selectedOrder.payment_status)}
                                            </td>
                                        </tr>
                                        {selectedOrder.utr_number && (
                                            <tr>
                                                <td className="bg-[#F5F5F7]/50 p-3 font-semibold text-[#616161]">
                                                    UPI / UTR Ref No
                                                </td>
                                                <td className="p-3 font-mono text-sm font-semibold text-[#0078D4]">
                                                    {selectedOrder.utr_number}
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Customer & Shipping Address */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="space-y-1.5 rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5">
                                    <strong className="block border-b border-gray-200/80 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Customer Info
                                    </strong>
                                    <p><strong>Name:</strong> {selectedOrder.customer_name}</p>
                                    <p><strong>Email:</strong> {selectedOrder.customer_email}</p>
                                    <p><strong>Phone:</strong> {selectedOrder.customer_phone}</p>
                                    {selectedOrder.company_name && <p><strong>Company:</strong> {selectedOrder.company_name}</p>}
                                    {selectedOrder.gstin && <p><strong>GSTIN:</strong> {selectedOrder.gstin}</p>}
                                </div>

                                <div className="space-y-1.5 rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5">
                                    <strong className="block border-b border-gray-200/80 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                        Delivery Destination
                                    </strong>
                                    <p className="text-[#242424]">{selectedOrder.delivery_address}</p>
                                    <p className="font-medium text-[#242424]">
                                        {selectedOrder.city} {selectedOrder.state ? `, ${selectedOrder.state}` : ""} - {selectedOrder.pincode}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Sticky Modal Footer */}
                        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-gray-200/80 bg-[#F5F5F7]/70 px-5 py-3.5">
                            <Link
                                href={`/track-order?orderRef=${selectedOrder.order_ref}`}
                                target="_blank"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0078D4] hover:underline"
                            >
                                <ExternalLink className="h-3.5 w-3.5" /> Open Public Tracking Page
                            </Link>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => window.print()}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-[#242424] transition hover:bg-gray-50 sm:text-sm"
                                >
                                    <Printer className="h-3.5 w-3.5" /> Print Slip
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSelectedOrder(null)}
                                    className="cursor-pointer rounded-full bg-[#0078D4] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#106ebe] sm:text-sm"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
