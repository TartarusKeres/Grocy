// Owner WP: P5-02
// Legacy route (reference/ui-routes.md):
//   GET /user/{userId}/permissions -> UsersController::PermissionList (views/userpermissions.blade.php, public/viewjs/userpermissions.js)
import type { Metadata } from "next";

import { loadUserPermissions } from "@/features/users/loaders";
import { PermissionsEditor } from "@/features/users/permissions-editor";

export const metadata: Metadata = { title: "Permissions" };

export default async function Page({ params }: PageProps<"/user/[userId]/permissions">) {
  const { userId } = await params;
  const { user, rows, isSelf } = await loadUserPermissions(userId);
  return (
    <PermissionsEditor
      userId={user.id}
      userDisplayName={user.display_name}
      rows={rows}
      isSelf={isSelf}
    />
  );
}
