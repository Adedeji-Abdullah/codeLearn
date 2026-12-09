import type { Metadata } from "next";
import LearnWorkspace from "./learn-workspace";

export const metadata: Metadata = {
  title: "Code Studio | Codewise",
  description: "Practice code and find video lessons for your chosen language.",
};

export default function LearnPage() {
  return <LearnWorkspace initialLanguage="html" />;
}
