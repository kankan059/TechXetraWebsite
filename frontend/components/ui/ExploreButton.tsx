import Link from "next/link";
import type { AriaAttributes, CSSProperties, MouseEventHandler } from "react";
import styles from "./ExploreButton.module.css";

type ExploreButtonProps = AriaAttributes & {
  children: string;
  className?: string;
  accent?: string;
} & (
  | { href: string; onClick?: never }
  | { href?: never; onClick: MouseEventHandler<HTMLButtonElement> }
);

export default function ExploreButton({
  href, onClick, children, className = "", accent, ...aria
}: ExploreButtonProps) {
  const shared = {
    ...aria,
    className: styles.button + " " + className,
    style: accent ? ({ "--explore-accent": accent } as CSSProperties) : undefined,
  };
  const content = (
    <>
      {children}
      <span className={styles.arrow} aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </span>
    </>
  );

  return href !== undefined ? (
    <Link href={href} {...shared}>{content}</Link>
  ) : (
    <button type="button" onClick={onClick} {...shared}>{content}</button>
  );
}
