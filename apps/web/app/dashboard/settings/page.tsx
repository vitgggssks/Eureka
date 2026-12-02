export const dynamic = "force-dynamic";

export default function SettingsPage() {
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-xl font-bold text-ink">Account Settings</h1>
      <div className="card card-pad space-y-4 text-sm">
        <div className="panel-title">Interface language</div>
        <p className="text-muted">Switch languages using the selector in the public site header. Supported: English, Українська, Deutsch, Polski, Français, Español, Italiano. Untranslated strings fall back to English.</p>
        <div className="panel-title">Security (production API)</div>
        <p className="text-muted">OAuth2/OIDC single sign-on, MFA enrollment and session revocation are wired in the NestJS auth module (apps/api). Session cookies are HttpOnly + SameSite=Lax; production uses Secure cookies.</p>
        <div className="panel-title">Data export</div>
        <p className="text-muted">Request a full data export (saved grants, applications, documents metadata) from the API: <code className="kbd">GET /api/v1/account/export</code> — implemented in the Postgres-backed service.</p>
      </div>
    </div>
  );
}
