import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AlertTriangle, CheckCircle2, ChevronDown, CircleDashed, ExternalLink } from "lucide-react";
import { AdminNav } from "@/components/admin";
import { isAdminSession } from "@/lib/adminAuth";
import { getRazorpayConfig } from "@/lib/razorpay";
import {
  getRazorpayPaymentSummary,
  getWebhookActivity,
  type RazorpayPaymentSummary,
  type WebhookActivity,
} from "@/lib/storeDb";
import { STORE_DETAILS } from "@/constants";
import { POLICY_PAGES } from "@/constants/policies";
import type { PaymentStatus } from "@/types";

export const dynamic = "force-dynamic";

const PAYMENT_BADGES: Record<PaymentStatus, string> = {
  paid: "border-emerald-500/50 text-emerald-400",
  unpaid: "border-yellow-400/50 text-yellow-400",
  failed: "border-red-500/50 text-red-400",
};

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
// Workers run in UTC, so show times in the store's own time zone.
const dateTime = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

function formatDate(iso: string) {
  return dateTime.format(new Date(iso));
}

function maskKey(keyId: string) {
  return keyId.length <= 12 ? keyId : `${keyId.slice(0, 12)}••••${keyId.slice(-4)}`;
}

function Tile({ label, value, tone = "text-white" }: { label: string; value: React.ReactNode; tone?: string }) {
  return (
    <div className="border border-neutral-800 bg-neutral-900 p-4">
      <p className="text-[10px] font-mono uppercase text-neutral-500">{label}</p>
      <p className={`mt-1 truncate text-lg font-black ${tone}`}>{value}</p>
    </div>
  );
}

function Step({ done, title, children }: { done: boolean; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3 border border-neutral-800 bg-neutral-900 p-4">
      {done ? (
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
      ) : (
        <CircleDashed className="mt-0.5 h-5 w-5 shrink-0 text-neutral-500" />
      )}
      <div className="space-y-1 text-sm">
        <p className={`font-bold ${done ? "text-emerald-300" : "text-white"}`}>{title}</p>
        <div className="text-xs leading-relaxed text-neutral-400">{children}</div>
      </div>
    </li>
  );
}

function Code({ children }: { children: React.ReactNode }) {
  return (
    <pre className="mt-2 overflow-x-auto border border-neutral-800 bg-neutral-950 p-3 font-mono text-[11px] text-neutral-300">
      {children}
    </pre>
  );
}

function WebhookStatus({
  configured,
  activity,
  isLocal,
}: {
  configured: boolean;
  activity: { accepted: WebhookActivity | null; rejected: WebhookActivity | null } | null;
  isLocal: boolean;
}) {
  const accepted = activity?.accepted ?? null;
  const rejected = activity?.rejected ?? null;
  const rejectedIsLatest = rejected && (!accepted || rejected.at > accepted.at);

  let tone = "border-neutral-800 text-neutral-300";
  let headline: string;
  let detail: string;

  if (!configured) {
    tone = "border-yellow-400/40 text-yellow-200";
    headline = "Webhook secret not set";
    detail =
      "Payments still work, but if a customer closes the browser right after paying, the order stays “awaiting payment” until you check it. Set RAZORPAY_WEBHOOK_SECRET (step 4 below).";
  } else if (rejectedIsLatest) {
    tone = "border-red-500/50 text-red-300";
    headline = `Last webhook rejected · ${formatDate(rejected.at)}`;
    detail =
      "Razorpay reached the site but the signature did not match. The secret in the Razorpay webhook settings must be exactly the same as RAZORPAY_WEBHOOK_SECRET on Cloudflare.";
  } else if (accepted) {
    tone = "border-emerald-500/40 text-emerald-300";
    headline = `Last webhook received · ${formatDate(accepted.at)}`;
    detail = `Event: ${accepted.event}. Razorpay is reaching this site.`;
  } else {
    headline = "Secret set · no webhook received yet";
    detail = isLocal
      ? "Expected on localhost: Razorpay cannot reach your computer. Payments are still confirmed from the browser. Check this again on the live site."
      : "Place a test payment. If nothing shows up here, check the webhook URL and events in the Razorpay dashboard.";
  }

  return (
    <div className={`border bg-neutral-900 p-4 ${tone}`}>
      <p className="flex items-center gap-2 text-sm font-bold">
        {rejectedIsLatest || !configured ? <AlertTriangle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
        {headline}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-neutral-400">{detail}</p>
    </div>
  );
}

function RecentPayments({ summary }: { summary: RazorpayPaymentSummary }) {
  if (summary.recent.length === 0) {
    return (
      <p className="border border-dashed border-neutral-800 py-10 text-center text-sm text-neutral-500">
        No Razorpay orders yet. Place a test order to see it here.
      </p>
    );
  }
  return (
    <div className="overflow-x-auto border border-neutral-800">
      <table className="w-full text-left text-xs">
        <thead className="bg-neutral-900 font-mono text-[10px] uppercase text-neutral-500">
          <tr>
            <th className="px-3 py-2 font-normal">Order</th>
            <th className="px-3 py-2 font-normal">Customer</th>
            <th className="px-3 py-2 text-right font-normal">Charged online</th>
            <th className="px-3 py-2 font-normal">Payment</th>
            <th className="px-3 py-2 font-normal">Razorpay payment ID</th>
            <th className="px-3 py-2 font-normal">Date</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-800">
          {summary.recent.map((order) => (
            <tr key={order.id} className="bg-neutral-950">
              <td className="px-3 py-2 font-mono text-yellow-400">{order.tracking_code}</td>
              <td className="px-3 py-2 text-neutral-300">{order.customer.name}</td>
              <td className="px-3 py-2 text-right font-mono text-white">
                {rupees.format(order.online_amount)}
                {order.payment_plan === "cod" && <span className="block text-[10px] text-yellow-400">COD advance</span>}
              </td>
              <td className="px-3 py-2">
                <span className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${PAYMENT_BADGES[order.payment_status]}`}>
                  {order.payment_status}
                </span>
              </td>
              <td className="px-3 py-2 font-mono text-neutral-400">{order.razorpay_payment_id ?? "—"}</td>
              <td className="px-3 py-2 text-neutral-500">{formatDate(order.paid_at ?? order.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function AdminPaymentsPage() {
  if (!(await isAdminSession())) redirect("/admin/login");

  const razorpay = getRazorpayConfig();
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "your-site";
  const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (isLocal ? "http" : "https");
  const siteUrl = `${protocol}://${host}`;
  const webhookUrl = `${siteUrl}/api/payments/razorpay/webhook`;
  const contactComplete = Boolean(STORE_DETAILS.email && STORE_DETAILS.phoneDisplay && STORE_DETAILS.location);

  // The setup guide must still render if the database is unreachable.
  let summary: RazorpayPaymentSummary | null = null;
  let webhookActivity: Awaited<ReturnType<typeof getWebhookActivity>> | null = null;
  let loadError = "";
  try {
    [summary, webhookActivity] = await Promise.all([getRazorpayPaymentSummary(), getWebhookActivity()]);
  } catch (error) {
    console.error("Unable to load payment activity", error);
    loadError = "Could not load payment activity from the database.";
  }

  const isLive = razorpay?.mode === "live";

  return (
    <main className="min-h-screen bg-neutral-950 px-4 py-8 text-neutral-100">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase text-emerald-400">Admin console</p>
            <h1 className="mt-1 text-3xl font-black uppercase">Payments</h1>
          </div>
          <AdminNav current="Payments" />
        </div>

        {/* Connection */}
        <section className="mb-4 grid gap-3 sm:grid-cols-3">
          <Tile
            label="Razorpay"
            value={razorpay ? "Connected" : "Not connected"}
            tone={razorpay ? "text-emerald-400" : "text-yellow-400"}
          />
          <Tile label="Mode" value={razorpay ? (isLive ? "Live" : "Test") : "—"} tone={isLive ? "text-emerald-400" : "text-white"} />
          <Tile label="Key ID" value={<span className="font-mono text-sm">{razorpay ? maskKey(razorpay.keyId) : "—"}</span>} />
        </section>

        {!razorpay && (
          <p className="mb-8 border border-yellow-400/40 bg-yellow-400/5 p-4 text-sm text-yellow-200">
            Online payments are off. Customers can still place orders; they are marked
            &ldquo;Manual payment&rdquo; and you collect payment yourself. Complete the setup steps below to switch on Razorpay.
          </p>
        )}

        {razorpay && !isLive && (
          <p className="mb-8 border border-yellow-400/40 bg-yellow-400/5 p-4 text-sm text-yellow-200">
            <strong>Test mode:</strong> no real money is collected. Customers can check out, but only Razorpay test
            payments will succeed. Switch to live keys once Razorpay activates your account (step 5 below).
          </p>
        )}

        {razorpay && (
          <>
            {/* Webhook */}
            <h2 className="mb-3 mt-8 font-mono text-xs uppercase text-yellow-400">Webhook</h2>
            <WebhookStatus configured={Boolean(razorpay.webhookSecret)} activity={webhookActivity} isLocal={isLocal} />

            {/* Activity */}
            <div className="mb-3 mt-8 flex flex-wrap items-end justify-between gap-2">
              <h2 className="font-mono text-xs uppercase text-yellow-400">Payment activity</h2>
              <Link href="/admin/orders" className="text-xs text-neutral-400 underline-offset-2 hover:text-yellow-400 hover:underline">
                Manage orders →
              </Link>
            </div>
            {loadError && <p className="mb-4 text-sm text-red-400">{loadError}</p>}
            {summary && (
              <>
                <section className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  <Tile label="Collected online" value={rupees.format(summary.paidTotal)} tone="text-emerald-400" />
                  <Tile label="COD cash to collect" value={rupees.format(summary.codDue)} tone={summary.codDue ? "text-yellow-400" : "text-white"} />
                  <Tile label="Paid" value={summary.paidCount} />
                  <Tile label="Awaiting payment" value={summary.pendingCount} tone={summary.pendingCount ? "text-yellow-400" : "text-white"} />
                  <Tile label="Failed" value={summary.failedCount} tone={summary.failedCount ? "text-red-400" : "text-white"} />
                  <Tile label="Manual orders" value={summary.manualCount} tone="text-neutral-300" />
                </section>
                <p className="mb-3 text-[11px] text-neutral-500">
                  Totals include every Razorpay order in the database, test payments included. Recent orders:
                </p>
                <RecentPayments summary={summary} />
              </>
            )}
          </>
        )}

        {/* Setup — open until Razorpay is connected, then folded away */}
        <details open={!razorpay} className="group mt-10 border border-neutral-800">
          <summary className="flex cursor-pointer list-none items-center justify-between bg-neutral-900 px-4 py-3 font-mono text-xs uppercase text-yellow-400 [&::-webkit-details-marker]:hidden">
            Setup guide
            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
          </summary>
          <ol className="space-y-3 p-4">
            <Step done={contactComplete} title="1. Add business contact details">
              Fill in email, phone and address in <code className="text-neutral-200">src/constants/storeDetails.ts</code>.
              Razorpay reviews these on your Contact page during account activation.
            </Step>
            <Step done={contactComplete} title="2. Publish the policy pages Razorpay asks for">
              These pages are live and linked in the footer. Review the wording for your business before applying:
              <span className="mt-2 flex flex-wrap gap-2">
                {POLICY_PAGES.map((page) => (
                  <Link key={page.slug} href={`/policies/${page.slug}`} className="inline-flex items-center gap-1 border border-neutral-700 px-2 py-1 text-neutral-300 hover:border-yellow-400">
                    {page.title} <ExternalLink className="h-3 w-3" />
                  </Link>
                ))}
              </span>
            </Step>
            <Step done={Boolean(razorpay)} title="3. Generate API keys and add them to Cloudflare">
              In Razorpay: Account &amp; Settings → API Keys → Generate Key. Start with <strong>Test mode</strong> keys
              (<code>rzp_test_…</code>). Copy the secret straight away; Razorpay shows it only once.
              <span className="mt-2 block border border-neutral-800 bg-neutral-950 p-3 text-neutral-300">
                <strong>&ldquo;Add server IPs&rdquo;: leave it empty.</strong> This site runs on Cloudflare, which has no fixed
                server IP. Any IP you add would make Razorpay reject the site&rsquo;s requests and break checkout. If Razorpay
                will not let you continue without one, ask their support to turn off the IP whitelist for your
                payment gateway keys.
              </span>
              <span className="mt-2 block">
                In Cloudflare: dash.cloudflare.com → Workers &amp; Pages → this site → Settings → Variables and Secrets →
                Add, type <strong>Secret</strong>, for <code>RAZORPAY_KEY_ID</code> and <code>RAZORPAY_KEY_SECRET</code>. For
                local development, put the same values in <code>.env.local</code> (never in <code>.env.example</code>, which is
                committed). Or from a terminal:
              </span>
              <Code>{`npx wrangler secret put RAZORPAY_KEY_ID
npx wrangler secret put RAZORPAY_KEY_SECRET`}</Code>
            </Step>
            <Step done={Boolean(razorpay?.webhookSecret)} title="4. Add the webhook">
              In Razorpay: Account &amp; Settings → Webhooks → Add New Webhook. Use this URL, choose a long random secret,
              and select events <code>payment.captured</code>, <code>order.paid</code> and <code>payment.failed</code>:
              <Code>{webhookUrl}</Code>
              Then add the same secret on Cloudflare as <code>RAZORPAY_WEBHOOK_SECRET</code> (Variables and Secrets, type
              Secret).
            </Step>
            <Step done={isLive} title="5. Test, then go live">
              Place a test order and pay with UPI ID <code>success@razorpay</code> or a Razorpay test card. Check that it
              shows as <em>paid</em> above. After Razorpay activates your account, generate <strong>Live</strong> keys and
              replace both Cloudflare secrets. Live mode has its own webhook list, so add the webhook again in Live mode.
            </Step>
          </ol>
          <p className="px-4 pb-4 text-xs text-neutral-500">
            Website URL to give Razorpay: <span className="font-mono text-neutral-300">{siteUrl}</span>
          </p>
        </details>
      </div>
    </main>
  );
}
