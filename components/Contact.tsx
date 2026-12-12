"use client";

import { FormEvent, useState } from "react";
import { ArrowDownToLine, CheckCircle2, LoaderCircle, Send } from "lucide-react";

export default function Contact({ cvUrl = "/assets/certificates/cv.pdf" }: { cvUrl?: string }) {
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setSending(true);
    setStatus("Sending...");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        credentials: "omit",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(formData.get("name") ?? ""),
          email: String(formData.get("email") ?? ""),
          message: String(formData.get("message") ?? ""),
        }),
      });
      const result = (await response.json()) as { ok: boolean; message: string };
      setStatus(result.message);
      if (result.ok) form.reset();
    } catch {
      setStatus("The message could not be sent.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section id="contact" className="site-section site-section-contact relative overflow-hidden py-20 sm:py-24">
      <div className="contact-layout mx-auto grid max-w-6xl items-start gap-10 px-5 sm:px-7 lg:grid-cols-[.8fr_1.2fr] lg:gap-16">
        <div className="contact-intro">
          <p className="contact-kicker">LET&apos;S TALK</p>
          <h2 className="mt-3 font-heading text-4xl font-bold leading-tight text-adwa-green sm:text-5xl">Have something<br className="hidden sm:block" /> in mind?</h2>
          <p className="mt-5 max-w-md text-sm leading-7 text-foreground/70">Have a project, opportunity, or idea? Send a note and I&apos;ll get back to you.</p>
          <a href={cvUrl} download className="portfolio-action portfolio-action-secondary mt-6 inline-flex items-center gap-2">
            <ArrowDownToLine size={15} /> Download CV
          </a>
          <p className="contact-index">DAGIM DESALEGN <span>•</span> FULL-STACK DEVELOPER</p>
        </div>

        <form onSubmit={handleSubmit} className="contact-form">
          <div className="contact-form-heading"><span>01</span><p>Send a message</p></div>
          <div className="contact-fields">
            <label className="contact-field">Name<input required name="name" placeholder="Your name" autoComplete="name" maxLength={80} /></label>
            <label className="contact-field">Email<input required type="email" name="email" placeholder="you@example.com" autoComplete="email" maxLength={160} /></label>
            <label className="contact-field contact-field-wide">Message<textarea required name="message" rows={5} placeholder="Tell me about your project or opportunity" minLength={10} maxLength={3000} /></label>
          </div>
          <div className="contact-submit-row">
            <button type="submit" className="portfolio-action contact-submit" disabled={sending}>
              <span className="contact-submit-content">{sending ? <LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> : <Send size={17} strokeWidth={2.25} aria-hidden="true" />}<span>{sending ? "Sending..." : "Send message"}</span></span>
            </button>
            {status && <p className="contact-status" role="status" aria-live="polite"><CheckCircle2 size={15} /> {status}</p>}
          </div>
        </form>
      </div>
    </section>
  );
}
