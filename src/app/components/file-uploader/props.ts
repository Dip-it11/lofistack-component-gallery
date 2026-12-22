import type { PropDoc } from "@/components/site/ComponentPage";

export const PROPS: PropDoc[] = [
  { name: "upload", type: "(file, { onProgress, signal }) => Promise<{ url? } | void>", description: "Required. Uploads one file. Call onProgress(loaded, total), honour signal for Cancel, throw an Error to show it. Use createXhrUploader({ url }) for a normal server, or your storage provider's signed URL with method PUT." },
  { name: "accept", type: "string[]", description: 'MIME types, wildcards or extensions, e.g. ["image/*", "application/pdf", ".heic"].' },
  { name: "maxSize", type: "number", description: "Largest file in bytes, e.g. 10 * 1024 * 1024." },
  { name: "maxFiles", type: "number", description: "How many files can be in the list." },
  { name: "resizeImages", type: "{ maxDimension, quality?, type? }", description: "Shrink JPEG/PNG/WebP photos in the browser before upload. Keeps the original if it's already smaller." },
  { name: "concurrency", type: "number", default: "3", description: "Uploads that run at the same time." },
  { name: "autoUpload", type: "boolean", default: "true", description: "Start straight away, or show an “Upload N” button." },
  { name: "capture", type: '"environment" | "user"', description: "Let phones open the back or front camera directly." },
  { name: "title", type: "string", default: '"Attach files"', description: "Heading above the drop zone." },
  { name: "onChange", type: "(items: UploadItem[]) => void", description: "Every change to the list (status, progress, url)." },
  { name: "onComplete", type: "(items: UploadItem[]) => void", description: "Fires when every file in the list has uploaded — save the urls with your form." },
  { name: "disabled / className", type: "boolean / string", description: "Turn the uploader off; extra classes." },
];
