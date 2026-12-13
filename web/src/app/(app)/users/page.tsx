// Owner WP: P5-02
// Legacy route (reference/ui-routes.md):
//   GET /users -> UsersController::UsersList (views/users.blade.php, public/viewjs/users.js)
import type { Metadata } from "next";

import { loadUsersList } from "@/features/users/loaders";
import { UsersList } from "@/features/users/users-list";

export const metadata: Metadata = { title: "Users" };

export default async function Page() {
  const { users, currentUserId } = await loadUsersList();
  return <UsersList users={users} currentUserId={currentUserId} />;
}
