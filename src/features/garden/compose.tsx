import { useLanguage } from "@/lib/i18n/client";
import { Turnstile } from "@/features/ownership/turnstile";
import type { Draft, Problem } from "@/features/contributions/contracts";
import { PixelFlower } from "./flower";
import { lengthOf, limits, validText } from "@/lib/text";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldError,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DialogTitle, DialogDescription } from "@/components/ui/dialog";
import type { Species } from "./model";

export function Compose({
  flower,
  confirm,
  guest,
  draft,
  pending,
  blocked,
  errorCode,
  attempt,
}: {
  flower: Species;
  confirm: (draft: Draft, captcha: string) => void;
  guest?: { siteKey?: string; location: string };
  draft?: Draft;
  pending: boolean;
  blocked?: string;
  errorCode?: Problem;
  attempt: number;
}) {
  const { t, message, number } = useLanguage();
  const [over, setOver] = useState(0);
  const [signed, setSigned] = useState(draft?.sender != null);
  const [length, setLength] = useState(lengthOf(draft?.message ?? ""));
  const [error, setError] = useState<"message" | "signature">();
  return (
    <>
      <DialogTitle>{message("compose", { flower: t[flower] })}</DialogTitle>
      <DialogDescription>
        {guest ? (
          <span className="flex items-center gap-3 border-y-2 border-[#e6ce9e] bg-secondary px-3 py-2 text-foreground">
            <span className="w-10 shrink-0">
              <PixelFlower flower={flower} />
            </span>
            <span>
              <b className="block text-primary">{guest.location}</b>
              {t.privateNote}
            </span>
          </span>
        ) : (
          t.discard
        )}
      </DialogDescription>
      <form
        autoComplete="off"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          for (const key of signed
            ? (["message", "signature"] as const)
            : (["message"] as const)) {
            const field = form.elements.namedItem(key) as
              HTMLTextAreaElement | HTMLInputElement;
            const limit = key === "message" ? limits.message : limits.sender;
            const invalid = !validText(field.value, limit);
            if (!field.value.trim() || invalid) {
              setOver(invalid ? limit : 0);
              setError(key);
              field.focus();
              return;
            }
          }
          const data = new FormData(form);
          confirm(
            {
              message: String(data.get("message")),
              sender: signed ? String(data.get("signature")) : null,
            },
            String(data.get("cf-turnstile-response") ?? ""),
          );
        }}
      >
        <fieldset disabled={pending}>
          <FieldGroup className="gap-2.5">
            <Field data-invalid={error === "message"}>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="message">
                  {guest ? t.yourNote : t.message}
                </FieldLabel>{" "}
                <span className="shrink-0 text-right text-sm">
                  {number(length)} / {number(limits.message)}
                </span>
              </div>
              <Textarea
                id="message"
                className="min-h-24"
                defaultValue={draft?.message}
                onInput={(event) =>
                  setLength(lengthOf(event.currentTarget.value))
                }
                name="message"
                required
                spellCheck={false}
                aria-invalid={error === "message"}
                aria-describedby={
                  error === "message" ? "note-error" : undefined
                }
                placeholder={t.remember}
                onChange={() => setError(undefined)}
              />
              {error === "message" ? (
                <FieldError id="note-error">
                  {over ? message("tooLong", { n: over }) : t.missing}
                </FieldError>
              ) : null}
            </Field>
            <label className="flex min-h-11 items-center gap-3 text-base">
              <input
                type="checkbox"
                className="size-5 accent-primary"
                checked={signed}
                onChange={(e) => {
                  setSigned(e.target.checked);
                  setError(undefined);
                }}
              />
              {t.sign} {signed ? "" : t.anon}
            </label>
            {signed ? (
              <Field data-invalid={error === "signature"}>
                <FieldLabel htmlFor="signature">{t.name}</FieldLabel>
                <Input
                  id="signature"
                  defaultValue={draft?.sender ?? ""}
                  name="signature"
                  required
                  spellCheck={false}
                  aria-invalid={error === "signature"}
                  aria-describedby={
                    error === "signature" ? "name-error" : undefined
                  }
                  onChange={() => setError(undefined)}
                />
                {error === "signature" ? (
                  <FieldError id="name-error">
                    {over ? message("tooLong", { n: over }) : t.signature}
                  </FieldError>
                ) : null}
              </Field>
            ) : null}
            {guest && (
              <Turnstile key={attempt} siteKey={guest.siteKey} action="plant" />
            )}
            {errorCode && <FieldError>{t[errorCode]}</FieldError>}
            {blocked && <p role="status">{blocked}</p>}
            <Button type="submit" disabled={pending || !!blocked}>
              {pending
                ? t.saving
                : guest
                  ? errorCode
                    ? t.plantRetry
                    : t.plantNow
                  : t.confirm}
            </Button>
          </FieldGroup>
        </fieldset>
      </form>
    </>
  );
}
