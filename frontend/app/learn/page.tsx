import type { Metadata } from "next";
import LearnWorkspace from "./learn-workspace";

export const metadata: Metadata = {
  title: "Code Studio | AL codelearn",
  description: "Practice code and find courses for your chosen language.",
};

export default function LearnPage() {
  return <LearnWorkspace initialLanguage="html" />;
}
