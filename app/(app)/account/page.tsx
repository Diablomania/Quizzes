import { changePassword } from "@/actions/auth";
import { AuthForm } from "@/components/auth-form";
import { T } from "@/components/i18n";
import { pageTitle } from "@/lib/i18n/server";

export const generateMetadata = pageTitle("nav.account");

export default function AccountPage() {
  return (
    <div className="max-w-md">
      <h1 className="mb-6 text-4xl">
        <T k="auth.newPassword" />
      </h1>
      <AuthForm action={changePassword} fields={["new-password"]} submit="auth.newPassword.submit" />
    </div>
  );
}
