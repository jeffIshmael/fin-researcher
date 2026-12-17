"use client";

import { useEffect, useState } from "react";
import { isMiniPay } from "@/lib/iris/minipay";

const PRIMARY = "flex h-13 w-full items-center justify-center rounded-full bg-accent type-body font-semibold text-on-accent disabled:opacity-50";
const SECONDARY = "flex h-12 flex-1 items-center justify-center rounded-full border border-border type-small font-semibold text-text";

/**
 * A picture, its caption and the ways to send it. Phones' own share menu comes first, because it takes the picture along.
 * X cannot be handed a picture through a link, so on a computer it is copied, ready to paste into the post. MiniPay can do
 * neither, so there the link does the work: WhatsApp and X show a picture under it.
 */
export function SharePanel({
  picture,
  fileName,
  caption: suggested,
  link,
  saveUrl,
  amounts,
  onAmounts,
  onToast,
}: {
  /** Null while it is being made. */
  picture: Blob | null;
  fileName: string;
  caption: string;
  link: string;
  /** Where the picture can be downloaded from, for browsers that cannot save one by themselves. */
  saveUrl?: string;
  amounts: boolean;
  /** Absent when there are no amounts to show. */
  onAmounts?: (on: boolean) => void;
  onToast: (msg: string) => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const [own, setOwn] = useState<string | null>(null);
  /** The picture is on the clipboard, and X is next. */
  const [copied, setCopied] = useState(false);
  const caption = own ?? suggested;
  const message = `${caption}\n${link}`;
  const inMiniPay = isMiniPay();
  const file = picture && new File([picture], fileName, { type: "image/png" });
  const phone = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  const native = file !== null && typeof navigator !== "undefined" && Boolean(navigator.canShare?.({ files: [file] }));

  useEffect(() => {
    if (!picture) return;
    const url = URL.createObjectURL(picture);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address only exists once the picture does
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [picture]);

  async function share() {
    if (!file) return;
    try {
      await navigator.share({ files: [file], text: message });
    } catch (e) {
      if (e instanceof Error && e.name !== "AbortError") onToast("Couldn't open sharing. Try WhatsApp or copy the link.");
    }
  }
  const xPost = `https://x.com/intent/post?text=${encodeURIComponent(message)}`;
  /** Where the share menu exists but this is a computer, X is still better served by pasting. */
  const canPaste = !inMiniPay && typeof ClipboardItem !== "undefined" && Boolean(navigator.clipboard?.write);
  async function copyForX() {
    if (!picture) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": picture })]);
      setCopied(true);
    } catch {
      window.open(xPost, "_blank", "noopener");
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      onToast("Copied");
    } catch {
      onToast("Couldn't copy that.");
    }
  }
  function save() {
    if (!preview) return;
    const a = document.createElement("a");
    a.href = preview;
    a.download = fileName;
    a.click();
    onToast("Picture saved");
  }

  const tab = inMiniPay ? undefined : "_blank";
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(message)}`;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-[170px] flex-1 items-center justify-center">
        {preview && picture ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={caption} className="iris-block-enter max-h-full max-w-full rounded-[18px] object-contain" style={{ maxHeight: "clamp(170px, calc(100dvh - 450px), 440px)" }} />
        ) : (
          <p className="type-small text-text-muted">Making your picture…</p>
        )}
      </div>

      {onAmounts && (
        <div className="mt-2 flex min-h-11 items-center justify-between">
          <span className="type-body text-text">Show amounts</span>
          <button
            type="button"
            role="switch"
            aria-checked={amounts}
            aria-label="Show amounts"
            onClick={() => onAmounts(!amounts)}
            className={`h-8 w-14 rounded-full border p-[3px] transition-colors ${amounts ? "border-accent bg-accent" : "border-border bg-surface"}`}
          >
            <span className={`block h-6 w-6 rounded-full transition-transform ${amounts ? "translate-x-6 bg-on-accent" : "bg-text-muted"}`} />
          </button>
        </div>
      )}
      <textarea
        aria-label="Caption"
        value={caption}
        onChange={(e) => setOwn(e.target.value)}
        rows={2}
        maxLength={240}
        className="mt-2 w-full shrink-0 select-text resize-none rounded-[14px] border border-border bg-surface px-3.5 py-2.5 type-small text-text outline-none focus:border-accent"
      />

      {copied ? (
        <div className="iris-block-enter mt-3 space-y-2" role="status">
          <p className="text-center type-small text-text">Your picture is copied. Paste it into the post on X.</p>
          <a href={xPost} target="_blank" rel="noopener noreferrer" className={PRIMARY}>
            Open X
          </a>
          <button type="button" onClick={() => setCopied(false)} className="h-11 w-full type-small font-semibold text-text-muted">
            Other ways to share
          </button>
        </div>
      ) : (
      <div className="mt-3 space-y-2">
        {native ? (
          <button type="button" onClick={() => void share()} className={PRIMARY}>
            Share picture
          </button>
        ) : (
          <a href={whatsapp} target={tab} rel="noopener noreferrer" className={PRIMARY}>
            Share on WhatsApp
          </a>
        )}
        <div className="flex gap-2">
          {native && phone ? (
            <button type="button" onClick={() => void share()} className={SECONDARY}>
              Post on X
            </button>
          ) : canPaste ? (
            <button type="button" onClick={() => void copyForX()} disabled={!picture} className={SECONDARY}>
              Post on X
            </button>
          ) : (
            <a href={xPost} target={tab} rel="noopener noreferrer" className={SECONDARY}>
              Post on X
            </a>
          )}
          <button type="button" onClick={() => void copy()} className={SECONDARY}>
            Copy link
          </button>
          {!inMiniPay ? (
            <button type="button" onClick={save} disabled={!preview} className={SECONDARY}>
              Save
            </button>
          ) : (
            saveUrl && (
              <a href={saveUrl} className={SECONDARY}>
                Save
              </a>
            )
          )}
        </div>
        <p className="text-center type-caption text-text-muted">
          {inMiniPay ? "A picture shows under your link. To keep this one, take a screenshot." : native && phone ? "Pick X, WhatsApp or your Status. The picture goes along." : "Post on X copies the picture, so you can paste it in."}
        </p>
      </div>
      )}
    </div>
  );
}
