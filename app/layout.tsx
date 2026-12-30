import type { Metadata } from "next";
import "@fontsource/fira-sans/400.css";
import "@fontsource/fira-sans/600.css";
import "@fontsource/fira-sans-condensed/400.css";
import "@fontsource/fira-sans-condensed/600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "IT Quizzes", template: "%s | IT Quizzes" },
  description: "IT quizzes for everyone: pick a quiz, beat the clock, keep your best score.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
