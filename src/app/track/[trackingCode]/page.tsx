"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, PackageCheck, PackageSearch, Truck } from "lucide-react";
import { StoreNavigationMenu } from "@/components/layout";

const steps = [
  { key: "received", label: "Received" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
] as const;

export default function TrackingResultPage({
  params,
}: {
  params: Promise<{ trackingCode: string }>;
}) {
  const [trackingCode, setTrackingCode] = useState("");
  const [order, setOrder] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    params.then(({ trackingCode: code }) => {
      setTrackingCode(code);
      fetch(`/api/track/${encodeURIComponent(code)}`)
        .then(async (response) => {
          const data = await response.json();
          if (!response.ok) throw new Error(data.error || "Order not found.");
          if (active) setOrder(data);
        })
        .catch((reason: unknown) => {
          if (active) setError(reason instanceof Error ? reason.message : "Unable to load order.");
        });
    });
    return () => {
      active = false;
    };
  }, [params]);

  if (error) {
    return (
      <main className="relative min-h-[70vh] px-4 py-16 grid place-items-center bg-neutral-950 text-neutral-100">
        <div className="absolute right-4 top-4">
          <StoreNavigationMenu />
        </div>
        <div className="max-w-md text-center space-y-4">
          <PackageSearch className="mx-auto h-12 w-12 text-neutral-600" />
          <h1 className="text-2xl font-black uppercase">Order not found</h1>
          <p className="text-sm text-neutral-400">{error}</p>
          <Link href="/track" className="inline-block bg-yellow-400 px-5 py-3 text-xs font-black uppercase text-neutral-950">Try another code</Link>
        </div>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="min-h-[70vh] bg-neutral-950 px-4 py-6 font-mono text-neutral-400">
        <div className="mb-8 flex justify-end">
          <StoreNavigationMenu />
        </div>
        Loading tracking details...
      </main>
    );
  }

  const status = String(order.status);
  const activeIndex = steps.findIndex((step) => step.key === status);
  const awaitingPayment = status === "pending_payment";
  const cancelled = status === "cancelled";

  return (
    <main className="min-h-[70vh] bg-neutral-950 px-4 py-12 text-neutral-100">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link href="/track" className="text-xs font-mono uppercase text-neutral-500 hover:text-white">← Track another order</Link>
          <StoreNavigationMenu />
        </div>
        <div className="border border-neutral-800 bg-neutral-900 p-5 sm:p-8">
          <div className="flex items-center gap-3">
            {status === "delivered" ? <PackageCheck className="h-9 w-9 text-emerald-400" /> : <Truck className="h-9 w-9 text-yellow-400" />}
            <div>
              <p className="text-xs font-mono uppercase text-neutral-500">Tracking code</p>
              <h1 className="font-mono text-xl font-bold text-white">{trackingCode}</h1>
            </div>
          </div>
          {awaitingPayment && (
            <p className="mt-6 border border-yellow-400/40 bg-yellow-400/5 p-3 text-sm text-yellow-300">
              {order.payment_status === "failed"
                ? "The last payment attempt failed. This order will be processed once payment is completed."
                : "Awaiting payment confirmation. This page updates once your payment is confirmed."}
            </p>
          )}
          {cancelled && (
            <p className="mt-6 border border-red-500/40 bg-red-500/5 p-3 text-sm text-red-300">
              This order has been cancelled. Contact us if you have any questions.
            </p>
          )}
          <div className="mt-8 grid grid-cols-4 gap-1">
            {steps.map((step, index) => {
              const complete = index <= activeIndex;
              return (
                <div key={step.key} className="text-center">
                  <div className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full border ${complete ? "border-emerald-400 bg-emerald-400 text-neutral-950" : "border-neutral-700 bg-neutral-950 text-neutral-600"}`}>
                    {complete ? <Check className="h-4 w-4" /> : index + 1}
                  </div>
                  <p className={`mt-2 text-[10px] font-mono uppercase ${complete ? "text-emerald-400" : "text-neutral-600"}`}>{step.label}</p>
                </div>
              );
            })}
          </div>
          {typeof order.courier_name === "string" && (
            <p className="mt-8 text-sm text-neutral-400">Courier: <span className="text-white">{order.courier_name}</span></p>
          )}
          {typeof order.tracking_url === "string" && (
            <a href={order.tracking_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm text-yellow-400 underline">Open courier tracking</a>
          )}
        </div>
      </div>
    </main>
  );
}
