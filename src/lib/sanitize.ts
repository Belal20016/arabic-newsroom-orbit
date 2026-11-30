import DOMPurify from "dompurify";

const ALLOWED_TAGS = ["b", "strong", "i", "em", "u", "h2", "h3", "blockquote", "ul", "ol", "li", "p", "div", "br", "a", "span"];

/** Strips scripts, event handlers and unknown tags from post body HTML. Browser only; returns "" during SSR. */
export function sanitizeHtml(html: string): string {
  if (typeof window === "undefined") return "";
  const clean = DOMPurify.sanitize(html, { ALLOWED_TAGS, ALLOWED_ATTR: ["href"], ALLOWED_URI_REGEXP: /^(?:https?:|mailto:)/i });
  // Links open in a new tab without access to this page.
  return clean.replace(/<a /g, '<a target="_blank" rel="noopener noreferrer" ');
}
