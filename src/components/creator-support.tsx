"use client";
import { useState } from "react";
import { useLanguage } from "@/lib/i18n/client";
import { supportQrUrl } from "@/lib/env/support-qr";
import { PixelIcon } from "./pixel-icon";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";

const url = supportQrUrl(process.env.NEXT_PUBLIC_SUPPORT_QR_URL);
const copy = {
  en: {
    title: "Support Dearbloom",
    note: "Enjoying the garden? An optional tip helps keep Dearbloom growing.",
    alt: "Bank transfer QR code for Dearbloom",
    scan: "Scan with your banking app or save the image to import it. Check the recipient and amount before sending.",
    open: "Open QR image",
    loading: "Loading QR code…",
    error: "The QR code couldn’t load. Please try again later.",
  },
  fil: {
    title: "Suportahan ang Dearbloom",
    note: "Nagustuhan mo ang hardin? Makakatulong ang kusang-loob mong suporta sa paglago ng Dearbloom.",
    alt: "QR code para sa paglipat ng pera sa Dearbloom",
    scan: "I-scan sa app ng bangko o i-save ang larawan at piliin ito sa app. Tiyakin ang pangalan ng tatanggap at ang halaga bago magpadala.",
    open: "Buksan ang larawan ng QR code",
    loading: "Nilo-load ang QR code…",
    error: "Hindi maipakita ang QR code. Subukan ulit mamaya.",
  },
};

export function CreatorSupport({ prominent = false }: { prominent?: boolean }) {
  const { locale, t } = useLanguage();
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  if (!url) return null;
  const text = copy[locale];
  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) setState("loading");
      }}
    >
      <DialogTrigger
        className={
          prominent
            ? "mb-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-sm bg-background px-4 font-semibold text-foreground shadow-garden hover:bg-secondary min-[900px]:absolute min-[900px]:top-5 min-[900px]:left-6"
            : "inline-flex min-h-11 items-center justify-center gap-2 text-petal underline underline-offset-4"
        }
      >
        <PixelIcon name="heart" className="text-petal" />
        {text.title}
      </DialogTrigger>
      <DialogContent closeLabel={t.close} className="text-center">
        <DialogTitle>{text.title}</DialogTitle>
        <DialogDescription>{text.note}</DialogDescription>
        {state !== "ready" && (
          <p role="status" className="text-base">
            {state === "error" ? text.error : text.loading}
          </p>
        )}
        {/* Preserve the bank's original image and quiet zone without an image proxy. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={text.alt}
          referrerPolicy="no-referrer"
          onLoad={() => setState("ready")}
          onError={() => setState("error")}
          hidden={state !== "ready"}
          className="mx-auto max-h-[42dvh] w-full max-w-72 bg-white object-contain p-3"
        />
        {state === "ready" && (
          <>
            <p className="text-base">{text.scan}</p>
            <a
              className="inline-flex min-h-11 items-center justify-center gap-2 text-base font-semibold text-petal underline underline-offset-4"
              href={url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {text.open}
              <PixelIcon name="arrow" />
            </a>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
