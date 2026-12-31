import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Inter, Noto_Sans_Ethiopic, Space_Grotesk } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoEthiopic = Noto_Sans_Ethiopic({
  subsets: ["ethiopic"],
  variable: "--font-noto-ethiopic",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Dagim Desalegn | Full-Stack Software Engineer",
  description:
    "Dagim Desalegn is a full-stack software engineer from Ethiopia, building thoughtful digital products with modern web technologies.",
  keywords: ["Full-Stack Developer", "Next.js", "React", "Ethiopia", "Portfolio"],
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://dagim.me"),
  icons: {
    icon: [{ url: "/assets/profile/1796051830594-1000106376.jpg", type: "image/jpeg" }],
    apple: "/assets/profile/1796051830594-1000106376.jpg",
  },
  twitter: {
    card: "summary_large_image",
    title: "Dagim Desalegn | Full-Stack Software Engineer",
    description: "Full-stack software engineer building thoughtful digital products. Explore selected projects, experience, skills, and credentials.",
    images: ["/assets/profile/1796051830594-1000106376.jpg"],
  },
  openGraph: {
    title: "Dagim Desalegn — Full-Stack Developer",
    description: "A modern Ethiopian-inspired developer portfolio.",
    type: "website",
    images: ["/assets/profile/1796051830594-1000106376.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-room-mode="night" className={`${spaceGrotesk.variable} ${inter.variable} ${notoEthiopic.variable}`}>
      <body className="bg-background font-body text-foreground antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
