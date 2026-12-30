import Link from "next/link";
import { signup } from "@/actions/auth";
import { AuthForm } from "@/components/auth-form";
import { GuestPanel } from "@/components/guest-panel";
import { T } from "@/components/i18n";
import { pageTitle } from "@/lib/i18n/server";

export const generateMetadata = pageTitle("auth.signup");

export default function SignupPage() {
  return (
    <GuestPanel title="auth.signup">
      <AuthForm action={signup} fields={["name", "email", "new-password"]} submit="auth.signup.submit" />
      <p className="mt-6">
        <T k="auth.haveAccount" />{" "}
        <Link href="/login" className="link">
          <T k="auth.login" />
        </Link>
      </p>
    </GuestPanel>
  );
}
