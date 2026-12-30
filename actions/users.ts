"use server";

import { refresh } from "next/cache";
import { explain } from "@/lib/errors";
import { createClient } from "@/lib/supabase";
import type { ActionResult, UserRow } from "@/lib/types";

// The database refuses these calls from anyone who is not an admin.

export async function updateUser(
  userId: string,
  name: string,
  role: UserRow["role"],
): Promise<ActionResult> {
  const cleanName = name.trim();
  if (!cleanName || cleanName.length > 55) {
    return { ok: false, error: "The name must have between 1 and 55 characters." };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("update_user", {
    p_user_id: userId,
    p_name: cleanName,
    p_role: role,
  });
  if (error) return { ok: false, error: explain(error) };
  refresh();
  return { ok: true, data: undefined };
}

export async function deleteUser(userId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_user", { p_user_id: userId });
  if (error) return { ok: false, error: explain(error) };
  refresh();
  return { ok: true, data: undefined };
}
