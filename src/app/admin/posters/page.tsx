"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import PhotoManager from "@/components/admin/PhotoManager";
import { GLASS_COVER_ADDON, POSTER_CATEGORIES } from "@/data";

interface AdminPoster {
  id: string;
  title: string;
  slug: string;
  category: string;
  element_symbol: string;
  atomic_number: number;
  chemical_code: string;
  purity: string;
  base_price: number;
  description: string;
  image_url: string;
  images: string[];
  variants: Array<{ size: "A4" | "A3" | "A2"; frame: string; price: number }>;
  is_active: boolean;
}

const emptyPoster = {
  title: "",
  slug: "",
  category: "Gaming",
  elementSymbol: "",
  atomicNumber: 0,
  chemicalCode: "",
  purity: "98.0%",
  basePrice: 499,
  description: "",
  images: [] as string[],
  variants: "",
};

type PosterForm = typeof emptyPoster;

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toForm(poster: AdminPoster): PosterForm {
  return {
    title: poster.title,
    slug: poster.slug,
    category: poster.category,
    elementSymbol: poster.element_symbol,
    atomicNumber: poster.atomic_number,
    chemicalCode: poster.chemical_code,
    purity: poster.purity,
    basePrice: poster.base_price,
    description: poster.description,
    images: poster.images?.length ? poster.images : [poster.image_url],
    variants: JSON.stringify(poster.variants, null, 2),
  };
}

export default function AdminPostersPage() {
  const [posters, setPosters] = useState<AdminPoster[]>([]);
  const [form, setForm] = useState<PosterForm>(emptyPoster);
  const [editing, setEditing] = useState<AdminPoster | null>(null);
  const [notice, setNotice] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [togglingPosterId, setTogglingPosterId] = useState("");

  async function loadPosters() {
    const response = await fetch("/api/admin/posters");
    const data = await response.json();
    if (!response.ok) setError(data.error || "Unable to load posters.");
    else setPosters(data);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/posters")
      .then((response) => response.json().then((data) => ({ response, data })))
      .then(({ response, data }) => {
        if (!active) return;
        if (!response.ok) setError(data.error || "Unable to load posters.");
        else setPosters(data);
      })
      .catch(() => {
        if (active) setError("Unable to load posters.");
      });
    return () => { active = false; };
  }, []);

  function startEditing(poster: AdminPoster) {
    setEditing(poster);
    setForm(toForm(poster));
    setError("");
    setNotice("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function cancelEditing() {
    setEditing(null);
    setForm(emptyPoster);
    setError("");
  }

  async function savePoster(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (form.images.length === 0) {
      setError("Add at least one photo.");
      return;
    }
    let variants;
    try {
      variants = form.variants.trim()
        ? JSON.parse(form.variants)
        : [
            { size: "A4", frame: "Fiber", price: form.basePrice },
            { size: "A4", frame: "Glass", price: form.basePrice + GLASS_COVER_ADDON },
            { size: "A3", frame: "Fiber", price: form.basePrice + 200 },
            { size: "A3", frame: "Glass", price: form.basePrice + 200 + GLASS_COVER_ADDON },
            { size: "A2", frame: "Fiber", price: form.basePrice + 500 },
            { size: "A2", frame: "Glass", price: form.basePrice + 500 + GLASS_COVER_ADDON },
          ];
    } catch {
      setError("Variants must be valid JSON.");
      return;
    }
    setSaving(true);
    const body = JSON.stringify({ ...form, variants, isActive: editing ? editing.is_active : true });
    const response = editing
      ? await fetch(`/api/admin/posters/${encodeURIComponent(editing.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body,
        })
      : await fetch("/api/admin/posters", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
        });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || (editing ? "Unable to save changes." : "Unable to add poster."));
    } else {
      setNotice(editing ? `Saved changes to “${form.title}”.` : `Added “${form.title}”.`);
      setEditing(null);
      setForm(emptyPoster);
      await loadPosters();
    }
    setSaving(false);
  }

  async function togglePoster(poster: AdminPoster) {
    setTogglingPosterId(poster.id);
    setError("");
    try {
      const response = poster.is_active
        ? await fetch(`/api/admin/posters/${encodeURIComponent(poster.id)}`, { method: "DELETE" })
        : await fetch(`/api/admin/posters/${encodeURIComponent(poster.id)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isActive: true }),
          });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update poster status.");
      await loadPosters();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update poster status.");
    } finally {
      setTogglingPosterId("");
    }
  }

  return (
    <main className="min-h-screen bg-neutral-950 px-4 py-8 text-neutral-100">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase text-emerald-400">Admin console</p>
            <h1 className="mt-1 text-3xl font-black uppercase">Posters</h1>
          </div>
          <nav className="flex gap-2 text-xs font-mono uppercase">
            <Link href="/admin/orders" className="border border-neutral-700 px-3 py-2 hover:border-yellow-400">Orders</Link>
            <Link href="/admin/posters" className="border border-yellow-400 bg-yellow-400 px-3 py-2 text-neutral-950">Posters</Link>
            <Link href="/admin/payments" className="border border-neutral-700 px-3 py-2 hover:border-yellow-400">Payments</Link>
          </nav>
        </div>

        {notice && <p className="mb-4 border border-emerald-500/40 bg-emerald-500/5 p-3 text-sm text-emerald-300">{notice}</p>}

        <form ref={formRef} onSubmit={savePoster} className={`mb-10 grid scroll-mt-6 gap-4 border bg-neutral-900 p-5 md:grid-cols-2 ${editing ? "border-yellow-400/60" : "border-neutral-800"}`}>
          <div className="md:col-span-2 flex items-center justify-between">
            <h2 className="font-mono text-xs uppercase text-yellow-400">
              {editing ? `Editing: ${editing.title}` : "Add a new poster"}
            </h2>
            {editing && (
              <button type="button" onClick={cancelEditing} className="text-xs text-neutral-400 hover:text-white">
                Cancel editing
              </button>
            )}
          </div>
          {[
            ["title", "Title", "text"],
            ["slug", "Slug", "text"],
            ["elementSymbol", "Element symbol", "text"],
            ["atomicNumber", "Atomic number", "number"],
            ["chemicalCode", "Chemical code", "text"],
            ["purity", "Purity", "text"],
            ["basePrice", "Base price", "number"],
          ].map(([field, label, type]) => (
            <label key={field} className="text-[10px] font-mono uppercase text-neutral-500">
              {label}
              <input
                type={type}
                value={String(form[field as keyof typeof form])}
                onChange={(event) => {
                  const value = type === "number" ? Number(event.target.value) : event.target.value;
                  setForm((current) => ({
                    ...current,
                    [field]: value,
                    // Fill the slug from the title until the slug is edited by hand.
                    ...(field === "title" && !editing && (current.slug === "" || current.slug === slugify(current.title))
                      ? { slug: slugify(String(value)) }
                      : {}),
                  }));
                }}
                required
                className="mt-1 w-full border border-neutral-700 bg-neutral-950 px-3 py-2.5 text-sm normal-case text-white"
              />
            </label>
          ))}
          <label className="text-[10px] font-mono uppercase text-neutral-500">
            Category
            <select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} className="mt-1 w-full border border-neutral-700 bg-neutral-950 px-3 py-2.5 text-sm text-white">
              {POSTER_CATEGORIES.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </label>
          <div className="md:col-span-2">
            <PhotoManager
              photos={form.images}
              onChange={(images) => setForm((current) => ({ ...current, images }))}
              onBusyChange={setUploading}
            />
          </div>
          <label className="md:col-span-2 text-[10px] font-mono uppercase text-neutral-500">
            Description
            <textarea value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} required rows={3} className="mt-1 w-full border border-neutral-700 bg-neutral-950 px-3 py-2.5 text-sm normal-case text-white" />
          </label>
          <label className="md:col-span-2 text-[10px] font-mono uppercase text-neutral-500">
            Variants JSON <span className="normal-case text-neutral-600">(optional; defaults to A4/A3/A2, each with Fiber and Glass cover. Use frame: Fiber or Glass)</span>
            <textarea value={form.variants} onChange={(event) => setForm((current) => ({ ...current, variants: event.target.value }))} rows={4} placeholder='[{"size":"A4","frame":"Fiber","price":749},{"size":"A4","frame":"Glass","price":899}]' className="mt-1 w-full border border-neutral-700 bg-neutral-950 px-3 py-2.5 font-mono text-xs text-white" />
          </label>
          {error && <p className="md:col-span-2 text-xs text-red-400">{error}</p>}
          <button disabled={saving || uploading} className="md:col-span-2 bg-yellow-400 py-3 text-xs font-black uppercase text-neutral-950 disabled:opacity-60">
            {uploading ? "Uploading photos..." : saving ? "Saving..." : editing ? "Save changes" : "Add poster"}
          </button>
        </form>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {posters.map((poster) => (
            <article key={poster.id} className={`overflow-hidden border bg-neutral-900 ${poster.is_active ? "border-neutral-800" : "border-red-900/70 opacity-75"}`}>
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={poster.image_url.startsWith("/api/images/") ? `${poster.image_url}?w=640` : poster.image_url}
                  alt={poster.title}
                  className={`h-52 w-full object-cover ${poster.is_active ? "" : "grayscale"}`}
                />
                <span className="absolute bottom-2 right-2 bg-neutral-950/85 px-1.5 py-0.5 font-mono text-[10px] text-neutral-300">
                  {poster.images?.length || 1} photo{(poster.images?.length || 1) === 1 ? "" : "s"}
                </span>
              </div>
              <div className="p-4">
                <p className="font-mono text-[10px] uppercase text-yellow-400">{poster.chemical_code}</p>
                <div className="mt-1 flex items-start justify-between gap-2">
                  <h2 className="font-bold">{poster.title}</h2>
                  <span className={`shrink-0 text-[10px] font-mono uppercase ${poster.is_active ? "text-emerald-400" : "text-red-400"}`}>
                    {poster.is_active ? "Active" : "Inactive"}
                  </span>
                </div>
                <p className="mt-2 text-xs text-neutral-400">₹{poster.base_price}</p>
                <div className="mt-4 flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => startEditing(poster)}
                  className="text-xs text-yellow-400 hover:text-yellow-300"
                >
                  Edit details &amp; photos
                </button>
                <button
                  type="button"
                  disabled={togglingPosterId === poster.id}
                  onClick={() => togglePoster(poster)}
                  className={`text-xs disabled:opacity-50 ${poster.is_active ? "text-red-400 hover:text-red-300" : "text-emerald-400 hover:text-emerald-300"}`}
                >
                  {togglingPosterId === poster.id
                    ? "Updating..."
                    : poster.is_active
                      ? "Deactivate"
                      : "Activate"}
                </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
