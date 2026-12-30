import type { Metadata } from "next";
import { changePassword } from "@/actions/auth";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Your account" };

export default function AccountPage() {
  return (
    <div className="max-w-md">
      <h1 className="mb-6 text-4xl">Set a new password</h1>
      <AuthForm action={changePassword} fields={["new-password"]} submit="Change password" />
    </div>
  );
}
