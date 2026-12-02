"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

function DemoCreds() {
  return (
    <div className="card card-pad bg-amber-50 border-amber-200 text-xs text-amber-800 leading-relaxed">
      <strong>Demo accounts</strong> (pre-seeded for evaluation — change in production):
      <div className="mt-1 font-mono">admin@grantworld.io / admin123 — admin panel</div>
      <div className="font-mono">demo@grantworld.io / demo1234 — user dashboard</div>
      <div className="font-mono">donor@grantworld.io / donor1234 — B2B partner cabinet</div>
    </div>
  );
}

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/v1/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const d = await r.json();
      if (!r.ok) { setError(d.error || "Login failed"); return; }
      router.push(d.user.role === "admin" ? "/admin" : d.user.role === "partner" ? "/partner" : "/dashboard");
      router.refresh();
    } finally { setBusy(false); }
  }

  return (
    <div className="shell py-14 max-w-md">
      <h1 className="h-section mb-1">Log in</h1>
      <p className="text-muted text-sm mb-2">Welcome back to GrantWorld.</p>
      <p className="text-xs text-muted mb-6">Login is optional — basic tools work in <a className="link" href="/dashboard">free demo mode without registration</a>.</p>
      <form onSubmit={submit} className="card card-pad space-y-4">
        <div>
          <label className="label">Email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="you@company.com" />
        </div>
        <div>
          <label className="label">Password</label>
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input" placeholder="••••••••" />
        </div>
        {error && <div className="text-sm text-bad bg-red-50 border border-red-200 rounded-lg p-2.5">{error}</div>}
        <button disabled={busy} className="btn btn-primary w-full">{busy ? "Signing in…" : "Sign in"}</button>
        <p className="text-sm text-muted text-center">No account? <Link className="link" href="/register">Create one</Link></p>
      </form>
      <div className="mt-4"><DemoCreds /></div>
    </div>
  );
}

export function RegisterForm({ plan = "" }: { plan?: string }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"user" | "partner">("user");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/v1/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, name, password, role }) });
      const d = await r.json();
      if (!r.ok) { setError(d.error || "Registration failed"); return; }
      router.push(plan && plan !== "FREE" ? `/dashboard/billing?plan=${plan}` : "/dashboard");
      router.refresh();
    } finally { setBusy(false); }
  }

  return (
    <div className="shell py-14 max-w-md">
      <h1 className="h-section mb-1">Create account</h1>
      <p className="text-muted text-sm mb-6">Free plan: catalog search, 10 saved grants, deadline reminders{plan ? ` · selected plan: ${plan}` : ""}.</p>
      <form onSubmit={submit} className="card card-pad space-y-4">
        <div>
          <label className="label">Full name</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder="Jane Doe" />
        </div>
        <div>
          <label className="label">Email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="you@company.com" />
        </div>
        <div>
          <label className="label">Password (min 8 chars)</label>
          <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="input" placeholder="••••••••" />
        </div>
        <div>
          <label className="label">Account type</label>
          <select value={role} onChange={(e) => setRole(e.target.value as "user" | "partner")} className="select">
            <option value="user">Grant seeker — individual / organization</option>
            <option value="partner">Donor / fund — publish grant programs (B2B)</option>
          </select>
        </div>
        {error && <div className="text-sm text-bad bg-red-50 border border-red-200 rounded-lg p-2.5">{error}</div>}
        <button disabled={busy} className="btn btn-primary w-full">{busy ? "Creating…" : "Create account"}</button>
        <p className="text-sm text-muted text-center">Already registered? <Link className="link" href="/login">Log in</Link></p>
      </form>
    </div>
  );
}
