import Link from "next/link";
import { requestPasswordReset } from "@/actions/auth";
import { AuthForm } from "@/components/auth-form";
import { GuestPanel } from "@/components/guest-panel";
import { T } from "@/components/i18n";
import { pageTitle } from "@/lib/i18n/server";

export const generateMetadata = pageTitle("auth.forgot");

export default function ForgotPage() {
  return (
    <GuestPanel title="auth.forgot">
      <p className="mb-6 text-muted">
        <T k="auth.forgot.lead" />
      </p>
      <AuthForm action={requestPasswordReset} fields={["email"]} submit="auth.forgot.submit" />
      <p className="mt-6">
        <Link href="/login" className="link">
          <T k="auth.back" />
        </Link>
      </p>
    </GuestPanel>
  );
}
