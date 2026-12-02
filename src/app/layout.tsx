import type { Metadata } from "next";
import { SITE_NAME } from "@/config/site";
import "./globals.css";

export const metadata: Metadata = {
  title: SITE_NAME,
  description: `${SITE_NAME} — une application, deux représentations, une seule source de vérité.`,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col font-sans" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
