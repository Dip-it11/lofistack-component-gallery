import type { Metadata } from "next";
import { ComponentPage } from "@/components/site/ComponentPage";
import { loadComponentFiles } from "@/lib/loadComponentFiles";
import { getComponent } from "@/lib/registry";
import { componentMetadata } from "@/lib/site";
import { Preview } from "./Preview";
import { PROMPT } from "./prompt";
import { PROPS } from "./props";

const entry = getComponent("file-uploader")!;
const IMPORT_DIR = "src/components/file-uploader";

export const metadata: Metadata = componentMetadata(entry);

const USAGE = `"use client";
import { useState } from "react";
import { FileUploader, createXhrUploader } from "@/components/file-uploader";

// POST multipart/form-data to your own endpoint; it should reply with JSON { url }.
const upload = createXhrUploader({ url: "/api/upload", fields: { folder: "quotes" } });

export function QuoteAttachments() {
  const [urls, setUrls] = useState<string[]>([]);
  return (
    <>
      <FileUploader
        title="Photos & documents"
        upload={upload}
        accept={["image/*", "application/pdf"]}
        maxSize={10 * 1024 * 1024}
        maxFiles={6}
        resizeImages={{ maxDimension: 2000, quality: 0.8 }}
        capture="environment"
        onComplete={(items) => setUrls(items.map((i) => i.url!).filter(Boolean))}
      />
      {/* send urls with the rest of your form */}
      <input type="hidden" name="attachments" value={urls.join(",")} />
    </>
  );
}

// Signed URL storage (S3, R2, Supabase…): upload the raw file with PUT instead.
// const upload: UploadFn = async (file, opts) => {
//   const { putUrl, publicUrl } = await fetch("/api/sign?name=" + encodeURIComponent(file.name)).then((r) => r.json());
//   await createXhrUploader({ url: putUrl, method: "PUT", headers: { "Content-Type": file.type } })(file, opts);
//   return { url: publicUrl };
// };
`;

const FEATURES = [
  "Drag files anywhere over the page, browse, paste a screenshot, or open the phone camera directly.",
  "Clear rejections grouped by reason — wrong type, too large, already added or over the file limit.",
  "Big phone photos are shrunk in the browser before upload (7 MB → under 1 MB in the demo), keeping the original when it's already small.",
  "Per-file progress with speed and time left, parallel uploads, cancel, retry, Retry all and Clear finished.",
  "createXhrUploader works with your own endpoint (multipart POST) or signed storage URLs (PUT), with real upload progress and abort.",
  "Accessible buttons and progress bars, live announcements, image thumbnails with cleanup, and reduced motion support.",
];

export default async function FileUploaderPage() {
  const files = await loadComponentFiles(IMPORT_DIR, [{ name: "FileUploader.tsx" }, { name: "index.ts" }], USAGE);
  return (
    <ComponentPage
      entry={entry}
      files={files}
      importDir={IMPORT_DIR}
      preview={<Preview />}
      previewDescription="Drop files, browse, paste a screenshot — or press “Add sample files” (three phone photos, a PDF, a file that's too big and an .exe). Add them twice to see duplicates caught, cancel and retry a file, and turn on Flaky network to see failures."
      codeDescription="Copy the two files into src/components/file-uploader — no extra packages needed beyond React and Tailwind CSS."
      setup={[
        ["Copy the files", "Create src/components/file-uploader and paste each file from the tabs below."],
        ["Connect your server", "Use createXhrUploader({ url }) for an endpoint that returns { url }, or method PUT for signed storage URLs."],
        ["Save the result", "Use onComplete to collect the uploaded urls and send them with the rest of your form."],
      ]}
      prompt={PROMPT}
      props={PROPS}
      propsDescription="Only upload is required — everything else is optional and typed."
      features={FEATURES}
    />
  );
}
