"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Avatar from "@/components/Avatar";
import { uploadAvatarAction } from "./actions";

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const OUTPUT_SIZE = 256;

function cropToSquare(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;

      const canvas = document.createElement("canvas");
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas not supported."));
        return;
      }
      ctx.drawImage(img, sx, sy, side, side, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Could not process image."))),
        "image/jpeg",
        0.9
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read image."));
    };
    img.src = objectUrl;
  });
}

export default function AvatarUpload({
  name,
  avatarUrl,
  uploadEnabled,
}: {
  name: string;
  avatarUrl: string | null;
  uploadEnabled: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(avatarUrl);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError(null);
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Please choose a PNG, JPG or WebP image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Image must be 2 MB or smaller.");
      return;
    }

    setUploading(true);
    try {
      const cropped = await cropToSquare(file);
      const formData = new FormData();
      formData.set("file", new File([cropped], "avatar.jpg", { type: "image/jpeg" }));
      const result = await uploadAvatarAction(formData);
      if (result.error) {
        setError(result.error);
      } else if (result.url) {
        setPreview(result.url);
        router.refresh();
      }
    } catch {
      setError("Something went wrong processing that image.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex items-center gap-4">
      <Avatar name={name} avatarUrl={preview} size="lg" />
      {uploadEnabled ? (
        <div>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="btn-ghost"
          >
            {uploading ? "Uploading..." : "Change avatar"}
          </button>
          {error && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>}
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">PNG, JPG or WebP, up to 2 MB.</p>
        </div>
      ) : (
        <p className="text-xs text-slate-400 dark:text-slate-500">Avatar upload isn&apos;t configured for this app.</p>
      )}
    </div>
  );
}
