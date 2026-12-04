"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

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
  variants: Array<{ size: "A4" | "A3" | "A2"; frame: string; price: number }>;
  is_active: boolean;
}

const emptyPoster = {
  title: "",
  slug: "",
  category: "Albuquerque Noir",
  elementSymbol: "",
  atomicNumber: 0,
  chemicalCode: "",
  purity: "98.0%",
  basePrice: 499,
  description: "",
  imageUrl: "",
  variants: "",
};

export default function AdminPostersPage() {
  const [posters, setPosters] = useState<AdminPoster[]>([]);
  const [form, setForm] = useState(emptyPoster);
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

  async function uploadImage(file: File) {
    setUploading(true);
    setError("");
    const formData = new FormData();
    formData.set("file", file);
    const response = await fetch("/api/admin/posters/upload", { method: "POST", body: formData });
    const data = await response.json();
    if (!response.ok) setError(data.error || "Upload failed.");
    else setForm((current) => ({ ...current, imageUrl: data.url }));
    setUploading(false);
  }

  async function savePoster(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    let variants;
    try {
      variants = form.variants
        ? JSON.parse(form.variants)
        : [
            { size: "A4", frame: "Unframed", price: form.basePrice },
            { size: "A3", frame: "Unframed", price: form.basePrice + 200 },
            { size: "A2", frame: "Unframed", price: form.basePrice + 500 },
          ];
    } catch {
      setError("Variants must be valid JSON.");
      setSaving(false);
      return;
    }
    const response = await fetch("/api/admin/posters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, variants }),
    });
    const data = await response.json();
    if (!response.ok) setError(data.error || "Unable to add poster.");
    else {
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

        <form onSubmit={savePoster} className="mb-10 grid gap-4 border border-neutral-800 bg-neutral-900 p-5 md:grid-cols-2">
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
                onChange={(event) => setForm((current) => ({ ...current, [field]: type === "number" ? Number(event.target.value) : event.target.value }))}
                required
                className="mt-1 w-full border border-neutral-700 bg-neutral-950 px-3 py-2.5 text-sm normal-case text-white"
              />
            </label>
          ))}
          <label className="text-[10px] font-mono uppercase text-neutral-500">
            Category
            <select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} className="mt-1 w-full border border-neutral-700 bg-neutral-950 px-3 py-2.5 text-sm text-white">
              <option>Albuquerque Noir</option>
              <option>Chemical Blue</option>
              <option>Desert Roadside</option>
            </select>
          </label>
          <label className="text-[10px] font-mono uppercase text-neutral-500">
            Poster image
            <input type="file" accept="image/*" onChange={(event) => event.target.files?.[0] && uploadImage(event.target.files[0])} className="mt-1 w-full text-xs" />
          </label>
          <label className="md:col-span-2 text-[10px] font-mono uppercase text-neutral-500">
            Image URL
            <input value={form.imageUrl} onChange={(event) => setForm((current) => ({ ...current, imageUrl: event.target.value }))} required className="mt-1 w-full border border-neutral-700 bg-neutral-950 px-3 py-2.5 text-sm normal-case text-white" />
          </label>
          <label className="md:col-span-2 text-[10px] font-mono uppercase text-neutral-500">
            Description
            <textarea value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} required rows={3} className="mt-1 w-full border border-neutral-700 bg-neutral-950 px-3 py-2.5 text-sm normal-case text-white" />
          </label>
          <label className="md:col-span-2 text-[10px] font-mono uppercase text-neutral-500">
            Variants JSON <span className="normal-case text-neutral-600">(optional; defaults to A4/A3/A2 unframed)</span>
            <textarea value={form.variants} onChange={(event) => setForm((current) => ({ ...current, variants: event.target.value }))} rows={4} placeholder='[{"size":"A4","frame":"Unframed","price":499}]' className="mt-1 w-full border border-neutral-700 bg-neutral-950 px-3 py-2.5 font-mono text-xs text-white" />
          </label>
          {error && <p className="md:col-span-2 text-xs text-red-400">{error}</p>}
          <button disabled={saving || uploading} className="md:col-span-2 bg-yellow-400 py-3 text-xs font-black uppercase text-neutral-950 disabled:opacity-60">
            {uploading ? "Uploading image..." : saving ? "Saving..." : "Add poster"}
          </button>
        </form>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {posters.map((poster) => (
            <article key={poster.id} className={`overflow-hidden border bg-neutral-900 ${poster.is_active ? "border-neutral-800" : "border-red-900/70 opacity-75"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={poster.image_url} alt={poster.title} className={`h-52 w-full object-cover ${poster.is_active ? "" : "grayscale"}`} />
              <div className="p-4">
                <p className="font-mono text-[10px] uppercase text-yellow-400">{poster.chemical_code}</p>
                <div className="mt-1 flex items-start justify-between gap-2">
                  <h2 className="font-bold">{poster.title}</h2>
                  <span className={`shrink-0 text-[10px] font-mono uppercase ${poster.is_active ? "text-emerald-400" : "text-red-400"}`}>
                    {poster.is_active ? "Active" : "Inactive"}
                  </span>
                </div>
                <p className="mt-2 text-xs text-neutral-400">₹{poster.base_price}</p>
                <button
                  type="button"
                  disabled={togglingPosterId === poster.id}
                  onClick={() => togglePoster(poster)}
                  className={`mt-4 text-xs disabled:opacity-50 ${poster.is_active ? "text-red-400 hover:text-red-300" : "text-emerald-400 hover:text-emerald-300"}`}
                >
                  {togglingPosterId === poster.id
                    ? "Updating..."
                    : poster.is_active
                      ? "Deactivate"
                      : "Activate"}
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
