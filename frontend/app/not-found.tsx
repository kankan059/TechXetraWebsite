import ExploreButton from "@/components/ui/ExploreButton";
import styles from "./not-found.module.css";

export default function NotFound() {
  return (
    <main className={styles.scene}>
      <div className={styles.sky} aria-hidden="true" />
      <div className={styles.message}>
        <div className={styles.orbit} aria-hidden="true" />
        <h1><span className="sr-only">404 — </span>Page not found</h1>
        <p>This page may have moved or the link may be broken.</p>
        <ExploreButton href="/">Back to TechXetra</ExploreButton>
      </div>
    </main>
  );
}
