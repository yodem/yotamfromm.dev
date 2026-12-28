/** Shown on every admin page while sign-in is not configured on this deployment (no keys yet). */
export default function NotConfigured() {
  return (
    <main className="admin-main">
      <h1>ניהול האתר</h1>
      <p className="admin-notice" role="status">
        הכניסה לניהול עוד לא הוגדרה בשרת הזה. כדי להפעיל אותה, הגדירו AUTH_SECRET, AUTH_GITHUB_ID, AUTH_GITHUB_SECRET ו-ADMIN_GITHUB_ID.
      </p>
    </main>
  );
}
