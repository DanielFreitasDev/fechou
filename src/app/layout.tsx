import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fechou - Decisões de grupo sem enrolação",
  description: "Seu grupo decide em 1 minuto, sem briga e sem enrolação. Crie uma votação, compartilhe o link e fechou!",
  openGraph: {
    title: "Fechou - Decisões de grupo sem enrolação",
    description: "Seu grupo decide em 1 minuto, sem briga e sem enrolação.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="h-full">
      <body className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}
