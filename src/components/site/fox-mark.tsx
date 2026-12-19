import { cn } from "@/lib/utils";

type FoxMarkProps = {
  className?: string;
  title?: string;
};

/** Geometric fox head used as the site mark, favicon and footer stamp. */
export function FoxMark({ className, title }: FoxMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={cn("size-8", className)}
      fill="currentColor"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M4 7.5 23.5 14.6 32 12.2l8.5 2.4L60 7.5l-4.1 26.2L42 46.9 32 58 22 46.9 8.1 33.7 4 7.5Zm7.2 6.8 1.9 12.1 6.1-3.3-8-8.8Zm41.6 0-8 8.8 6.1 3.3 1.9-12.1ZM18.2 34.2l10 3.6-6 2.9-4-6.5Zm27.6 0-4 6.5-6-2.9 10-3.6ZM29.2 46.8h5.6L32 50.4l-2.8-3.6Z"
      />
    </svg>
  );
}
