"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type DragEvent as ReactDragEvent } from "react";

/* ================================================================== */
/* Types                                                              */
/* ================================================================== */

export type UploadStatus = "queued" | "processing" | "uploading" | "done" | "error" | "canceled";

export type UploadItem = {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  status: UploadStatus;
  /** 0–1 */
  progress: number;
  /** Bytes per second while uploading. */
  speed?: number;
  error?: string;
  /** Returned by your upload function. */
  url?: string;
  /** Size before client-side image optimisation. */
  originalSize?: number;
  /** Object URL for image thumbnails (revoked automatically). */
  preview?: string;
};

export type UploadFn = (file: File, opts: { onProgress: (loaded: number, total: number) => void; signal: AbortSignal }) => Promise<{ url?: string } | void>;

export type FileUploaderProps = {
  /** Uploads one file. Report progress and honour the abort signal. See createXhrUploader. */
  upload: UploadFn;
  /** MIME types, wildcards or extensions: ["image/*", "application/pdf", ".dwg"]. */
  accept?: string[];
  /** Bytes. */
  maxSize?: number;
  maxFiles?: number;
  /** Start uploading as soon as files are added (default true). */
  autoUpload?: boolean;
  /** Parallel uploads (default 3). */
  concurrency?: number;
  /** Shrink big photos in the browser before uploading. */
  resizeImages?: { maxDimension: number; quality?: number; type?: "image/jpeg" | "image/webp" };
  /** Let phones open the camera directly. */
  capture?: "user" | "environment";
  title?: string;
  /** Called whenever the list changes. */
  onChange?: (items: UploadItem[]) => void;
  /** Called when every file in the list has finished (successfully). */
  onComplete?: (items: UploadItem[]) => void;
  disabled?: boolean;
  className?: string;
};

/* ================================================================== */
/* Helpers                                                            */
/* ================================================================== */

const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';

export const formatBytes = (n: number) => {
  if (n < 1024) return `${n} B`;
  const u = ["KB", "MB", "GB"];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < u.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v >= 100 ? Math.round(v) : v.toFixed(1)} ${u[i]}`;
};

const ext = (name: string) => (name.includes(".") ? name.split(".").pop()!.toLowerCase() : "");

export const matchesAccept = (file: File, accept?: string[]) => {
  if (!accept?.length) return true;
  const type = file.type.toLowerCase();
  const e = "." + ext(file.name);
  return accept.some((a) => {
    const x = a.trim().toLowerCase();
    if (x.startsWith(".")) return e === x;
    if (x.endsWith("/*")) return type.startsWith(x.slice(0, -1));
    return type === x;
  });
};

const describeAccept = (accept?: string[]) =>
  accept?.length
    ? accept
        .map((a) => (a === "image/*" ? "Images" : a === "application/pdf" ? "PDF" : a.startsWith(".") ? a.slice(1).toUpperCase() : a.endsWith("/*") ? a.slice(0, -2) : (a.split("/")[1] ?? a).toUpperCase()))
        .join(", ")
    : "Any file";

const clock = (): number => performance.now();
let seq = 0;
const nextId = () => `f${Date.now().toString(36)}${(seq++).toString(36)}`;

/** Re-encode large photos in the browser. Returns the original file when that is smaller. */
async function shrinkImage(file: File, opts: NonNullable<FileUploaderProps["resizeImages"]>): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || typeof createImageBitmap === "undefined") return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, opts.maxDimension / Math.max(bmp.width, bmp.height));
  if (scale === 1 && file.size < 1.5 * 1024 * 1024) {
    bmp.close();
    return file;
  }
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  const type = opts.type ?? (file.type === "image/png" ? "image/webp" : "image/jpeg");
  if (type === "image/jpeg") {
    ctx.fillStyle = "#fff"; // JPEG has no transparency
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, type, opts.quality ?? 0.82));
  if (!blob || blob.size >= file.size) return file;
  const name = file.name.replace(/\.[^.]+$/, "") + (type === "image/webp" ? ".webp" : ".jpg");
  return new File([blob], name, { type, lastModified: file.lastModified });
}

/** A ready-made upload function using XMLHttpRequest (fetch can't report upload progress). */
export function createXhrUploader({
  url,
  method = "POST",
  fieldName = "file",
  headers = {},
  fields = {},
  withCredentials = false,
  parse = (xhr: XMLHttpRequest) => {
    try {
      const j = JSON.parse(xhr.responseText) as { url?: string };
      return { url: j.url };
    } catch {
      return {};
    }
  },
}: {
  url: string;
  method?: "POST" | "PUT";
  fieldName?: string;
  headers?: Record<string, string>;
  /** Extra form fields sent with every file. */
  fields?: Record<string, string>;
  withCredentials?: boolean;
  parse?: (xhr: XMLHttpRequest) => { url?: string };
}): UploadFn {
  return (file, { onProgress, signal }) =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open(method, url);
      xhr.withCredentials = withCredentials;
      Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded, e.total);
      xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve(parse(xhr)) : reject(new Error(`Upload failed (${xhr.status})`)));
      xhr.onerror = () => reject(new Error("Network error — check your connection"));
      xhr.onabort = () => reject(new DOMException("Canceled", "AbortError"));
      signal.addEventListener("abort", () => xhr.abort(), { once: true });
      if (method === "PUT") xhr.send(file);
      else {
        const body = new FormData();
        Object.entries(fields).forEach(([k, v]) => body.append(k, v));
        body.append(fieldName, file, file.name);
        xhr.send(body);
      }
    });
}

/* ---------- icons ---------- */
const Svg = ({ d, className = "size-4" }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const P = {
  up: "M12 16V4M6 10l6-6 6 6M4 20h16",
  x: "M18 6 6 18M6 6l12 12",
  retry: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  check: "M5 12l5 5L20 7",
  link: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  alert: "M12 8v5M12 16.5h.01M12 3l9.5 17h-19z",
};
const KIND: Record<string, [string, string]> = {
  pdf: ["PDF", "#c2410c"],
  doc: ["DOC", "#1d4ed8"],
  docx: ["DOC", "#1d4ed8"],
  xls: ["XLS", "#15803d"],
  xlsx: ["XLS", "#15803d"],
  csv: ["CSV", "#15803d"],
  zip: ["ZIP", "#6b21a8"],
  mp4: ["MP4", "#be123c"],
  mov: ["MOV", "#be123c"],
  heic: ["HEIC", "#0f766e"],
};

/** Group rejected files by reason: "Already added: a.jpg, b.pdf". */
function groupRejections(list: { name: string; reason: string }[]) {
  const groups = new Map<string, { name: string; reason: string }[]>();
  for (const r of list) {
    groups.set(r.reason, [...(groups.get(r.reason) ?? []), r]);
  }
  return [...groups];
}

/** Name that truncates in the middle with CSS, so the extension always stays visible. */
function FileName({ name, className = "" }: { name: string; className?: string }) {
  const e = ext(name);
  const base = e ? name.slice(0, -(e.length + 1)) : name;
  const tail = base.length > 8 ? base.slice(-5) : "";
  return (
    <span className={`flex min-w-0 ${className}`} title={name}>
      <span className="truncate">{tail ? base.slice(0, -5) : base}</span>
      <span className="shrink-0">
        {tail}
        {e && `.${e}`}
      </span>
    </span>
  );
}

function middleTruncate(name: string, max = 34) {
  if (name.length <= max) return name;
  const e = ext(name);
  const keep = max - e.length - 2;
  return `${name.slice(0, Math.ceil(keep * 0.7))}…${name.slice(-(Math.floor(keep * 0.3) + e.length + 1))}`;
}

/* ================================================================== */
/* Component                                                          */
/* ================================================================== */

export function FileUploader({
  upload,
  accept,
  maxSize,
  maxFiles,
  autoUpload = true,
  concurrency = 3,
  resizeImages,
  capture,
  title = "Attach files",
  onChange,
  onComplete,
  disabled = false,
  className = "",
}: FileUploaderProps) {
  const uid = useId();
  const [items, setItems] = useState<UploadItem[]>([]);
  const [rejected, setRejected] = useState<{ name: string; reason: string }[]>([]);
  const [dragging, setDragging] = useState(false);
  const [announce, setAnnounce] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef<UploadItem[]>([]);
  const controllers = useRef(new Map<string, AbortController>());
  const meter = useRef(new Map<string, { t: number; loaded: number; speed: number }>());
  const dragDepth = useRef(0);
  const cbs = useRef({ upload, onChange, onComplete, resizeImages, concurrency, autoUpload });
  useEffect(() => {
    cbs.current = { upload, onChange, onComplete, resizeImages, concurrency, autoUpload };
  });

  /* ---------- state helpers (ref mirrors state so async code sees the latest list) ---------- */
  const commit = (next: UploadItem[]) => {
    itemsRef.current = next;
    setItems(next);
    cbs.current.onChange?.(next);
  };
  const patch = (id: string, p: Partial<UploadItem>) => commit(itemsRef.current.map((it) => (it.id === id ? { ...it, ...p } : it)));

  /* ---------- queue ---------- */
  const pump = () => {
    const active = itemsRef.current.filter((i) => i.status === "uploading" || i.status === "processing").length;
    const free = cbs.current.concurrency - active;
    if (free <= 0) return;
    itemsRef.current
      .filter((i) => i.status === "queued")
      .slice(0, free)
      .forEach((it) => void start(it.id));
  };

  const start = async (id: string) => {
    const it = itemsRef.current.find((i) => i.id === id);
    if (!it) return;
    const ctrl = new AbortController();
    controllers.current.set(id, ctrl);
    let file = it.file;
    try {
      if (cbs.current.resizeImages && /^image\/(jpeg|png|webp)$/.test(file.type)) {
        patch(id, { status: "processing", progress: 0, error: undefined });
        const small = await shrinkImage(file, cbs.current.resizeImages);
        if (ctrl.signal.aborted) throw new DOMException("Canceled", "AbortError");
        if (small !== file) {
          patch(id, { file: small, name: small.name, size: small.size, type: small.type, originalSize: it.originalSize ?? file.size });
          file = small;
        }
      }
      patch(id, { status: "uploading", progress: 0, speed: undefined, error: undefined });
      meter.current.set(id, { t: clock(), loaded: 0, speed: 0 });
      const res = await cbs.current.upload(file, {
        signal: ctrl.signal,
        onProgress: (loaded, total) => {
          const m = meter.current.get(id);
          const now = clock();
          let speed = m?.speed ?? 0;
          if (m && now - m.t > 120) {
            const inst = ((loaded - m.loaded) / (now - m.t)) * 1000;
            speed = m.speed ? m.speed * 0.7 + inst * 0.3 : inst;
            meter.current.set(id, { t: now, loaded, speed });
          }
          patch(id, { progress: total ? Math.min(1, loaded / total) : 0, speed });
        },
      });
      patch(id, { status: "done", progress: 1, url: res && "url" in res ? res.url : undefined, speed: undefined });
      setAnnounce(`${file.name} uploaded`);
    } catch (e) {
      const canceled = ctrl.signal.aborted || (e instanceof DOMException && e.name === "AbortError");
      if (itemsRef.current.some((i) => i.id === id)) patch(id, canceled ? { status: "canceled", speed: undefined } : { status: "error", error: e instanceof Error ? e.message : "Upload failed", speed: undefined });
      if (!canceled) setAnnounce(`${file.name} failed`);
    } finally {
      controllers.current.delete(id);
      meter.current.delete(id);
      pump();
      const list = itemsRef.current;
      if (list.length && list.every((i) => i.status === "done")) cbs.current.onComplete?.(list);
    }
  };

  /* ---------- adding files ---------- */
  const addFiles = (list: FileList | File[]) => {
    if (disabled) return;
    const incoming = [...list];
    const current = itemsRef.current;
    const out: UploadItem[] = [];
    const bad: { name: string; reason: string }[] = [];
    for (const f of incoming) {
      if (!matchesAccept(f, accept)) bad.push({ name: f.name, reason: "File type not allowed" });
      else if (maxSize && f.size > maxSize) bad.push({ name: f.name, reason: `Larger than ${formatBytes(maxSize)}` });
      else if (f.size === 0) bad.push({ name: f.name, reason: "The file is empty" });
      else if ([...current, ...out].some((i) => (i.originalSize ?? i.size) === f.size && (i.file.lastModified === f.lastModified || i.name === f.name) && i.status !== "canceled")) bad.push({ name: f.name, reason: "Already added" });
      else if (maxFiles && current.length + out.length >= maxFiles) bad.push({ name: f.name, reason: `Only ${maxFiles} files allowed` });
      else
        out.push({
          id: nextId(),
          file: f,
          name: f.name,
          size: f.size,
          type: f.type,
          status: "queued",
          progress: 0,
          preview: f.type.startsWith("image/") && !/heic|tiff/.test(f.type) ? URL.createObjectURL(f) : undefined,
        });
    }
    setRejected(bad);
    if (out.length) {
      commit([...current, ...out]);
      setAnnounce(`${out.length} file${out.length === 1 ? "" : "s"} added${bad.length ? `, ${bad.length} rejected` : ""}`);
      if (cbs.current.autoUpload) pump();
    } else if (bad.length) setAnnounce(`${bad.length} file${bad.length === 1 ? "" : "s"} rejected`);
  };

  const cancel = (id: string) => {
    const c = controllers.current.get(id);
    if (c) c.abort();
    else patch(id, { status: "canceled" });
  };
  const retry = (ids: string[]) => {
    commit(itemsRef.current.map((i) => (ids.includes(i.id) ? { ...i, status: "queued" as const, progress: 0, error: undefined } : i)));
    pump();
  };
  const remove = (ids: string[]) => {
    ids.forEach((id) => controllers.current.get(id)?.abort());
    itemsRef.current.filter((i) => ids.includes(i.id) && i.preview).forEach((i) => URL.revokeObjectURL(i.preview!));
    commit(itemsRef.current.filter((i) => !ids.includes(i.id)));
  };

  const addFilesRef = useRef(addFiles);
  useEffect(() => {
    addFilesRef.current = addFiles;
  });

  /* ---------- window-level drag + paste ---------- */
  useEffect(() => {
    if (disabled) return;
    const hasFiles = (e: DragEvent) => !!e.dataTransfer && [...e.dataTransfer.types].includes("Files");
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      dragDepth.current++;
      setDragging(true);
    };
    const leave = () => {
      dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (!dragDepth.current) setDragging(false);
    };
    const drop = () => {
      dragDepth.current = 0;
      setDragging(false);
    };
    const over = (e: DragEvent) => hasFiles(e) && e.preventDefault(); // stop the browser opening dropped files elsewhere on the page
    const paste = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      const files = [...(e.clipboardData?.files ?? [])];
      if (!files.length) return;
      e.preventDefault();
      addFilesRef.current(files);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    window.addEventListener("dragover", over);
    window.addEventListener("paste", paste);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
      window.removeEventListener("dragover", over);
      window.removeEventListener("paste", paste);
    };
  }, [disabled]);

  /* ---------- cleanup on unmount ---------- */
  useEffect(() => {
    const ctrls = controllers.current;
    const ref = itemsRef;
    return () => {
      ctrls.forEach((c) => c.abort());
      ref.current.forEach((i) => i.preview && URL.revokeObjectURL(i.preview));
    };
  }, []);

  const onDrop = (e: ReactDragEvent) => {
    e.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  };

  /* ---------- derived ---------- */
  const done = items.filter((i) => i.status === "done");
  const failed = items.filter((i) => i.status === "error" || i.status === "canceled");
  const queued = items.filter((i) => i.status === "queued");
  const active = items.filter((i) => i.status === "uploading" || i.status === "processing");
  const totalBytes = items.reduce((s, i) => s + i.size, 0);
  const sentBytes = items.reduce((s, i) => s + (i.status === "done" ? i.size : i.status === "uploading" ? i.size * i.progress : 0), 0);
  const saved = items.reduce((s, i) => s + (i.originalSize ? i.originalSize - i.size : 0), 0);
  const overall = totalBytes ? sentBytes / totalBytes : 0;
  const limits = [describeAccept(accept), maxSize ? `up to ${formatBytes(maxSize)}` : "", maxFiles ? `max ${maxFiles} files` : ""].filter(Boolean).join(" · ");
  const full = !!maxFiles && items.length >= maxFiles;

  const style = { "--fu-ink": "#1d1430", "--fu-paper": "#fbf8f1", "--fu-rule": "rgba(29,20,48,.12)", "--fu-accent": "#351367" } as CSSProperties;

  return (
    <section style={style} aria-labelledby={`${uid}-t`} className={`fu @container rounded-[1.5rem] border border-[var(--fu-rule)] bg-white p-4 text-[var(--fu-ink)] @xl:p-6 ${className}`}>
      <style>{`
        @keyframes fu-in { from { opacity: 0; transform: translateY(6px) } }
        @keyframes fu-stripe { to { background-position: 24px 0 } }
        .fu-in { animation: fu-in .24s ease-out }
        .fu-busy { background-image: repeating-linear-gradient(-45deg, rgba(255,255,255,.35) 0 6px, transparent 6px 12px); animation: fu-stripe .8s linear infinite }
        @media (prefers-reduced-motion: reduce) { .fu-in, .fu-busy { animation: none } }
      `}</style>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h3 id={`${uid}-t`} className="text-base font-semibold tracking-[-0.01em]">
          {title}
        </h3>
        {maxFiles && (
          <span className="text-xs tabular-nums opacity-70" style={{ fontFamily: MONO }}>
            {items.length}/{maxFiles}
          </span>
        )}
      </div>

      {/* ---------- drop zone ---------- */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = disabled || full ? "none" : "copy";
        }}
        onDrop={onDrop}
        data-fu-dropzone=""
        className={`relative flex flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-[1.5px] border-dashed px-5 py-8 text-center transition-all duration-200 ${
          disabled || full
            ? "border-[var(--fu-rule)] bg-[var(--fu-paper)]/60 opacity-60"
            : dragging
              ? "scale-[1.01] border-[var(--fu-accent)] bg-[var(--fu-accent)]/[.05] shadow-[0_0_0_6px_rgba(53,19,103,.06)]"
              : "border-[var(--fu-ink)]/20 bg-[var(--fu-paper)] hover:border-[var(--fu-accent)]/50"
        }`}
      >
        <span className={`grid size-11 place-items-center rounded-full transition ${dragging ? "-translate-y-0.5 bg-[var(--fu-accent)] text-white" : "bg-white text-[var(--fu-accent)] shadow-[0_1px_0_var(--fu-rule),0_0_0_1px_var(--fu-rule)]"}`}>
          <Svg d={P.up} className="size-5" />
        </span>
        <p className="text-sm font-medium">
          {full ? (
            "File limit reached"
          ) : dragging ? (
            "Drop to add"
          ) : (
            <>
              Drag files here or{" "}
              <button
                type="button"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
                className="rounded font-semibold text-[var(--fu-accent)] underline decoration-[var(--fu-accent)]/30 underline-offset-[3px] hover:decoration-[var(--fu-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fu-accent)]"
              >
                browse
              </button>
            </>
          )}
        </p>
        <p className="text-xs opacity-70">
          {limits}
          <span className="hidden @md:inline"> · you can also paste a screenshot</span>
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple={maxFiles !== 1}
          accept={accept?.join(",")}
          capture={capture}
          disabled={disabled || full}
          tabIndex={-1}
          aria-hidden="true"
          className="hidden"
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = ""; // allow picking the same file again
          }}
        />
      </div>

      {/* ---------- rejected ---------- */}
      {rejected.length > 0 && (
        <div role="alert" className="fu-in mt-3 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-3 text-[13px] text-rose-900">
          <div className="flex items-start gap-2">
            <Svg d={P.alert} className="mt-0.5 size-4 shrink-0 text-rose-600" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                {rejected.length} file{rejected.length === 1 ? " wasn't" : "s weren't"} added
              </p>
              <ul className="mt-1 space-y-1">
                {groupRejections(rejected).map(([reason, list]) => (
                  <li key={reason} className="break-words">
                    <span className="opacity-75">{reason}:</span> <span className="font-medium">{list.map((r) => middleTruncate(r.name, 30)).join(", ")}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button type="button" aria-label="Dismiss" onClick={() => setRejected([])} className="grid size-6 place-items-center rounded-md opacity-60 hover:bg-rose-100 hover:opacity-100">
              <Svg d={P.x} className="size-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ---------- summary ---------- */}
      {items.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="min-w-0 flex-1 basis-48">
            <p className="text-[13px]">
              <span className="font-semibold tabular-nums">
                {done.length} of {items.length}
              </span>{" "}
              uploaded
              <span className="whitespace-nowrap opacity-70 tabular-nums">
                {" "}
                · {formatBytes(Math.round(sentBytes))} / {formatBytes(totalBytes)}
              </span>
              {saved > 0 && <span className="ml-1.5 rounded-full whitespace-nowrap bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">−{formatBytes(saved)} optimised</span>}
            </p>
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[var(--fu-ink)]/[.07]" role="progressbar" aria-label="Overall upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(overall * 100)}>
              <div className="h-full rounded-full bg-[var(--fu-accent)] transition-[width] duration-300" style={{ width: `${overall * 100}%` }} />
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {!autoUpload && queued.length > 0 && (
              <button type="button" onClick={pump} className="h-8 rounded-lg bg-[var(--fu-accent)] px-3 text-xs font-semibold text-white hover:brightness-125">
                Upload {queued.length}
              </button>
            )}
            {failed.length > 0 && (
              <button type="button" onClick={() => retry(failed.map((i) => i.id))} className="h-8 rounded-lg border border-[var(--fu-rule)] px-3 text-xs font-medium hover:bg-[var(--fu-ink)]/[.03]">
                Retry {failed.length}
              </button>
            )}
            {(active.length > 0 || queued.length > 0) && autoUpload && (
              <button type="button" onClick={() => [...active, ...queued].forEach((i) => cancel(i.id))} className="h-8 rounded-lg border border-[var(--fu-rule)] px-3 text-xs font-medium hover:bg-[var(--fu-ink)]/[.03]">
                Cancel all
              </button>
            )}
            {done.length > 0 && active.length === 0 && (
              <button type="button" onClick={() => remove(done.map((i) => i.id))} className="h-8 rounded-lg px-2.5 text-xs font-medium opacity-60 hover:opacity-100">
                Clear finished
              </button>
            )}
          </div>
        </div>
      )}

      {/* ---------- list ---------- */}
      {items.length > 0 && (
        <ul className="mt-3 divide-y divide-[var(--fu-rule)] rounded-2xl border border-[var(--fu-rule)]">
          {items.map((it) => {
            const [label, color] = KIND[ext(it.name)] ?? [ext(it.name).toUpperCase().slice(0, 4) || "FILE", "#475569"];
            const pct = Math.round(it.progress * 100);
            const left = it.speed && it.speed > 0 ? Math.max(1, Math.round(((1 - it.progress) * it.size) / it.speed)) : null;
            return (
              <li key={it.id} className="fu-in flex items-center gap-3 px-3 py-2.5 @xl:px-4">
                {it.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.preview} alt="" className="size-11 shrink-0 rounded-lg object-cover ring-1 ring-[var(--fu-rule)]" />
                ) : (
                  <span className="relative grid size-11 shrink-0 place-items-center rounded-lg bg-[var(--fu-paper)] ring-1 ring-[var(--fu-rule)]">
                    <span className="absolute top-0 right-0 size-3 rounded-bl-md bg-white ring-1 ring-[var(--fu-rule)]" aria-hidden="true" />
                    <span className="text-[9px] font-bold tracking-wide" style={{ color, fontFamily: MONO }}>
                      {label}
                    </span>
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <FileName name={it.name} className="text-[13px] font-medium" />
                  <p className={`mt-0.5 truncate text-xs ${it.status === "error" ? "text-rose-600" : "opacity-70"}`}>
                    {it.status === "error" ? (
                      it.error
                    ) : it.status === "canceled" ? (
                      "Canceled"
                    ) : it.status === "processing" ? (
                      "Optimising image…"
                    ) : it.status === "queued" ? (
                      <>
                        {formatBytes(it.size)} · {autoUpload ? "Waiting…" : "Ready"}
                      </>
                    ) : it.status === "uploading" ? (
                      <span className="tabular-nums">
                        {pct}% · {formatBytes(Math.round(it.size * it.progress))} of {formatBytes(it.size)}
                        {it.speed ? ` · ${formatBytes(Math.round(it.speed))}/s` : ""}
                        {left !== null ? ` · ${left < 60 ? `${left}s` : `${Math.round(left / 60)}m`} left` : ""}
                      </span>
                    ) : (
                      <span className="tabular-nums">
                        {formatBytes(it.size)}
                        {it.originalSize ? (
                          <span className="ml-1 font-medium text-emerald-700" title={`Optimised from ${formatBytes(it.originalSize)}`}>
                            −{Math.round((1 - it.size / it.originalSize) * 100)}%
                          </span>
                        ) : null}
                        {" · "}
                        <span className="inline-flex items-center gap-0.5 font-medium text-emerald-700">
                          <Svg d={P.check} className="size-3" />
                          Uploaded
                        </span>
                      </span>
                    )}
                  </p>
                  {(it.status === "uploading" || it.status === "processing") && (
                    <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[var(--fu-ink)]/[.07]" role="progressbar" aria-label={`Uploading ${it.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
                      <div className={`h-full rounded-full bg-[var(--fu-accent)] transition-[width] duration-200 ${it.status === "processing" ? "fu-busy w-full opacity-70" : ""}`} style={it.status === "uploading" ? { width: `${pct}%` } : undefined} />
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  {it.status === "done" && it.url && (
                    <a href={it.url} target="_blank" rel="noreferrer" aria-label={`Open ${it.name}`} className="grid size-8 place-items-center rounded-lg opacity-70 hover:bg-[var(--fu-ink)]/[.05] hover:opacity-100">
                      <Svg d={P.link} className="size-4" />
                    </a>
                  )}
                  {(it.status === "error" || it.status === "canceled") && (
                    <button type="button" aria-label={`Retry ${it.name}`} onClick={() => retry([it.id])} className="grid size-8 place-items-center rounded-lg text-[var(--fu-accent)] hover:bg-[var(--fu-accent)]/[.07]">
                      <Svg d={P.retry} className="size-4" />
                    </button>
                  )}
                  {it.status === "uploading" || it.status === "processing" || it.status === "queued" ? (
                    <button type="button" aria-label={`Cancel ${it.name}`} onClick={() => cancel(it.id)} className="grid size-8 place-items-center rounded-lg opacity-70 hover:bg-[var(--fu-ink)]/[.05] hover:opacity-100">
                      <Svg d={P.x} className="size-4" />
                    </button>
                  ) : (
                    <button type="button" aria-label={`Remove ${it.name}`} onClick={() => remove([it.id])} className="grid size-8 place-items-center rounded-lg opacity-70 hover:bg-rose-50 hover:text-rose-600 hover:opacity-100">
                      <Svg d={P.trash} className="size-4" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </section>
  );
}

export default FileUploader;
