import type { ComponentProps } from "react";

type TextLinkProps = ComponentProps<"a"> & { external?: boolean };

/** Quiet inline link: underline offset shifts on hover, no transforms. */
export function TextLink({ external, className = "", ...props }: TextLinkProps) {
  const isExternal = external ?? /^(https?:|mailto:)/.test(props.href ?? "");
  return (
    <a
      {...props}
      {...(isExternal && !props.href?.startsWith("mailto:")
        ? { target: "_blank", rel: "noopener noreferrer" }
        : {})}
      className={`underline decoration-border underline-offset-4 transition-colors hover:decoration-secondary ${className}`}
    />
  );
}
