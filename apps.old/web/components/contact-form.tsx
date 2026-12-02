"use client";
import { useState } from "react";

export function ContactForm({ defaultSubject = "" }: { defaultSubject?: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState(defaultSubject);
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const r = await fetch("/api/v1/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, subject, message }) });
    setState(r.ok ? "sent" : "error");
  }

  if (state === "sent") {
    return <div className="card card-pad text-sm text-ok bg-green-50 border-green-200">✓ Message sent. Our team will reply to <strong>{email}</strong>.</div>;
  }

  return (
    <form onSubmit={submit} className="card card-pad space-y-4">
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="label">Your name</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="input" />
        </div>
        <div>
          <label className="label">Email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" />
        </div>
      </div>
      <div>
        <label className="label">Subject</label>
        <select value={subject} onChange={(e) => setSubject(e.target.value)} className="select">
          <option value="">General question</option>
          <option value="Enterprise">Enterprise / White label</option>
          <option value="Partnership">Data partnership / source onboarding</option>
          <option value="Billing">Billing</option>
          <option value="Bug">Problem report</option>
        </select>
      </div>
      <div>
        <label className="label">Message</label>
        <textarea required rows={6} value={message} onChange={(e) => setMessage(e.target.value)} className="textarea" />
      </div>
      {state === "error" && <div className="text-sm text-bad">Failed to send — please retry.</div>}
      <button disabled={state === "sending"} className="btn btn-primary">{state === "sending" ? "Sending…" : "Send message"}</button>
    </form>
  );
}
