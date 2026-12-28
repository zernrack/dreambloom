"use client";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n/client";
import { verifiedQr } from "@/lib/verified-qr";
import { supportQr } from "@/lib/env/support-qr";
import { PixelIcon } from "./pixel-icon";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";

const qr = supportQr(
  process.env.NEXT_PUBLIC_SUPPORT_QR_URL,
  process.env.NEXT_PUBLIC_SUPPORT_QR_SHA256,
);
const copy = {
  en: {
    title: "Support Dearbloom",
    note: "Enjoying the garden? An optional tip helps keep Dearbloom growing.",
    alt: "Bank transfer QR code for Dearbloom",
    scan: "Scan with your banking app. Check the recipient and amount before sending.",
    loading: "Checking QR code…",
    error: "The QR code couldn’t load. Please try again later.",
  },
  fil: {
    title: "Suportahan ang Dearbloom",
    note: "Nagustuhan mo ang hardin? Makakatulong ang kusang-loob mong suporta sa paglago ng Dearbloom.",
    alt: "QR code para sa paglipat ng pera sa Dearbloom",
    scan: "I-scan gamit ang app ng bangko. Tiyakin ang pangalan ng tatanggap at ang halaga bago magpadala.",
    loading: "Sinusuri ang QR code…",
    error: "Hindi maipakita ang QR code. Subukan ulit mamaya.",
  },
};

export function CreatorSupport({ prominent = false }: { prominent?: boolean }) {
  const { locale, t } = useLanguage();
  if (!qr) return null;
  const text = copy[locale];
  return (
    <Dialog>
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
        <VerifiedImage text={text} />
      </DialogContent>
    </Dialog>
  );
}

// Mounted only while the dialog is open. Each opening gets a fresh check.
function VerifiedImage({ text }: { text: (typeof copy)["en"] }) {
  const [image, setImage] = useState<string>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!qr) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
      setFailed(true);
    }, 12000);
    let active = true;
    let objectUrl: string | undefined;
    verifiedQr(qr, controller.signal)
      .then((blob) => {
        if (!active || controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setImage(objectUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, []);
  if (failed || !image)
    return (
      <p role="status" className="text-base">
        {failed ? text.error : text.loading}
      </p>
    );
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image}
        alt={text.alt}
        onError={() => setFailed(true)}
        className="mx-auto max-h-[42dvh] w-full max-w-72 bg-white object-contain p-3"
      />
      <p className="text-base">{text.scan}</p>
    </>
  );
}
