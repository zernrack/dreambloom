import { useLanguage } from "@/lib/i18n/client";

// A public build setting only. No query fields, context, or automatic submission.
const address = process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "";
const configured =
  /^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(
    address,
  ) && address.length <= 254;
export function Support({
  topic,
}: {
  topic: "reportGarden" | "reportLetter" | "privacyHelp";
}) {
  const { t } = useLanguage();
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer underline underline-offset-4">
        {t[topic]}
      </summary>
      <SupportContact />
    </details>
  );
}

export function SupportContact() {
  const { t } = useLanguage();
  return (
    <>
      <p>{t.supportSafety}</p>
      {configured ? (
        <a
          className="inline-flex min-h-11 items-center break-all underline"
          href={"mailto:" + address}
        >
          {address}
        </a>
      ) : (
        <p>{t.supportOffline}</p>
      )}
    </>
  );
}
