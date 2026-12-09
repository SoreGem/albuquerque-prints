import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { STORE_DETAILS } from "@/constants";
import { POLICY_PAGES } from "@/constants/policies";

// lucide-react no longer ships brand icons, so Instagram is drawn inline in the same stroke style.
function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const whatsappHref = STORE_DETAILS.whatsappNumber
    ? `https://wa.me/${STORE_DETAILS.whatsappNumber.replace(/\D/g, "")}`
    : "";

  return (
    <footer className="border-t border-neutral-800 bg-neutral-950">
      <div className="max-w-6xl mx-auto px-4 py-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-lg font-black uppercase text-white">
              {STORE_DETAILS.brandName}
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-neutral-400">
              {STORE_DETAILS.description}
            </p>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-mono font-bold uppercase tracking-wider text-yellow-400">
              Policies
            </h3>
            <ul className="space-y-2.5 text-sm text-neutral-400">
              {POLICY_PAGES.map((page) => (
                <li key={page.slug}>
                  <Link href={`/policies/${page.slug}`} className="hover:text-white transition-colors">
                    {page.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-mono font-bold uppercase tracking-wider text-yellow-400">
              Connect
            </h3>
            <div className="space-y-2.5 text-sm text-neutral-400">
              {STORE_DETAILS.email && (
                <a
                  href={`mailto:${STORE_DETAILS.email}`}
                  className="flex items-center gap-2 hover:text-white transition-colors"
                >
                  <Mail className="h-4 w-4 text-emerald-400" />
                  {STORE_DETAILS.email}
                </a>
              )}
              {STORE_DETAILS.phoneDisplay && STORE_DETAILS.phoneHref && (
                <a
                  href={STORE_DETAILS.phoneHref}
                  className="flex items-center gap-2 hover:text-white transition-colors"
                >
                  <Phone className="h-4 w-4 text-emerald-400" />
                  {STORE_DETAILS.phoneDisplay}
                </a>
              )}
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 hover:text-white transition-colors"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-400" />
                  WhatsApp
                </a>
              )}
              {STORE_DETAILS.instagramUrl && (
                <a
                  href={STORE_DETAILS.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 hover:text-white transition-colors"
                >
                  <InstagramIcon className="h-4 w-4 text-emerald-400" />
                  Instagram
                </a>
              )}
              {STORE_DETAILS.location && (
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  {STORE_DETAILS.location}
                </p>
              )}
              {STORE_DETAILS.supportHours && (
                <p className="text-xs text-neutral-500">{STORE_DETAILS.supportHours}</p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-neutral-800 pt-5 text-xs text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {currentYear} {STORE_DETAILS.brandName}. All rights reserved.</p>
          <p className="font-mono uppercase tracking-wider">Archival Prints · Lab Delivered</p>
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-neutral-600">
          Fan-art designs are unofficial tributes and are not affiliated with, sponsored or endorsed by
          the owners of the games, shows, teams, brands or artists they reference. All trademarks belong
          to their respective owners.
        </p>
      </div>
    </footer>
  );
}
