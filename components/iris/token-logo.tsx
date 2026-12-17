import Image from "next/image";
import { tokenLogo } from "@/lib/iris/tokens";

/** A token's own logo. Tokens without one get a plain dot, so a row never loses its shape. */
export function TokenLogo({ token, size = 24, className = "" }: { token: string; size?: number; className?: string }) {
  const src = tokenLogo(token);
  return src ? (
    <Image src={src} alt="" width={size} height={size} unoptimized className={`shrink-0 ${className}`} />
  ) : (
    <span className={`shrink-0 rounded-full bg-border ${className}`} style={{ width: size, height: size }} aria-hidden />
  );
}
