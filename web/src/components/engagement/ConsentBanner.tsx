"use client";

// The consent banner (spec P7): two equal choices, nothing preselected, nothing loaded until "Accept" / "לאשר". A
// landmark (section with a name) so it is reachable and axe's region rule holds; it never traps focus or blocks the
// page. `locale` is the page's language (English on the developer section, Hebrew elsewhere).
import styles from "./Consent.module.css";

export interface ConsentBannerProps {
  onAccept: () => void;
  onDecline: () => void;
  locale?: "he" | "en";
}

export function ConsentBanner({ onAccept, onDecline, locale = "he" }: ConsentBannerProps) {
  if (locale === "en") {
    return (
      <section className={styles.banner} aria-label="Consent to visit statistics" data-consent-banner="" data-ga-no-click="">
        <p className={styles.text}>
          Is it okay if I use cookies to count visits? It helps me see what people read and what to write next. Nothing is used for ads, and counting only starts if you say yes.{" "}
          <a href="/privacy/">More on the privacy page</a>
        </p>
        <div className={styles.actions}>
          <button type="button" className="btn" onClick={onAccept}>
            Yes, that is fine
          </button>
          <button type="button" className="btn" onClick={onDecline}>
            No, thanks
          </button>
        </div>
      </section>
    );
  }
  return (
    <section className={styles.banner} aria-label="הסכמה לסטטיסטיקת ביקורים" data-consent-banner="" data-ga-no-click="">
      <p className={styles.text}>
        אפשר להשתמש בעוגיות כדי לספור ביקורים? זה עוזר לי להבין מה קוראים באתר ומה כדאי לכתוב עוד. שום דבר לא משמש לפרסום, והספירה מתחילה רק אם תאשרו.{" "}
        <a href="/privacy/">פרטים בדף הפרטיות</a>
      </p>
      <div className={styles.actions}>
        <button type="button" className="btn" onClick={onAccept}>
          בסדר גמור
        </button>
        <button type="button" className="btn" onClick={onDecline}>
          לא, תודה
        </button>
      </div>
    </section>
  );
}

export default ConsentBanner;
