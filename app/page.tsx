import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { homeFor } from "@/lib/permissions";

export default async function Home() {
  const profile = await getCurrentProfile();
  redirect(profile ? homeFor(profile.role) : "/no-access");
}