import logo from "@/assets/arabi365-logo.png.asset.json";
import { cn } from "@/lib/utils";

/**
 * The official ARABI365 logo, shown unchanged (original colors and aspect ratio).
 * It sits on a light plate so the navy lettering stays readable on the dark theme.
 */
export function Logo({ className, imgClassName, priority = false }: { className?: string; imgClassName?: string; priority?: boolean }) {
  return (
    <span className={cn("inline-flex items-center justify-center rounded-xl bg-logo-plate px-3 py-2 shadow-sm", className)}>
      <img
        src={logo.url}
        alt="عربي 365"
        width={1796}
        height={568}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        className={cn("h-8 w-auto object-contain", imgClassName)}
      />
    </span>
  );
}
