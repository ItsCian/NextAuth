"use client";

import { Check, Copy } from "lucide-react";
import { type ComponentProps, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

/** How long the button shows "Copied" before going back to its label. */
const RESET_AFTER_MS = 2000;

interface CopyButtonProps
  extends Omit<ComponentProps<typeof Button>, "onClick" | "children"> {
  /** The text written to the clipboard. */
  value: string;
  /** Button text before copying. */
  label?: string;
}

/**
 * Copies `value` to the clipboard and confirms it for a moment.
 * The confirmation is announced to screen readers.
 */
export function CopyButton({
  value,
  label = "Copy",
  variant = "outline",
  ...props
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), RESET_AFTER_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      // Clipboard access can be refused. The text is still on screen to copy by hand.
    }
  }

  return (
    <Button type="button" variant={variant} onClick={copy} {...props}>
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </Button>
  );
}
