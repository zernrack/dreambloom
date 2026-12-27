import "server-only";
import type { Locale } from "@/lib/i18n/config";
import { email } from "@/features/ownership/schemas";
export type Letter = { subject: string; html: string; text: string };
export type Mailer = (
  to: string,
  letter: Letter,
  id: string,
) => Promise<"accepted" | "failed" | "uncertain">;
export function letter(
  locale: Locale,
  purpose: "verify" | "recover" | "protected",
  minutes: number,
  code?: string,
): Letter {
  const fil = locale === "fil";
  const [subject, body] = {
    verify: fil
      ? [
          "Kumpirmahin ang email mo",
          "Ilagay ang code sa Dearbloom para magamit ang email mo sa pagbawi ng hardin.",
        ]
      : [
          "Verify your Dearbloom email",
          "Enter this code in Dearbloom to protect your garden with email recovery.",
        ],
    recover: fil
      ? [
          "Bumalik sa iyong mga hardin",
          "Gamitin ang code para buksan ang mga harding nakaugnay sa email mo.",
        ]
      : [
          "Find your way back",
          "Enter this code in Dearbloom to access your linked gardens.",
        ],
    protected: fil
      ? [
          "Nakumpirma na ang email mo",
          "Magagamit mo na ang email na ito para mabawi ang iyong hardin.",
        ]
      : [
          "Your garden is protected",
          "You can now use this email to recover your linked garden.",
        ],
  }[purpose];
  const hint = code
    ? fil
      ? `Magagamit nang ${minutes} minuto. Huwag ibahagi ang code. Kung hindi ikaw ang humiling nito, huwag pansinin ang email.`
      : `Expires in ${minutes} minutes. Never share this code. If you did not request it, ignore this email.`
    : "";
  const end = fil ? "Nagmamahal, Dearbloom" : "With love, Dearbloom";
  return {
    subject,
    text: [subject, body, code, hint, end].filter(Boolean).join("\n\n"),
    html: `<div lang="${locale}" style="max-width:460px;margin:auto;padding:24px;background:#fff9ec;color:#153c32;font:18px/1.5 system-ui,sans-serif"><strong style="color:#a33750">✿ Dearbloom</strong><h1 style="font-size:26px">${subject}</h1><p>${body}</p>${code ? `<p style="background:#ffda75;text-align:center;letter-spacing:5px;font:bold 30px monospace;padding:16px">${code}</p><p>${hint}</p>` : ""}<p>${end}</p></div>`,
  };
}
export function resend(env: Record<string, string | undefined>): Mailer {
  return async (to, content, id) => {
    const from = email.safeParse(env.RESEND_FROM_EMAIL);
    if (
      !from.success ||
      !email.safeParse(to).success ||
      !["development", "preview", "production"].includes(env.APP_ENV ?? "") ||
      !env.RESEND_API_KEY ||
      (env.APP_ENV !== "production" && env.RESEND_TEST_RECIPIENT !== to)
    )
      return "failed";
    const body = JSON.stringify({
      from: "Dearbloom <" + from.data + ">",
      to: [to],
      subject: content.subject,
      text: content.text,
      html: content.html,
    });
    for (let i = 0; i < 2; i++) {
      try {
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + env.RESEND_API_KEY,
            "Idempotency-Key": id,
          },
          body,
          signal: AbortSignal.timeout(4000),
          redirect: "error",
          cache: "no-store",
        });
        if (response.ok) return "accepted";
        if (response.status < 500) return "failed";
      } catch {
        /* A timeout may follow acceptance. Repeat only the identical request. */
      }
    }
    return "uncertain";
  };
}
