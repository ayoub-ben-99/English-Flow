import { Github } from "lucide-react";

export const PROJECT_REPO_URL = "https://github.com/ayoub-ben-99/English-Flow";

/** Icon link to the project's GitHub repository (matches ThemeToggle styling). */
export function GithubLink() {
  return (
    <a
      href={PROJECT_REPO_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="مستودع المشروع على GitHub"
      title="GitHub"
      className="inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors"
      style={{
        border: "1px solid var(--md-sys-color-outline-variant)",
        color: "var(--muted)",
      }}
    >
      <Github className="h-5 w-5" aria-hidden="true" />
    </a>
  );
}
