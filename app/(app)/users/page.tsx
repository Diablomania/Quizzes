import { Suspense } from "react";
import { T } from "@/components/i18n";
import { RowsSkeleton } from "@/components/skeleton";
import { UserRowForm } from "@/components/user-row";
import { requireAdmin } from "@/lib/auth";
import { getUsers } from "@/lib/data";
import { pageTitle } from "@/lib/i18n/server";

export const generateMetadata = pageTitle("nav.users");

export default function UsersPage() {
  return (
    <>
      <h1 className="mb-6 text-4xl">
        <T k="nav.users" />
      </h1>
      <Suspense fallback={<RowsSkeleton />}>
        <UserList />
      </Suspense>
    </>
  );
}

async function UserList() {
  const [me, users] = await Promise.all([requireAdmin(), getUsers()]);
  return (
    <ul className="sheet divide-y divide-line">
      {users.map((user) => (
        <UserRowForm key={`${user.id} ${user.name} ${user.role}`} user={user} isMe={user.id === me.id} />
      ))}
    </ul>
  );
}
