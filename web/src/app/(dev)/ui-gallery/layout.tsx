// Owner WP: P4-11
import { loadShellData } from "@/components/layout/shell-data";
import { AppProviders } from "@/components/providers/app-providers";

/** The gallery gets the global client providers but no app shell: it is a developer tool. */
export default async function UiGalleryLayout({ children }: LayoutProps<"/ui-gallery">) {
  const { userSettings, ...clientShell } = await loadShellData();
  return (
    <AppProviders shell={clientShell} userSettings={userSettings}>
      {children}
    </AppProviders>
  );
}
