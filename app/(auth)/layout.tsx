import "@fontsource/figtree/400.css";
import "@fontsource/figtree/600.css";
import { LanguageMenu } from "@/components/language-menu";

/** Three pulsing lights on a dark sky: the look of the previous site, QuizzesV2. */
export default function GuestLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="night relative min-h-dvh overflow-hidden bg-linear-to-b/srgb from-[#581c87] via-[#111827] to-black">
      <div aria-hidden className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 size-[500px] animate-pulse rounded-full bg-[#9333ea] opacity-50 blur-3xl" />
        <div className="absolute top-2/3 left-2/3 size-[300px] animate-pulse rounded-full bg-[#ec4899] opacity-40 blur-3xl" />
        <div className="absolute top-1/3 right-1/3 size-[400px] animate-pulse rounded-full bg-[#3b82f6] opacity-30 blur-3xl" />
      </div>
      <div className="night-menu absolute top-4 right-4 z-10">
        <LanguageMenu full />
      </div>
      <main className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-10">{children}</main>
    </div>
  );
}
