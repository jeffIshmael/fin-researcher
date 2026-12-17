import { isMiniPay } from "@/lib/iris/minipay";

/** Opens the phone's share sheet, or saves the file where there isn't one. */
export async function shareOrSave(file: File): Promise<"shared" | "saved" | "cancelled" | "impossible"> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return "shared";
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return "cancelled";
    }
  }
  // MiniPay ignores files a page makes by itself, so saying "saved" there would be untrue.
  if (isMiniPay()) return "impossible";
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return "saved";
}
