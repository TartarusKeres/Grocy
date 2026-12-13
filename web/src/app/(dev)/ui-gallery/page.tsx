// Owner WP: P4-11
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { uiGalleryEnabled } from "./enabled";
import { UiGallery } from "./gallery";

export const metadata: Metadata = { title: "UI gallery", robots: { index: false } };

/** Dev-only gallery of every page template and shared component, with sample data. */
export default async function Page() {
  await connection(); // read the environment per request, not at build time
  if (!uiGalleryEnabled(process.env)) notFound();
  return <UiGallery />;
}
