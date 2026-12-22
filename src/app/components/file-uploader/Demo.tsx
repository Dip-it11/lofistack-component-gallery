"use client";

import { useEffect, useRef, useState } from "react";
import { FileUploader, type UploadFn } from "@/components/file-uploader";

/** Fake server: ~1.5 MB/s with jitter. "Flaky network" fails some uploads part-way. */
const makeFakeUpload =
  (flaky: () => boolean): UploadFn =>
  (file, { onProgress, signal }) =>
    new Promise((resolve, reject) => {
      const rate = 900_000 + Math.random() * 1_400_000; // bytes per second
      const failAt = flaky() && Math.random() < 0.45 ? 0.25 + Math.random() * 0.5 : 2;
      let loaded = 0;
      const tick = setInterval(() => {
        loaded = Math.min(file.size, loaded + rate * 0.12 * (0.6 + Math.random() * 0.8));
        onProgress(loaded, file.size);
        if (loaded / file.size >= failAt) {
          clearInterval(tick);
          reject(new Error("Network error — the connection was reset"));
        } else if (loaded >= file.size) {
          clearInterval(tick);
          setTimeout(() => resolve({ url: "#uploaded-" + encodeURIComponent(file.name) }), 250);
        }
      }, 120);
      signal.addEventListener("abort", () => {
        clearInterval(tick);
        reject(new DOMException("Canceled", "AbortError"));
      });
    });

let FLAKY = false;
const fakeUpload = makeFakeUpload(() => FLAKY);

/** Sample files so the demo works without anything on your computer. */
async function sampleFiles(): Promise<File[]> {
  const photo = (w: number, h: number, hue: number, name: string) =>
    new Promise<File>((res) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const g = c.getContext("2d")!;
      const grad = g.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, `hsl(${hue} 55% 62%)`);
      grad.addColorStop(1, `hsl(${hue + 40} 45% 28%)`);
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      // seeded noise so the JPEG is photo-sized (and identical each time, so duplicates are caught)
      const img = g.getImageData(0, 0, w, h);
      let s = hue + 1;
      for (let i = 0; i < img.data.length; i += 4) {
        s = (s * 1103515245 + 12345) % 2147483648;
        const n = (s / 2147483648 - 0.5) * 70;
        img.data[i] += n;
        img.data[i + 1] += n;
        img.data[i + 2] += n;
      }
      g.putImageData(img, 0, 0);
      g.fillStyle = "rgba(255,255,255,.85)";
      g.font = `bold ${Math.round(h / 9)}px sans-serif`;
      g.fillText(name.replace(/\..+$/, ""), w * 0.06, h * 0.9);
      c.toBlob((b) => res(new File([b!], name, { type: "image/jpeg", lastModified: 1766400000000 + hue })), "image/jpeg", 0.95);
    });
  const pdf = new File([`%PDF-1.4\n% Lofistack demo quote\n${"0".repeat(380_000)}`], "Insurance-claim-form-2026.pdf", { type: "application/pdf", lastModified: 1766400000001 });
  const big = new File([new Uint8Array(14 * 1024 * 1024)], "Roof-survey-scans-full.pdf", { type: "application/pdf", lastModified: 1766400000002 });
  const exe = new File(["MZ"], "invoice-viewer.exe", { type: "application/x-msdownload", lastModified: 1766400000003 });
  const photos = await Promise.all([photo(3024, 4032, 18, "Roof-leak-attic.jpg"), photo(4032, 3024, 205, "Ceiling-stain-kitchen.jpg"), photo(1600, 1200, 140, "Gutter-damage.jpg")]);
  return [...photos, pdf, big, exe];
}

export function FileUploaderDemo({ flaky = false }: { flaky?: boolean }) {
  useEffect(() => {
    FLAKY = flaky;
  }, [flaky]);
  const [adding, setAdding] = useState(false);
  const [doneCount, setDoneCount] = useState<number | null>(null);
  const zone = useRef<HTMLDivElement>(null);

  return (
    <div ref={zone} className="mx-auto max-w-2xl">
      <FileUploader
        title="Photos & documents for your quote"
        upload={fakeUpload}
        accept={["image/*", "application/pdf", ".heic"]}
        maxSize={10 * 1024 * 1024}
        maxFiles={6}
        concurrency={2}
        resizeImages={{ maxDimension: 2000, quality: 0.8 }}
        capture="environment"
        onComplete={(items) => setDoneCount(items.length)}
        onChange={() => setDoneCount(null)}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          disabled={adding}
          onClick={async () => {
            setAdding(true);
            const files = await sampleFiles();
            const dt = new DataTransfer();
            files.forEach((f) => dt.items.add(f));
            zone.current?.querySelector("[data-fu-dropzone]")?.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: dt }));
            setAdding(false);
          }}
          className="h-8 rounded-lg border border-black/10 bg-white px-3 font-medium hover:bg-black/[.03] disabled:opacity-50"
        >
          {adding ? "Making sample files…" : "Add sample files"}
        </button>
        <span className="opacity-70">3 phone photos, a PDF, a 14 MB PDF (too big) and an .exe (blocked) — add them twice to see duplicates caught</span>
        {doneCount !== null && <span className="ml-auto font-medium text-emerald-700">✓ onComplete fired with {doneCount} files</span>}
      </div>
    </div>
  );
}
