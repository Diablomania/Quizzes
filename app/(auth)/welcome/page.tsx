import Link from "next/link";
import { T } from "@/components/i18n";

export default function WelcomePage() {
  return (
    <>
      <h1 className="text-center text-6xl">Quizzes</h1>
      <div className="mt-6 flex flex-wrap justify-center gap-4">
        <Link href="/login" className="btn btn-primary">
          <T k="auth.login" />
        </Link>
        <Link href="/signup" className="btn btn-primary">
          <T k="auth.signup" />
        </Link>
      </div>
    </>
  );
}
