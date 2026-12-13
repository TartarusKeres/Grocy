// Owner WP: P5-02
// Legacy route (reference/ui-routes.md):
//   GET /user/{userId}/sessions -> UsersController::SessionList (views/managesessions.blade.php, public/viewjs/managesessions.js)
import type { Metadata } from "next";

import { loadUserSessions } from "@/features/users/loaders";
import { SessionsList } from "@/features/users/sessions-list";

export const metadata: Metadata = { title: "Sessions" };

export default async function Page({ params }: PageProps<"/user/[userId]/sessions">) {
  const { userId } = await params;
  const { user, sessions } = await loadUserSessions(userId);
  return <SessionsList userDisplayName={user.display_name} sessions={sessions} />;
}
