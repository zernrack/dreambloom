import { useEffect, useRef } from "react";
import { useLanguage } from "@/lib/i18n/client";
type Api = {
  render: (node: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Api;
  }
}
export function Turnstile({
  siteKey,
  action,
}: {
  siteKey?: string;
  action: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const { locale } = useLanguage();
  useEffect(() => {
    if (!siteKey) return;
    let widget: string | undefined;
    const mount = () => {
      if (root.current && window.turnstile && widget === undefined)
        widget = window.turnstile.render(root.current, {
          sitekey: siteKey,
          action,
          size: root.current.clientWidth < 300 ? "compact" : "flexible",
          language: locale === "fil" ? "auto" : "en",
        });
    };
    const url =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    let script = document.querySelector<HTMLScriptElement>(
      `script[src="${url}"]`,
    );
    if (!script) {
      script = document.createElement("script");
      script.src = url;
      document.head.append(script);
    }
    // A failed script must not prevent the next form attempt from retrying.
    const failed = () => script.remove();
    script.addEventListener("error", failed, { once: true });
    script.addEventListener("load", mount);
    mount();
    return () => {
      script.removeEventListener("error", failed);
      script.removeEventListener("load", mount);
      if (widget !== undefined) window.turnstile?.remove(widget);
    };
  }, [siteKey, action, locale]);
  return siteKey ? <div ref={root} /> : null;
}
