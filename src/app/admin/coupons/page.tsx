import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin";
import { isAdminSession } from "@/lib/adminAuth";
import { listCoupons } from "@/lib/storeDb";
import type { Coupon } from "@/lib/orderPricing";
import CouponManager from "./CouponManager";

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
  if (!(await isAdminSession())) redirect("/admin/login");

  let coupons: Coupon[] = [];
  let loadError = "";
  try {
    coupons = await listCoupons();
  } catch (error) {
    console.error("Unable to load coupons", error);
    loadError = "Could not load coupons. If this is a new feature on this database, run npm run db:setup.";
  }

  return (
    <main className="min-h-screen bg-neutral-950 px-4 py-8 text-neutral-100">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase text-emerald-400">Admin console</p>
            <h1 className="mt-1 text-3xl font-black uppercase">Coupons</h1>
          </div>
          <AdminNav current="Coupons" />
        </div>
        {loadError ? <p className="text-sm text-red-400">{loadError}</p> : <CouponManager coupons={coupons} />}
      </div>
    </main>
  );
}
