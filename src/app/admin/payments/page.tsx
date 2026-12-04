import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { CheckCircle2, CircleDashed, ExternalLink } from "lucide-react";
import { isAdminSession } from "@/lib/adminAuth";
import { getRazorpayConfig } from "@/lib/razorpay";
import { STORE_DETAILS } from "@/constants";
import { POLICY_PAGES } from "@/constants/policies";

export const dynamic = "force-dynamic";

function maskKey(keyId: string) {
  return keyId.length <= 12 ? keyId : `${keyId.slice(0, 12)}••••${keyId.slice(-4)}`;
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

export default async function AdminPaymentsPage() {
  if (!(await isAdminSession())) redirect("/admin/login");

  const razorpay = getRazorpayConfig();
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "your-site";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const siteUrl = `${protocol}://${host}`;
  const webhookUrl = `${siteUrl}/api/payments/razorpay/webhook`;
  const contactComplete = Boolean(STORE_DETAILS.email && STORE_DETAILS.phoneDisplay && STORE_DETAILS.location);

  return (
    <main className="min-h-screen bg-neutral-950 px-4 py-8 text-neutral-100">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase text-emerald-400">Admin console</p>
            <h1 className="mt-1 text-3xl font-black uppercase">Payments</h1>
          </div>
          <nav className="flex gap-2 text-xs font-mono uppercase">
            <Link href="/admin/orders" className="border border-neutral-700 px-3 py-2 hover:border-yellow-400">Orders</Link>
            <Link href="/admin/posters" className="border border-neutral-700 px-3 py-2 hover:border-yellow-400">Posters</Link>
            <Link href="/admin/payments" className="border border-yellow-400 bg-yellow-400 px-3 py-2 text-neutral-950">Payments</Link>
          </nav>
        </div>

        <section className="mb-8 grid gap-3 sm:grid-cols-3">
          <div className="border border-neutral-800 bg-neutral-900 p-4">
            <p className="text-[10px] font-mono uppercase text-neutral-500">Razorpay</p>
            <p className={`mt-1 text-lg font-black ${razorpay ? "text-emerald-400" : "text-yellow-400"}`}>
              {razorpay ? "Connected" : "Not connected"}
            </p>
          </div>
          <div className="border border-neutral-800 bg-neutral-900 p-4">
            <p className="text-[10px] font-mono uppercase text-neutral-500">Mode</p>
            <p className="mt-1 text-lg font-black text-white">
              {razorpay ? (razorpay.mode === "live" ? "Live" : "Test") : "—"}
            </p>
          </div>
          <div className="border border-neutral-800 bg-neutral-900 p-4">
            <p className="text-[10px] font-mono uppercase text-neutral-500">Key ID</p>
            <p className="mt-1 truncate font-mono text-sm text-white">{razorpay ? maskKey(razorpay.keyId) : "—"}</p>
          </div>
        </section>

        {!razorpay && (
          <p className="mb-8 border border-yellow-400/40 bg-yellow-400/5 p-4 text-sm text-yellow-200">
            Online payments are off. Customers can still place orders; they are marked
            &ldquo;Manual payment&rdquo; and you collect payment yourself. Complete the steps below to switch on Razorpay.
          </p>
        )}

        <h2 className="mb-3 font-mono text-xs uppercase text-yellow-400">Setup checklist</h2>
        <ol className="space-y-3">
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
          <Step done={Boolean(razorpay)} title="3. Create a Razorpay account and generate API keys">
            Sign up at razorpay.com, complete KYC, then open Dashboard → Account &amp; Settings → API Keys.
            Start with <strong>Test mode</strong> keys (<code>rzp_test_…</code>), switch to Live keys after activation.
            Store them as Cloudflare secrets:
            <pre className="mt-2 overflow-x-auto border border-neutral-800 bg-neutral-950 p-3 font-mono text-[11px] text-neutral-300">{`npx wrangler secret put RAZORPAY_KEY_ID
npx wrangler secret put RAZORPAY_KEY_SECRET`}</pre>
          </Step>
          <Step done={Boolean(razorpay?.webhookSecret)} title="4. Add the webhook">
            Dashboard → Account &amp; Settings → Webhooks → Add new webhook. Use this URL, choose a secret, and select
            events <code>payment.captured</code>, <code>order.paid</code> and <code>payment.failed</code>:
            <pre className="mt-2 overflow-x-auto border border-neutral-800 bg-neutral-950 p-3 font-mono text-[11px] text-neutral-300">{webhookUrl}</pre>
            Then save the same secret on Cloudflare:
            <pre className="mt-2 overflow-x-auto border border-neutral-800 bg-neutral-950 p-3 font-mono text-[11px] text-neutral-300">npx wrangler secret put RAZORPAY_WEBHOOK_SECRET</pre>
          </Step>
          <Step done={razorpay?.mode === "live"} title="5. Test, then go live">
            Place a test order with Razorpay test cards/UPI and confirm it shows as <em>paid</em> under Orders.
            Then replace the test keys with live keys using the same commands.
          </Step>
        </ol>
        <p className="mt-6 text-xs text-neutral-500">
          Website URL to give Razorpay: <span className="font-mono text-neutral-300">{siteUrl}</span>
        </p>
      </div>
    </main>
  );
}
