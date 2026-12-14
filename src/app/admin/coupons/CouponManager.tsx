"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { describeCoupon, type Coupon, type CouponKind } from "@/lib/orderPricing";

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

function couponState(coupon: Coupon) {
  if (!coupon.is_active) return { label: "Off", tone: "border-neutral-600 text-neutral-400" };
  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
    return { label: "Expired", tone: "border-red-500/50 text-red-400" };
  }
  if (coupon.usage_limit !== null && coupon.times_used >= coupon.usage_limit) {
    return { label: "Used up", tone: "border-red-500/50 text-red-400" };
  }
  return { label: "Active", tone: "border-emerald-500/50 text-emerald-400" };
}

const inputClass =
  "mt-1 w-full border border-neutral-700 bg-neutral-950 px-2 py-2 text-sm text-white outline-none focus:border-yellow-400";

export default function CouponManager({ coupons }: { coupons: Coupon[] }) {
  const router = useRouter();
  const [kind, setKind] = useState<CouponKind>("percent");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyCode, setBusyCode] = useState("");

  async function createCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setError("");
    setSaving(true);
    try {
      const response = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: form.get("code"),
          kind,
          value: form.get("value"),
          minOrder: form.get("minOrder"),
          maxDiscount: form.get("maxDiscount"),
          usageLimit: form.get("usageLimit"),
          expiresAt: form.get("expiresAt"),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to create coupon.");
      formElement.reset();
      setKind("percent");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to create coupon.");
    } finally {
      setSaving(false);
    }
  }

  async function changeCoupon(code: string, request: RequestInit) {
    setError("");
    setBusyCode(code);
    try {
      const response = await fetch(`/api/admin/coupons/${encodeURIComponent(code)}`, request);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update coupon.");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update coupon.");
    } finally {
      setBusyCode("");
    }
  }

  return (
    <div className="space-y-8">
      <form onSubmit={createCoupon} className="border border-neutral-800 bg-neutral-900 p-5">
        <h2 className="mb-4 font-mono text-xs uppercase text-yellow-400">New coupon</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-[10px] font-mono uppercase text-neutral-500">
            Code
            <input name="code" required maxLength={30} placeholder="WELCOME10" className={`${inputClass} font-mono uppercase`} />
          </label>
          <label className="block text-[10px] font-mono uppercase text-neutral-500">
            Discount type
            <select value={kind} onChange={(event) => setKind(event.target.value as CouponKind)} className={inputClass}>
              <option value="percent">Percent off (%)</option>
              <option value="flat">Flat amount off (₹)</option>
            </select>
          </label>
          <label className="block text-[10px] font-mono uppercase text-neutral-500">
            {kind === "percent" ? "Percent (1–100)" : "Amount (₹)"}
            <input name="value" type="number" required min={1} max={kind === "percent" ? 100 : undefined} step={1} className={inputClass} />
          </label>
          {kind === "percent" && (
            <label className="block text-[10px] font-mono uppercase text-neutral-500">
              Max discount (₹, optional)
              <input name="maxDiscount" type="number" min={1} step={1} placeholder="No cap" className={inputClass} />
            </label>
          )}
          <label className="block text-[10px] font-mono uppercase text-neutral-500">
            Minimum order (₹)
            <input name="minOrder" type="number" min={0} step={1} placeholder="0" className={inputClass} />
          </label>
          <label className="block text-[10px] font-mono uppercase text-neutral-500">
            Usage limit (optional)
            <input name="usageLimit" type="number" min={1} step={1} placeholder="Unlimited" className={inputClass} />
          </label>
          <label className="block text-[10px] font-mono uppercase text-neutral-500">
            Valid until (optional)
            <input name="expiresAt" type="date" className={inputClass} />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="submit" disabled={saving} className="bg-emerald-500 px-5 py-2 text-xs font-bold text-neutral-950 disabled:opacity-60">
            {saving ? "Creating..." : "Create coupon"}
          </button>
          <p className="text-[11px] text-neutral-500">
            A coupon works as soon as it is created. Uses are counted when an order with it is paid.
          </p>
        </div>
      </form>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {coupons.length === 0 ? (
        <p className="border border-dashed border-neutral-800 py-12 text-center text-sm text-neutral-500">
          No coupons yet. The coupon box on checkout is ready; codes start working once you create them here.
        </p>
      ) : (
        <div className="overflow-x-auto border border-neutral-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-900 font-mono text-[10px] uppercase text-neutral-500">
              <tr>
                <th className="px-3 py-2 font-normal">Code</th>
                <th className="px-3 py-2 font-normal">Discount</th>
                <th className="px-3 py-2 font-normal">Min order</th>
                <th className="px-3 py-2 font-normal">Used</th>
                <th className="px-3 py-2 font-normal">Valid until</th>
                <th className="px-3 py-2 font-normal">Status</th>
                <th className="px-3 py-2 font-normal" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {coupons.map((coupon) => {
                const state = couponState(coupon);
                const busy = busyCode === coupon.code;
                return (
                  <tr key={coupon.code} className="bg-neutral-950">
                    <td className="px-3 py-2 font-mono font-bold text-yellow-400">{coupon.code}</td>
                    <td className="px-3 py-2 text-white">{describeCoupon(coupon)}</td>
                    <td className="px-3 py-2 text-neutral-400">{coupon.min_order ? `₹${coupon.min_order}` : "—"}</td>
                    <td className="px-3 py-2 text-neutral-400">
                      {coupon.times_used}
                      {coupon.usage_limit !== null && ` / ${coupon.usage_limit}`}
                    </td>
                    <td className="px-3 py-2 text-neutral-400">
                      {coupon.expires_at ? dateFormat.format(new Date(coupon.expires_at)) : "No expiry"}
                    </td>
                    <td className="px-3 py-2">
                      <span className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${state.tone}`}>{state.label}</span>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            changeCoupon(coupon.code, {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ isActive: !coupon.is_active }),
                            })
                          }
                          className="border border-neutral-700 px-2 py-1 text-[11px] text-neutral-200 hover:border-yellow-400 disabled:opacity-50"
                        >
                          {coupon.is_active ? "Turn off" : "Turn on"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          aria-label={`Delete ${coupon.code}`}
                          onClick={() => {
                            if (confirm(`Delete coupon ${coupon.code}? Orders that used it keep their discount.`)) {
                              void changeCoupon(coupon.code, { method: "DELETE" });
                            }
                          }}
                          className="border border-neutral-700 px-2 py-1 text-neutral-400 hover:border-red-500 hover:text-red-400 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
