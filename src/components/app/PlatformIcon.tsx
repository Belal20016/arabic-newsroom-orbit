import { Facebook, Instagram, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PlatformId } from "@/lib/types";

const COLOR: Record<PlatformId, string> = {
  facebook: "bg-brand-facebook/15 text-brand-facebook",
  instagram: "bg-brand-instagram/15 text-brand-instagram",
  x: "bg-brand-x/10 text-brand-x",
  telegram: "bg-brand-telegram/15 text-brand-telegram",
};

function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M18.9 2H22l-7.6 8.7L23 22h-6.8l-5.3-6.9L4.8 22H1.7l8.1-9.3L1 2h7l4.8 6.3L18.9 2Zm-1.2 18h1.9L7.4 3.9H5.4L17.7 20Z" />
    </svg>
  );
}

export function PlatformIcon({ platform, size = "md", className }: { platform: PlatformId; size?: "sm" | "md" | "lg"; className?: string }) {
  const box = size === "sm" ? "size-6" : size === "lg" ? "size-11" : "size-8";
  const icon = size === "sm" ? "size-3.5" : size === "lg" ? "size-5" : "size-4";
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center rounded-lg", box, COLOR[platform], className)}>
      {platform === "facebook" && <Facebook className={icon} />}
      {platform === "instagram" && <Instagram className={icon} />}
      {platform === "x" && <XLogo className={icon} />}
      {platform === "telegram" && <Send className={icon} />}
    </span>
  );
}
