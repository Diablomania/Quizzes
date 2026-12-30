import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "./supabase";
import type { Profile } from "./types";

/** The signed-in user. Runs once per request, however many components ask. */
export const getProfile = cache(async (): Promise<Profile> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  // The database returns only the caller's own profile.
  const { data, error } = await supabase
    .from("profiles")
    .select("id, name, role")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) redirect("/login?gone=1");

  return { id: data.id, name: data.name, isAdmin: data.role === "admin" };
});

export async function requireAdmin() {
  const profile = await getProfile();
  if (!profile.isAdmin) notFound();
  return profile;
}
