"use client";

import { useEnhanced } from "@/components/panel/NoJsToggle";

/**
 * The project list's `ul`, marked `data-enhanced` once the page's
 * JavaScript runs (see `useEnhanced`), so the styles can space the
 * projects differently without it. The items come from the server.
 */
export function EnhancedList({
  className,
  style,
  children,
}: {
  className: string;
  style: React.CSSProperties;
  children: React.ReactNode;
}) {
  const { enhanced } = useEnhanced();

  return (
    <ul
      className={className}
      style={style}
      data-enhanced={enhanced || undefined}
    >
      {children}
    </ul>
  );
}
