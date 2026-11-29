import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ARABI365 STUDIO" },
      { name: "description", content: "لوحة إدارة النشر والمحتوى لمنصة عربي 365 الإخبارية." },
      { property: "og:title", content: "ARABI365 STUDIO" },
      { property: "og:description", content: "لوحة إدارة النشر والمحتوى لمنصة عربي 365 الإخبارية." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});
