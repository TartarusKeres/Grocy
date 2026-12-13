"use client";
// Owner WP: P4-11
/**
 * The UI gallery: every page template with sample data, then every shared component. User-setting
 * writes (table layouts, the SettingsPage demo) stay in memory here: the gallery never changes the
 * signed-in user's settings.
 */
import { useState, type ReactNode } from "react";

import {
  UserSettingsProvider,
  useUserSettings,
  type UserSettingsTransport,
} from "@/components/providers/user-settings";

import { ComponentExamples } from "./component-examples";
import { TemplateExamples, TEMPLATE_SECTIONS } from "./template-examples";

/** Saves nowhere, after a short delay so the "Saving…/Saved" indicator is visible. */
const memoryTransport: UserSettingsTransport = {
  save: () => new Promise((resolve) => setTimeout(resolve, 300)),
  remove: () => Promise.resolve(),
};

function MemorySettings({ children }: { children: ReactNode }) {
  const { settings } = useUserSettings();
  const [initial] = useState(settings);
  return (
    <UserSettingsProvider initial={initial} transport={memoryTransport}>
      {children}
    </UserSettingsProvider>
  );
}

export const COMPONENT_SECTIONS = [
  ["data-table", "DataTable"],
  ["form-kit", "Form kit"],
  ["date-picker", "Date picker"],
  ["rich-text", "Rich text"],
  ["charts", "Charts"],
  ["feedback", "Buttons, status and feedback"],
] as const;

export function UiGallery() {
  return (
    <MemorySettings>
      <div className="mx-auto grid max-w-7xl gap-8 p-4 lg:p-6">
        <header className="grid gap-2">
          <p className="text-2xl font-medium">UI gallery</p>
          <p className="text-sm text-muted-foreground">
            Development only. Every page template (P4-11) and shared component with sample data.
            Settings changed here are kept in memory.
          </p>
          <nav aria-label="Gallery sections" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {[...TEMPLATE_SECTIONS, ...COMPONENT_SECTIONS].map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className="text-primary underline-offset-4 hover:underline"
              >
                {label}
              </a>
            ))}
          </nav>
        </header>
        <TemplateExamples />
        <ComponentExamples />
      </div>
    </MemorySettings>
  );
}
