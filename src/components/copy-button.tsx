"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { copyText } from "@/lib/format";
import type { ComponentProps } from "react";

type CopyButtonProps = {
  value: string;
  label?: string;
  variant?: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
  className?: string;
};

export function CopyButton({
  value,
  label = "Copiar",
  variant = "ghost",
  size = "icon-sm",
  className,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const ok = await copyText(value);
    if (ok) {
      setCopied(true);
      if (size !== "icon-sm" && size !== "icon-xs" && size !== "icon") {
        toast.success("Copiado al portapapeles");
      }
      window.setTimeout(() => setCopied(false), 1500);
    } else {
      toast.error("No se pudo copiar");
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleCopy}
      aria-label={label}
      title={label}
      className={className}
    >
      {copied ? <CheckIcon className="text-primary" /> : <CopyIcon />}
    </Button>
  );
}
