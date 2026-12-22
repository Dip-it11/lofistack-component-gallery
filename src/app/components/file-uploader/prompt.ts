/** The prompt that rebuilds this component — shown (and copyable) on the component page. */
export const PROMPT = `Build a reusable React file uploader called <FileUploader upload={…} /> for real forms (quote requests, job applications, support tickets): drag & drop, browse or paste, validation, in-browser photo shrinking, per-file progress, cancel and retry.

## Stack
- Next.js (App Router) + React + TypeScript, styled with Tailwind CSS v4 (container queries).
- Client component ("use client"). No upload or image libraries.
- Files: FileUploader.tsx and index.ts. Export FileUploader, createXhrUploader, formatBytes and matchesAccept.

## Look (editorial, not cartoonish)
- White rounded card; a dashed drop zone on warm paper (#fbf8f1) with a round upload icon, "Drag files here or browse" and a line of limits ("Images, PDF, HEIC · up to 10 MB · max 6 files").
- While files are dragged anywhere over the window, the zone turns Lofistack purple (#351367) with a soft ring and "Drop to add".
- File rows: a 44px thumbnail for images (object URL) or a paper "file" tile with a coloured extension label (PDF, DOC, XLS…), the name truncated in the middle so the extension stays visible, a status line and a thin progress bar.

## Props
upload(file, { onProgress(loaded, total), signal }) => Promise<{ url? } | void> (required), accept (MIME, wildcard or extension), maxSize, maxFiles, autoUpload=true, concurrency=3, resizeImages { maxDimension, quality, type }, capture, title, onChange(items), onComplete(items), disabled, className.

## Behaviour
1. Add files by drop, the browse button (hidden <input type="file"> with accept/multiple/capture, reset after each pick so the same file can be chosen again) or paste (ignore pastes into text fields).
2. Validate each file and group rejections by reason in one dismissible alert: "File type not allowed", "Larger than 10 MB", "Already added" (same size + name or lastModified), "Only 6 files allowed", "The file is empty".
3. A queue runs up to concurrency uploads at once. Keep the list in state and mirror it in a ref so async code always sees the latest items.
4. resizeImages: createImageBitmap → canvas → toBlob (JPEG gets a white background, PNG → WebP), only when the photo is larger than maxDimension or 1.5 MB, and keep the original if the result isn't smaller. Show "Optimising image…" then "777 KB −89%".
5. Progress line: "45% · 2.1 MB of 4.6 MB · 1.2 MB/s · 3s left" using a smoothed speed (EMA of byte deltas, performance.now in a module helper).
6. Cancel aborts with an AbortController (status "Canceled"); errors show the thrown message in red. Retry per file or "Retry N", plus "Cancel all" and "Clear finished". Remove revokes object URLs; unmount aborts everything.
7. Summary: "3 of 5 uploaded · 2.6 MB / 3.0 MB", an overall progress bar and a "−12.5 MB optimised" badge. onComplete fires once every file has uploaded.
8. createXhrUploader({ url, method POST|PUT, fieldName, fields, headers, withCredentials, parse }) uses XMLHttpRequest (fetch can't report upload progress): multipart FormData for POST, the raw file for PUT (signed URLs), upload.onprogress, abort via the signal, and "Upload failed (500)" on bad statuses.

## Accessibility
Real buttons for browse, cancel, retry and remove with file-specific labels; role="progressbar" with aria-valuenow; an aria-live region ("3 files added, 2 rejected", "photo.jpg uploaded"); role="alert" for rejections; reduced motion.

## Demo
"Photos & documents for your quote": images, PDF and HEIC up to 10 MB, max 6 files, photos shrunk to 2000px. A fake server (~1.5 MB/s) with a "Flaky network" toggle that drops some uploads part-way, and an "Add sample files" button that creates 3 phone photos, a PDF, a 14 MB PDF and an .exe.`;
