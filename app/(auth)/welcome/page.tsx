import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: { absolute: "IT Quizzes" } };

export default function WelcomePage() {
  return (
    <>
      <h1 className="text-center text-6xl">Quizzes</h1>
      <div className="mt-6 flex flex-wrap justify-center gap-4">
        <Link href="/login" className="btn btn-primary">
          Log in
        </Link>
        <Link href="/signup" className="btn btn-primary">
          Create an account
        </Link>
      </div>
    </>
  );
}
