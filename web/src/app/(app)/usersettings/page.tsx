// Owner WP: P5-02
// Legacy route (reference/ui-routes.md):
//   GET /usersettings -> UsersController::UserSettings (views/usersettings.blade.php, public/viewjs/usersettings.js)
import type { Metadata } from "next";

import { UserSettingsForm } from "@/features/users/user-settings-form";

export const metadata: Metadata = { title: "User settings" };

export default function Page() {
  return <UserSettingsForm />;
}
