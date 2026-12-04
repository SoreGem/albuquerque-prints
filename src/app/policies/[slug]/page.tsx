import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { StoreNavigationMenu } from "@/components/layout";
import { STORE_DETAILS } from "@/constants";
import { POLICY_PAGES, getPolicyPage } from "@/constants/policies";

export function generateStaticParams() {
  return POLICY_PAGES.map((page) => ({ slug: page.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const page = getPolicyPage((await params).slug);
  return { title: page ? `${page.title} • ${STORE_DETAILS.brandName}` : STORE_DETAILS.brandName };
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const page = getPolicyPage((await params).slug);
  if (!page) notFound();

  return (
    <main className="min-h-screen bg-neutral-950 px-4 py-10 text-neutral-100">
      <article className="mx-auto max-w-3xl">
        <div className="mb-8 flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2 text-xs font-mono uppercase text-neutral-400 hover:text-yellow-400">
            <ArrowLeft className="h-4 w-4" /> Back to catalog
          </Link>
          <StoreNavigationMenu />
        </div>
        <p className="font-mono text-xs uppercase text-emerald-400">{STORE_DETAILS.brandName}</p>
        <h1 className="mt-2 text-3xl font-black uppercase">{page.title}</h1>
        <p className="mt-3 text-sm text-neutral-400">{page.summary}</p>
        <div className="mt-8 space-y-6">
          {page.sections.map((section) => (
            <section key={section.heading} className="border-l-2 border-neutral-800 pl-4">
              <h2 className="text-sm font-bold uppercase text-yellow-400">{section.heading}</h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="mt-2 text-sm leading-relaxed text-neutral-300">{paragraph}</p>
              ))}
            </section>
          ))}
        </div>
        <nav className="mt-12 flex flex-wrap gap-2 border-t border-neutral-800 pt-6 text-xs font-mono uppercase">
          {POLICY_PAGES.filter((other) => other.slug !== page.slug).map((other) => (
            <Link key={other.slug} href={`/policies/${other.slug}`} className="border border-neutral-800 px-3 py-2 text-neutral-400 hover:border-yellow-400 hover:text-white">
              {other.title}
            </Link>
          ))}
        </nav>
      </article>
    </main>
  );
}
