"use client";

import { useState } from "react";
import { Award, ExternalLink, ShieldCheck, CalendarDays, BadgeCheck } from "lucide-react";
import type { Certificate } from "@/lib/content";

function CertificatePreview({ item }: { item: Certificate }) {
  const fallback = item.credentialUrl
    ? `https://image.thum.io/get/width/1200/crop/900/noanimate/${item.credentialUrl}`
    : "";
  const [src, setSrc] = useState(item.imageUrl || fallback);

  if (!src) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-adwa-green px-6 text-center">
        <Award className="text-habesha-gold" size={38} />
        <p className="mt-3 font-heading text-lg font-bold text-white">
          {item.issuer || "Credential"}
        </p>
        <p className="mt-1 text-xs leading-5 text-white/60">
          Credential details available below
        </p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={item.title || "Certificate"}
      loading="lazy"
      onError={() => {
        if (fallback && src !== fallback) setSrc(fallback);
        else setSrc("");
      }}
      className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.045]"
    />
  );
}

function CertificateArtwork({ item }: { item: Certificate }) {
  const artwork = (
    <div className="certificate-art relative aspect-[4/3] overflow-hidden">
      <CertificatePreview item={item} />

      <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />

      <span className="absolute left-4 top-4 grid h-11 w-11 place-items-center rounded-2xl border border-white/30 bg-adwa-green/90 text-habesha-gold shadow-lg backdrop-blur">
        <Award size={18} />
      </span>

      {item.credentialUrl && (
        <span className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/45 px-3 py-1.5 text-[10px] font-black uppercase tracking-[.12em] text-white backdrop-blur">
          <ShieldCheck size={12} /> Verified source
        </span>
      )}
    </div>
  );

  if (!item.credentialUrl && !item.imageUrl) return artwork;

  return (
    <a
      href={item.credentialUrl || item.imageUrl}
      target="_blank"
      rel="noreferrer"
      className="block"
      aria-label={`Open ${item.title || "certificate"}`}
    >
      {artwork}
    </a>
  );
}

export default function Certificates({ items }: { items: Certificate[] }) {
  return (
    <section
      id="certificates"
      className="site-section site-section-certificates relative overflow-hidden py-20 sm:py-28"
    >
      <div className="mx-auto mb-10 max-w-3xl px-5 text-center sm:px-7">
        <p className="text-xs font-black uppercase tracking-[0.24em] text-terracotta">
          Credentials
        </p>
        <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-adwa-green sm:text-4xl">
          Certifications & awards
        </h2>
        <p className="mt-3 text-sm leading-7 text-foreground/55">
          Credentials, learning milestones, and achievements.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="tibeb-grid mx-auto max-w-3xl rounded-3xl border border-habesha-gold/30 bg-white/60 p-8 text-center shadow-tibeb">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-adwa-green text-habesha-gold">
            <Award size={22} />
          </div>
          <h3 className="mt-5 font-heading text-xl font-bold text-adwa-green">
            Certifications will appear here
          </h3>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-7 text-foreground/50">
            Add certificates from the private admin panel.
          </p>
        </div>
      ) : (
        <div className="mx-auto grid max-w-6xl gap-6 px-5 sm:grid-cols-2 sm:px-7 lg:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="certificate-card group overflow-hidden rounded-3xl border border-habesha-gold/35 bg-white/90 shadow-tibeb backdrop-blur"
            >
              <CertificateArtwork item={item} />

              <div className="border-t border-habesha-gold/20 p-5 sm:p-6">
                <p className="text-[10px] font-black uppercase tracking-[.18em] text-terracotta">
                  {item.issuer || "Credential"}
                </p>

                <div className="mt-2 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-heading text-lg font-bold text-adwa-green">
                      {item.title || "Certificate"}
                    </h3>

                    {item.date && (
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-foreground/45">
                        <CalendarDays size={12} />
                        {item.date}
                      </p>
                    )}
                  </div>

                  {(item.credentialUrl || item.imageUrl) && (
                    <ExternalLink
                      size={15}
                      className="mt-1 shrink-0 text-foreground/30"
                    />
                  )}
                </div>

                {item.description && (
                  <p className="mt-3 text-sm leading-6 text-foreground/55">
                    {item.description}
                  </p>
                )}

                {item.credentialId && (
                  <div className="mt-4 rounded-xl border border-adwa-green/10 bg-adwa-green/[.035] px-3 py-2">
                    <p className="break-all text-[10px] font-semibold uppercase tracking-[.08em] text-foreground/45">
                      Credential ID
                    </p>
                    <p className="mt-1 break-all text-[11px] text-adwa-green/70">
                      {item.credentialId}
                    </p>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap gap-2">
                  {item.credentialUrl ? (
                    <a
                      href={item.credentialUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="portfolio-action certificate-verify-button inline-flex items-center gap-2"
                    >
                      <BadgeCheck size={15} />
                      Verify credential
                      <ExternalLink size={12} />
                    </a>
                  ) : item.imageUrl ? (
                    <a
                      href={item.imageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="portfolio-action portfolio-action-secondary inline-flex items-center gap-2"
                    >
                      <Award size={15} />
                      View certificate
                    </a>
                  ) : (
                    <span className="certificate-unverified inline-flex items-center gap-2">
                      <ShieldCheck size={14} />
                      Verification link unavailable
                    </span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
