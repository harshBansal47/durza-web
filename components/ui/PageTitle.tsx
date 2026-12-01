import type { ElementType, ReactNode } from "react";

/**
 * Page and section titles. A route title (`h1`) uses the display face, the same one the home and
 * hub heroes use; every other level uses the display serif. Every route title goes through this
 * so scale, font and weight stay consistent instead of copy-pasting a class string per page.
 */
export default function PageTitle({
  children,
  className = "",
  as: Tag = "h1",
  id,
}: {
  children: ReactNode;
  className?: string;
  as?: ElementType;
  id?: string;
}) {
  const face = Tag === "h1" ? "font-display font-bold tracking-tight" : "font-serif font-semibold tracking-tight";
  return (
    <Tag id={id} className={`${face} text-display text-ink ${className}`}>
      {children}
    </Tag>
  );
}
