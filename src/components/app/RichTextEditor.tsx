import { Bold, Heading2, Italic, Link2, List, ListOrdered, Quote, Underline } from "lucide-react";
import { useEffect, useRef } from "react";

const TOOLS = [
  { cmd: "bold", icon: Bold, label: "عريض" },
  { cmd: "italic", icon: Italic, label: "مائل" },
  { cmd: "underline", icon: Underline, label: "تسطير" },
  { cmd: "formatBlock", arg: "h2", icon: Heading2, label: "عنوان" },
  { cmd: "formatBlock", arg: "blockquote", icon: Quote, label: "اقتباس" },
  { cmd: "insertUnorderedList", icon: List, label: "قائمة نقطية" },
  { cmd: "insertOrderedList", icon: ListOrdered, label: "قائمة مرقمة" },
] as const;

export function RichTextEditor({ value, onChange, placeholder }: { value: string; onChange: (html: string) => void; placeholder?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value;
  }, [value]);

  const run = (cmd: string, arg?: string) => {
    ref.current?.focus();
    document.execCommand(cmd, false, arg);
    onChange(ref.current?.innerHTML ?? "");
  };

  return (
    <div className="overflow-hidden rounded-lg border border-input bg-background/40 focus-within:ring-2 focus-within:ring-ring/50">
      <div className="flex flex-wrap gap-1 border-b border-border bg-muted/40 p-1.5">
        {TOOLS.map((t) => (
          <button key={t.label} type="button" title={t.label} aria-label={t.label} onMouseDown={(e) => e.preventDefault()} onClick={() => run(t.cmd, "arg" in t ? t.arg : undefined)} className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground">
            <t.icon className="size-4" />
          </button>
        ))}
        <button type="button" title="رابط" aria-label="رابط" onMouseDown={(e) => e.preventDefault()} onClick={() => { const url = window.prompt("أدخل الرابط"); if (url) run("createLink", url); }} className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground">
          <Link2 className="size-4" />
        </button>
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-label="نص الخبر"
        aria-multiline
        data-placeholder={placeholder}
        onInput={(e) => onChange(e.currentTarget.innerHTML)}
        className="min-h-48 p-4 leading-8 outline-hidden [&_a]:text-primary [&_a]:underline [&_blockquote]:border-r-4 [&_blockquote]:border-primary/60 [&_blockquote]:pr-3 [&_blockquote]:text-muted-foreground [&_h2]:text-xl [&_h2]:font-bold [&_ol]:list-decimal [&_ol]:pr-6 [&_ul]:list-disc [&_ul]:pr-6"
      />
    </div>
  );
}
