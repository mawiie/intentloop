import type { ReactNode } from "react";
import type { Metadata } from "next";
import { PosthogProvider } from "@/components/providers/posthog-provider";
import "@/app/globals.css";

export const metadata: Metadata = {
  title: "IntentLoop",
  description:
    "IntentLoop helps adults with ADHD turn intentions into concrete if-then plans through guided conversation."
};

export default function RootLayout({
  children
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <PosthogProvider />
        {children}
      </body>
    </html>
  );
}
