import Home from "./home";
import { siteConfig } from "./search";
import type { Locale } from "@/lib/i18n/config";

export function Landing({ locale }: { locale: Locale }) {
  const { origin, index } = siteConfig();
  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Dearbloom",
    url: origin + "/",
    inLanguage: ["en", "fil"],
  };
  return (
    <>
      {index && locale === "en" && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(website).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <Home />
    </>
  );
}
