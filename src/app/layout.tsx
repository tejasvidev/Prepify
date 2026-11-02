import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Prepify — Technical placement preparation",
  description:
    "A focused preparation platform built around explainable competency insights and personalized learning roadmaps.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
