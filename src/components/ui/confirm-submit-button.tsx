"use client";

import { SubmitButton } from "@/components/ui/submit-button";
import type { ButtonProps } from "@/components/ui/button";

export function ConfirmSubmitButton({
  confirmText,
  children,
  ...props
}: ButtonProps & { confirmText: string; pendingText?: string }) {
  return (
    <SubmitButton
      {...props}
      onClick={(event) => {
        if (!window.confirm(confirmText)) {
          event.preventDefault();
        }
        props.onClick?.(event);
      }}
    >
      {children}
    </SubmitButton>
  );
}
