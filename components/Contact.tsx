"use client";

import { FormEvent, useState } from "react";
import { ArrowDownToLine, CheckCircle2, Send } from "lucide-react";

export default function Contact({ cvUrl = "/assets/certificates/cv.pdf" }: { cvUrl?: string }) {
  const [status, setStatus] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setStatus("Sending...");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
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
    }
  }

  return (
    <section id="contact" className="site-section site-section-contact relative overflow-hidden py-20 sm:py-24">
      <div className="mx-auto max-w-4xl rounded-[2.2rem] border border-habesha-gold/30 bg-white/75 p-1 shadow-tibeb backdrop-blur">
        <div className="rounded-[1.7rem] bg-background/90 p-5 text-left sm:p-9 lg:p-11">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-terracotta">Contact</p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-adwa-green sm:text-4xl">Send a message</h2>
            <p className="mt-3 text-sm leading-7 text-adwa-green/75">Have a project, opportunity, or idea? Share the details and I&apos;ll get back to you.</p>
            <a href={cvUrl} download className="portfolio-action portfolio-action-secondary mt-5 inline-flex items-center gap-2">
              <ArrowDownToLine size={15} /> Download CV
            </a>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="text-xs font-bold uppercase tracking-[0.15em] text-adwa-green">Name<input required name="name" placeholder="Your name" className="mt-2 w-full rounded-xl border border-habesha-gold/35 bg-white px-4 py-3.5 text-sm font-normal tracking-normal text-foreground placeholder:text-foreground/45 outline-none transition focus:border-adwa-green focus:ring-2 focus:ring-habesha-gold/20" /></label>
              <label className="text-xs font-bold uppercase tracking-[0.15em] text-adwa-green">Email<input required type="email" name="email" placeholder="you@example.com" className="mt-2 w-full rounded-xl border border-habesha-gold/35 bg-white px-4 py-3.5 text-sm font-normal tracking-normal text-foreground placeholder:text-foreground/45 outline-none transition focus:border-adwa-green focus:ring-2 focus:ring-habesha-gold/20" /></label>
            </div>
            <label className="block text-xs font-bold uppercase tracking-[0.15em] text-adwa-green">Message<textarea required name="message" rows={6} placeholder="Tell me about your project or opportunity" className="mt-2 w-full resize-y rounded-xl border border-habesha-gold/35 bg-white px-4 py-3.5 text-sm font-normal tracking-normal text-foreground placeholder:text-foreground/45 outline-none transition focus:border-adwa-green focus:ring-2 focus:ring-habesha-gold/20" /></label>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button type="submit" className="portfolio-action inline-flex min-h-12 w-full items-center justify-center gap-2 sm:w-auto"><Send size={15} /> Send Message</button>
              {status && <p className="inline-flex items-center gap-2 text-sm text-adwa-green"><CheckCircle2 size={15} /> {status}</p>}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
