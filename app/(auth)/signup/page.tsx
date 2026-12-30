import type { Metadata } from "next";
import Link from "next/link";
import { signup } from "@/actions/auth";
import { AuthForm } from "@/components/auth-form";
import { GuestPanel } from "@/components/guest-panel";

export const metadata: Metadata = { title: "Create an account" };

export default function SignupPage() {
  return (
    <GuestPanel title="Create an account">
      <AuthForm action={signup} fields={["name", "email", "new-password"]} submit="Create account" />
      <p className="mt-6">
        Already have one?{" "}
        <Link href="/login" className="link">
          Log in
        </Link>
      </p>
    </GuestPanel>
  );
}
