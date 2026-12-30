import Image from "next/image";
import icon from "../icon.svg";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto max-w-md px-4 py-10 sm:py-20">
      <p className="mb-8 flex items-center gap-2.5 font-condensed text-2xl font-semibold">
        <Image src={icon} alt="" width={28} height={28} unoptimized />
        IT Quizzes
      </p>
      {children}
    </main>
  );
}
