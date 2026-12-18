// Blog "new" entry — reuses the [id] editor with a fresh draft.

import type { Metadata } from "next";
import BlogEditorPage from "../[id]/page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Write a Post" };

export default function NewBlogPostPage() {
  return BlogEditorPage({ params: Promise.resolve({ id: "new" }) });
}