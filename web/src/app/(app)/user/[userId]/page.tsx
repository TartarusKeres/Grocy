// Owner WP: P5-02
// Legacy route (reference/ui-routes.md):
//   GET /user/{userId} -> UsersController::UserEditForm (views/userform.blade.php, public/viewjs/userform.js)
import type { Metadata } from "next";

import { loadUserForm } from "@/features/users/loaders";
import { UserForm } from "@/features/users/user-form";

export async function generateMetadata({ params }: PageProps<"/user/[userId]">): Promise<Metadata> {
  return { title: (await params).userId === "new" ? "Create user" : "Edit user" };
}

export default async function Page({ params, searchParams }: PageProps<"/user/[userId]">) {
  const { userId } = await params;
  const changePassword = (await searchParams).changepw === "true";
  const data = await loadUserForm(userId);
  return data.mode === "create" ? (
    <UserForm />
  ) : (
    <UserForm key={data.user.id} user={data.user} changePassword={changePassword} />
  );
}
