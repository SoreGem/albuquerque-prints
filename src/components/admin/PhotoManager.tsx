"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Star, Trash2 } from "lucide-react";
import { compressImage } from "@/lib/compressImage";

export const MAX_PHOTOS = 10;

interface PhotoManagerProps {
  photos: string[];
  onChange: (photos: string[]) => void;
  onBusyChange?: (busy: boolean) => void;
}

/** Upload, order and remove a poster's photos. The first photo is the cover. */
export default function PhotoManager({ photos, onChange, onBusyChange }: PhotoManagerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  async function uploadFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList).filter((file) => file.type.startsWith("image/"));
    if (files.length === 0) return;
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) {
      setError(`A poster can have at most ${MAX_PHOTOS} photos.`);
      return;
    }
    const batch = files.slice(0, room);
    setError(files.length > room ? `Only the first ${room} photo(s) were added (max ${MAX_PHOTOS}).` : "");
    onBusyChange?.(true);

    let current = photos;
    for (const [index, original] of batch.entries()) {
      setProgress(`Uploading ${index + 1} of ${batch.length}…`);
      try {
        const file = await compressImage(original);
        const formData = new FormData();
        formData.set("file", file);
        const response = await fetch("/api/admin/posters/upload", { method: "POST", body: formData });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Upload failed.");
        current = [...current, data.url as string];
        onChange(current);
      } catch (reason) {
        setError(`${original.name}: ${reason instanceof Error ? reason.message : "upload failed."}`);
      }
    }
    setProgress("");
    onBusyChange?.(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  function move(index: number, offset: number) {
    const target = index + offset;
    if (target < 0 || target >= photos.length) return;
    const next = [...photos];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  function makeCover(index: number) {
    onChange([photos[index], ...photos.filter((_, i) => i !== index)]);
  }

  function remove(index: number) {
    onChange(photos.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between text-[10px] font-mono uppercase text-neutral-500">
        <span>Photos ({photos.length}/{MAX_PHOTOS})</span>
        <span className="normal-case text-neutral-600">First photo is the cover shown in the catalog and cart</span>
      </div>

      {photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {photos.map((photo, index) => (
            <li key={photo} className={`border bg-neutral-950 ${index === 0 ? "border-yellow-400" : "border-neutral-700"}`}>
              <div className="relative aspect-[3/4]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.startsWith("/api/images/") ? `${photo}?w=256` : photo}
                  alt={`Photo ${index + 1}`}
                  className="h-full w-full object-cover"
                />
                <span className={`absolute left-1 top-1 px-1.5 py-0.5 font-mono text-[9px] uppercase ${index === 0 ? "bg-yellow-400 text-neutral-950" : "bg-neutral-950/80 text-neutral-300"}`}>
                  {index === 0 ? "Cover" : index + 1}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1 p-1">
                <button type="button" onClick={() => move(index, -1)} disabled={index === 0} title="Move left" className="p-1 text-neutral-400 hover:text-white disabled:opacity-30">
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                {index !== 0 && (
                  <button type="button" onClick={() => makeCover(index)} title="Set as cover" className="p-1 text-neutral-400 hover:text-yellow-400">
                    <Star className="h-3.5 w-3.5" />
                  </button>
                )}
                <button type="button" onClick={() => remove(index)} title="Remove" className="p-1 text-neutral-400 hover:text-red-400">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={() => move(index, 1)} disabled={index === photos.length - 1} title="Move right" className="p-1 text-neutral-400 hover:text-white disabled:opacity-30">
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void uploadFiles(event.dataTransfer.files);
        }}
        disabled={Boolean(progress) || photos.length >= MAX_PHOTOS}
        className={`flex w-full flex-col items-center gap-2 border-2 border-dashed px-4 py-6 text-center transition-colors disabled:opacity-50 ${
          dragging ? "border-yellow-400 bg-yellow-400/5" : "border-neutral-700 hover:border-neutral-500"
        }`}
      >
        <ImagePlus className="h-6 w-6 text-emerald-400" />
        <span className="text-sm text-neutral-200">{progress || "Drop photos here or click to choose"}</span>
        <span className="text-[11px] text-neutral-500">
          JPG, PNG or WebP · select several at once · large photos are resized automatically
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        hidden
        onChange={(event) => event.target.files && void uploadFiles(event.target.files)}
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
