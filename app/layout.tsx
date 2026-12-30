import type { Metadata } from "next";
import { Suspense } from "react";
import "@fontsource/fira-sans/400.css";
import "@fontsource/fira-sans/600.css";
import "@fontsource/fira-sans-condensed/400.css";
import "@fontsource/fira-sans-condensed/600.css";
import "./globals.css";
import { I18nProvider } from "@/components/i18n";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { getLang } from "@/lib/i18n/server";
import { EARLY_SCRIPT } from "@/lib/theme";

export const metadata: Metadata = {
  title: { default: "Quizzes", template: "%s | Quizzes" },
  description: "Find out your level: languages, IT, science, music and more. In English, Ukrainian, German and Russian.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script below sets the theme and the language before React starts.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: EARLY_SCRIPT }} />
      </head>
      <body className="min-h-dvh antialiased">
        <Suspense>
          <Localized>{children}</Localized>
        </Suspense>
      </body>
    </html>
  );
}

async function Localized({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <I18nProvider lang={lang} dictionary={dictionaries[lang]}>
      {children}
    </I18nProvider>
  );
}
