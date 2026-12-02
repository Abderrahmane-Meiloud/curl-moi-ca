import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "curl-moi ça",
  description: "curl-moi ça — une application, deux représentations, une seule source de vérité.",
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
