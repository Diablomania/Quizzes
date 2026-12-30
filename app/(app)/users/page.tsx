import type { Metadata } from "next";
import { Suspense } from "react";
import { RowsSkeleton } from "@/components/skeleton";
import { UserRowForm } from "@/components/user-row";
import { requireAdmin } from "@/lib/auth";
import { getUsers } from "@/lib/data";

export const metadata: Metadata = { title: "Users" };

export default function UsersPage() {
  return (
    <>
      <h1 className="mb-6 text-4xl">Users</h1>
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
