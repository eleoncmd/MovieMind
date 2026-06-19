import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

type MovieArtworkProps = {
  src?: string | null;
  title: string;
  variant?: "poster" | "backdrop";
  className?: string;
};

function toDataUri(svg: string) {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function buildFallbackSvg(title: string, variant: "poster" | "backdrop") {
  const safeTitle = title.replace(/[<&>"]/g, "");
  const lines = safeTitle.length > 18
    ? [safeTitle.slice(0, 18), safeTitle.slice(18, 36)]
    : [safeTitle];
  const width = variant === "poster" ? 500 : 1280;
  const height = variant === "poster" ? 750 : 720;
  const fontSize = variant === "poster" ? 34 : 52;

  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0f172a" />
          <stop offset="50%" stop-color="#1e293b" />
          <stop offset="100%" stop-color="#7c2d12" />
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#bg)" />
      <circle cx="${width * 0.82}" cy="${height * 0.18}" r="${Math.min(width, height) * 0.12}" fill="rgba(251,191,36,0.18)" />
      <circle cx="${width * 0.18}" cy="${height * 0.82}" r="${Math.min(width, height) * 0.16}" fill="rgba(59,130,246,0.14)" />
      <rect x="${width * 0.1}" y="${height * 0.14}" width="${width * 0.8}" height="${height * 0.72}" rx="28" fill="rgba(15,23,42,0.38)" stroke="rgba(255,255,255,0.14)" />
      <text x="50%" y="${height * 0.44}" text-anchor="middle" fill="#f8fafc" font-size="${fontSize}" font-family="Arial, sans-serif" font-weight="700">
        ${lines.map((line, index) => `<tspan x="50%" dy="${index === 0 ? 0 : fontSize * 1.35}">${line}</tspan>`).join("")}
      </text>
      <text x="50%" y="${height * 0.72}" text-anchor="middle" fill="rgba(248,250,252,0.72)" font-size="${fontSize * 0.52}" font-family="Arial, sans-serif">
        MovieMind
      </text>
    </svg>
  `;
}

export function MovieArtwork({
  src,
  title,
  variant = "poster",
  className,
}: MovieArtworkProps) {
  const [imageSrc, setImageSrc] = useState(src ?? "");

  useEffect(() => {
    setImageSrc(src ?? "");
  }, [src]);

  const fallbackSrc = useMemo(
    () => toDataUri(buildFallbackSvg(title, variant)),
    [title, variant],
  );

  return (
    <img
      src={imageSrc || fallbackSrc}
      alt={title}
      className={cn("w-full h-full object-cover", className)}
      onError={() => {
        if (imageSrc) {
          setImageSrc("");
        }
      }}
    />
  );
}
