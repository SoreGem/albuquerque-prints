"use client";

import { useEffect, useState } from "react";
import { AdminNav } from "@/components/admin";
import type { AdminOrder, OrderStatus, StoreOrder } from "@/types";
import { ORDER_STATUSES } from "@/types";
import { formatCover } from "@/lib";
import { codBalance, orderTotal } from "@/lib/orderPricing";
import { formatAddress } from "@/lib/customerValidation";

/** Label and colour for the confirmation email's state on an order card. */
function emailBadge(order: AdminOrder) {
  const email = order.confirmation_email;
  if (!email) {
    const confirmed = order.status !== "cancelled" && (order.payment_method === "manual" || order.payment_status === "paid");
    return confirmed
      ? { label: "Email not sent", tone: "border-yellow-400/50 text-yellow-400" }
      : { label: "Email after payment", tone: "border-neutral-700 text-neutral-500" };
  }
  if (email.status === "sent") return { label: email.attempts > 1 ? `Email sent (${email.attempts} tries)` : "Email sent", tone: "border-emerald-500/50 text-emerald-400" };
  if (email.status === "failed") return { label: "Email failed", tone: "border-red-500/50 text-red-400" };
  return { label: "Email sending", tone: "border-neutral-600 text-neutral-400" };
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: "Awaiting payment",
  received: "Received",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const PAYMENT_BADGES: Record<string, string> = {
  paid: "border-emerald-500/50 text-emerald-400",
  unpaid: "border-yellow-400/50 text-yellow-400",
  failed: "border-red-500/50 text-red-400",
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState("");
  const [emailing, setEmailing] = useState("");
  const [notice, setNotice] = useState("");

  async function resendEmail(order: AdminOrder) {
    setError("");
    setNotice("");
    setEmailing(order.tracking_code);
    try {
      const response = await fetch(`/api/admin/orders/${encodeURIComponent(order.tracking_code)}/email`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) setError(data.error || "Unable to send the email.");
      else setNotice(`${order.tracking_code}: ${data.message}`);
      await loadOrders();
    } catch {
      setError("Unable to send the email.");
    } finally {
      setEmailing("");
    }
  }

  async function loadOrders() {
    setError("");
    const response = await fetch("/api/admin/orders");
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Unable to load orders.");
      return;
    }
    setOrders(data);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/orders")
      .then((response) => response.json().then((data) => ({ response, data })))
      .then(({ response, data }) => {
        if (!active) return;
        if (!response.ok) setError(data.error || "Unable to load orders.");
        else setOrders(data);
      })
      .catch(() => {
        if (active) setError("Unable to load orders.");
      });
    return () => { active = false; };
  }, []);

  async function updateStatus(order: StoreOrder, status: string, courierName: string, trackingUrl: string) {
    setSaving(order.tracking_code);
    const response = await fetch(`/api/admin/orders/${encodeURIComponent(order.tracking_code)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, courierName, trackingUrl }),
    });
    if (!response.ok) {
      const data = await response.json();
      setError(data.error || "Unable to update order.");
    } else {
      await loadOrders();
    }
    setSaving("");
  }

  return (
    <main className="min-h-screen bg-neutral-950 px-4 py-8 text-neutral-100">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase text-emerald-400">Admin console</p>
            <h1 className="mt-1 text-3xl font-black uppercase">Orders</h1>
          </div>
          <AdminNav current="Orders" />
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {ORDER_STATUSES.map((status) => [STATUS_LABELS[status], status]).map(([label, status]) => (
            <div key={status} className="border border-neutral-800 bg-neutral-900 p-4">
              <p className="text-[10px] font-mono uppercase text-neutral-500">{label}</p>
              <p className="mt-1 text-2xl font-black text-yellow-400">{orders.filter((order) => order.status === status).length}</p>
            </div>
          ))}
        </div>

        {error && <p className="mb-4 text-sm text-red-400">{error}</p>}
        {notice && <p className="mb-4 text-sm text-emerald-400">{notice}</p>}
        {orders.length === 0 && !error && <p className="border border-dashed border-neutral-800 py-16 text-center text-sm text-neutral-500">No orders yet.</p>}

        <div className="space-y-4">
          {orders.map((order) => (
            <article key={order.id} className="border border-neutral-800 bg-neutral-900 p-4 sm:p-5">
              <div className="grid gap-5 lg:grid-cols-[1fr_240px]">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs text-yellow-400">{order.tracking_code}</p>
                      <p className="mt-1 font-bold">{order.customer.name}</p>
                    </div>
                    <p className="text-right text-sm font-mono text-white">
                      ₹{orderTotal(order)}
                      {order.discount > 0 && (
                        <span className="block text-[10px] text-emerald-400">
                          −₹{order.discount} {order.coupon_code ?? "coupon"}
                        </span>
                      )}
                    </p>
                  </div>
                  <p className="mt-2 flex flex-wrap gap-2 text-[10px] font-mono uppercase">
                    <span className={`border px-2 py-0.5 ${PAYMENT_BADGES[order.payment_status] ?? "border-neutral-700"}`}>
                      {order.payment_status}
                    </span>
                    <span className="border border-neutral-700 px-2 py-0.5 text-neutral-400">
                      {order.payment_method === "manual"
                        ? "Manual payment"
                        : order.payment_plan === "cod"
                          ? `COD · ₹${order.online_amount} advance`
                          : "Razorpay"}
                    </span>
                    {order.payment_plan === "cod" && order.payment_status === "paid" && order.status !== "cancelled" && (
                      <span className="border border-yellow-400/60 bg-yellow-400/10 px-2 py-0.5 text-yellow-300">
                        {order.status === "delivered" ? "Cash collected" : "Collect"} ₹{codBalance(order)}
                      </span>
                    )}
                    {order.razorpay_payment_id && (
                      <span className="border border-neutral-700 px-2 py-0.5 normal-case text-neutral-400">{order.razorpay_payment_id}</span>
                    )}
                  </p>
                  <p className="mt-2 text-xs text-neutral-400">{order.customer.email} · {order.customer.phone}</p>
                  <p className="mt-1 text-xs text-neutral-400">{formatAddress(order.customer)}</p>
                  <EmailStatus order={order} sending={emailing === order.tracking_code} onResend={resendEmail} />
                  <div className="mt-4 space-y-1">
                    {order.items.map((item, index) => (
                      <p key={`${item.posterId}-${item.size}-${item.frame}-${index}`} className="text-xs text-neutral-300">
                        {item.quantity}× {item.title} — {item.size} / {formatCover(item.frame)}
                      </p>
                    ))}
                  </div>
                  <p className="mt-3 text-[10px] font-mono text-neutral-600">{new Date(order.created_at).toLocaleString()}</p>
                </div>

                <StatusEditor order={order} saving={saving === order.tracking_code} onSave={updateStatus} />
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}

function EmailStatus({
  order,
  sending,
  onResend,
}: {
  order: AdminOrder;
  sending: boolean;
  onResend: (order: AdminOrder) => Promise<void>;
}) {
  const badge = emailBadge(order);
  const confirmed = order.status !== "cancelled" && (order.payment_method === "manual" || order.payment_status === "paid");
  const sentBefore = order.confirmation_email?.status === "sent";
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase">
      <span
        className={`border px-2 py-0.5 ${badge.tone}`}
        title={order.confirmation_email?.last_error ?? undefined}
      >
        {badge.label}
      </span>
      {confirmed && (
        <button
          type="button"
          disabled={sending}
          onClick={() => {
            if (!sentBefore || confirm(`Send the confirmation email for ${order.tracking_code} again to ${order.customer.email}?`)) {
              void onResend(order);
            }
          }}
          className="border border-neutral-700 px-2 py-0.5 normal-case text-neutral-300 hover:border-yellow-400 disabled:opacity-50"
        >
          {sending ? "Sending..." : sentBefore ? "Resend email" : "Send email"}
        </button>
      )}
      {order.confirmation_email?.status === "failed" && order.confirmation_email.last_error && (
        <span className="w-full normal-case text-red-400/80">{order.confirmation_email.last_error.slice(0, 160)}</span>
      )}
    </div>
  );
}

function StatusEditor({
  order,
  saving,
  onSave,
}: {
  order: StoreOrder;
  saving: boolean;
  onSave: (order: StoreOrder, status: string, courierName: string, trackingUrl: string) => Promise<void>;
}) {
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [courierName, setCourierName] = useState(order.courier_name || "");
  const [trackingUrl, setTrackingUrl] = useState(order.tracking_url || "");
  return (
    <div className="space-y-2 border-t border-neutral-800 pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
      <label className="block text-[10px] font-mono uppercase text-neutral-500">
        Status
        <select value={status} onChange={(event) => setStatus(event.target.value as OrderStatus)} className="mt-1 w-full border border-neutral-700 bg-neutral-950 px-2 py-2 text-sm text-white">
          {ORDER_STATUSES.map((value) => (
            <option key={value} value={value}>{STATUS_LABELS[value]}</option>
          ))}
        </select>
      </label>
      <input value={courierName} onChange={(event) => setCourierName(event.target.value)} placeholder="Courier name" className="w-full border border-neutral-700 bg-neutral-950 px-2 py-2 text-xs" />
      <input value={trackingUrl} onChange={(event) => setTrackingUrl(event.target.value)} placeholder="Courier tracking URL" className="w-full border border-neutral-700 bg-neutral-950 px-2 py-2 text-xs" />
      <button type="button" disabled={saving} onClick={() => onSave(order, status, courierName, trackingUrl)} className="w-full bg-emerald-500 py-2 text-xs font-bold text-neutral-950 disabled:opacity-60">
        {saving ? "Saving..." : "Update order"}
      </button>
    </div>
  );
}
