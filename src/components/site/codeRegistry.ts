import type { CodeFile } from "./CodeTabs";

/** CodeTabs register their files here so a separate "Copy all files" button can read them without the page shipping every file twice. */
const registry = new Map<string, { files: CodeFile[]; dir: string }>();

export const registerTabs = (id: string, files: CodeFile[], dir: string) => {
  registry.set(id, { files, dir });
  return () => {
    registry.delete(id);
  };
};

/** Source text of a file: the raw code when shipped (shortened previews), otherwise the text of the highlighted HTML. */
export function fileText(f: CodeFile) {
  if (f.code !== undefined) return f.code;
  if (!f.html) return "";
  const doc = new DOMParser().parseFromString(f.html, "text/html");
  return (doc.querySelector("code") ?? doc.body).textContent ?? "";
}

export function allFilesText(id: string) {
  const entry = registry.get(id);
  if (!entry) return "";
  return entry.files
    .filter((f) => f.name !== "Usage.tsx")
    .map((f) => `// ===== ${entry.dir}/${f.name} =====\n\n${fileText(f)}`)
    .join("\n\n");
}
