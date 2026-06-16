import type { Metadata } from "next";
import { UserProvider } from "@auth0/nextjs-auth0/client";
import "./globals.css";

export const metadata: Metadata = {
  title: "GreenCI",
  description: "Carbon-aware CI/CD routing for GitHub pull requests.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <UserProvider>{children}</UserProvider>
      </body>
    </html>
  );
}
