import type { Metadata } from "next";
import Link from "next/link";
import { requestPasswordReset } from "@/actions/auth";
import { AuthForm } from "@/components/auth-form";
import { GuestPanel } from "@/components/guest-panel";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPage() {
  return (
    <GuestPanel title="Forgot your password?">
      <p className="mb-6 text-muted">
        Enter the email you signed up with. We will send you a link to set a new password.
      </p>
      <AuthForm action={requestPasswordReset} fields={["email"]} submit="Send the link" />
      <p className="mt-6">
        <Link href="/login" className="link">
          Back to log in
        </Link>
      </p>
    </GuestPanel>
  );
}
