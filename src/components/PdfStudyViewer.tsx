"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileText,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

interface PdfStudyViewerProps {
  lessonId: number;
  pdfTitle: string;
  fileUrl: string;
  totalPagesExpected: number;
  requiredPages: number;
  minReadSeconds: number;
  initialPagesViewed: number[];
  initialReadSeconds: number;
  isCompleted: boolean;
  completedVia: string | null;
  onProgressUpdate: (payload: {
    pagesViewed: number[];
    activeReadSeconds: number;
    isCompleted: boolean;
    completedVia: string | null;
    autoCompletedNow: boolean;
    summary: unknown;
    certificateUid: string | null;
  }) => void;
}

export function PdfStudyViewer({
  lessonId,
  pdfTitle,
  fileUrl,
  totalPagesExpected,
  requiredPages,
  minReadSeconds,
  initialPagesViewed,
  initialReadSeconds,
  isCompleted,
  completedVia,
  onProgressUpdate,
}: PdfStudyViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfDocRef = useRef<any>(null);
  const renderTaskRef = useRef<{ cancel: () => void; promise: Promise<unknown> } | null>(null);
  const sendReadingPingRef = useRef<
    (action: "open" | "heartbeat" | "manual", page: number, deltaSeconds: number) => void
  >(() => {});

  const [numPages, setNumPages] = useState(totalPagesExpected || 1);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.15);
  const [loadingPdf, setLoadingPdf] = useState(true);
  const [pdfLoadProgress, setPdfLoadProgress] = useState<number | null>(null);
  const [pdfError, setPdfError] = useState("");
  const [pagesViewed, setPagesViewed] = useState<number[]>(initialPagesViewed);
  const [readSeconds, setReadSeconds] = useState<number>(initialReadSeconds);
  const [completed, setCompleted] = useState(isCompleted);
  const [via, setVia] = useState(completedVia);
  const [justAutoCompleted, setJustAutoCompleted] = useState(false);

  // Sync props when lesson changes
  useEffect(() => {
    setPageNumber(1);
    setPagesViewed(initialPagesViewed);
    setReadSeconds(initialReadSeconds);
    setCompleted(isCompleted);
    setVia(completedVia);
    setJustAutoCompleted(false);
  }, [lessonId, initialPagesViewed, initialReadSeconds, isCompleted, completedVia]);

  const sendReadingPing = useCallback(
    async (action: "open" | "heartbeat" | "manual", page: number, deltaSeconds: number) => {
      try {
        const res = await fetch("/api/progress/reading", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lessonId,
            action,
            pageNumber: page,
            deltaSeconds,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const lp = data.lessonProgress;
          setPagesViewed(lp.pagesViewed);
          setReadSeconds(lp.activeReadSeconds);
          setCompleted(lp.isCompleted);
          setVia(lp.completedVia);
          if (lp.autoCompletedNow) {
            setJustAutoCompleted(true);
          }
          onProgressUpdate({
            pagesViewed: lp.pagesViewed,
            activeReadSeconds: lp.activeReadSeconds,
            isCompleted: lp.isCompleted,
            completedVia: lp.completedVia,
            autoCompletedNow: lp.autoCompletedNow,
            summary: data.summary,
            certificateUid: data.certificateUid,
          });
        }
      } catch {
        // ignore transient network errors
      }
    },
    [lessonId, onProgressUpdate]
  );

  useEffect(() => {
    sendReadingPingRef.current = sendReadingPing;
  }, [sendReadingPing]);

  // Load PDF.js document
  useEffect(() => {
    let cancelled = false;
    let destroyLoadingTask: (() => Promise<void>) | null = null;
    let loadedDoc: { destroy: () => Promise<void> } | null = null;
    pdfDocRef.current = null;
    setLoadingPdf(true);
    setPdfLoadProgress(null);
    setPdfError("");

    async function load() {
      try {
        const pdfjsLib = await import("pdfjs-dist/build/pdf.min.mjs");
        if (cancelled) return;
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const loadingTask = pdfjsLib.getDocument(fileUrl);
        destroyLoadingTask = () => loadingTask.destroy();
        loadingTask.onProgress = ({ loaded, total }: { loaded: number; total: number }) => {
          if (!cancelled && total > 0) {
            setPdfLoadProgress(Math.min(100, Math.round((loaded / total) * 100)));
          }
        };
        const doc = await loadingTask.promise;
        if (cancelled) {
          await doc.destroy();
          return;
        }
        loadedDoc = doc;
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setPdfLoadProgress(100);
        setLoadingPdf(false);
        sendReadingPingRef.current("open", 1, 0);
      } catch (err) {
        if (cancelled) return;
        console.error("PDF load error:", err);
        setPdfError("Unable to render PDF in-browser. You can download it below.");
        setLoadingPdf(false);
      }
    }

    load();
    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
      const cleanup = loadedDoc?.destroy() ?? destroyLoadingTask?.();
      if (cleanup) {
        void cleanup.catch((err) => console.error("PDF cleanup error:", err));
      }
    };
  }, [fileUrl]);

  // Render active page onto canvas
  useEffect(() => {
    let cancelled = false;
    async function renderPage() {
      const previousTask = renderTaskRef.current;
      if (previousTask) {
        previousTask.cancel();
        try {
          await previousTask.promise;
        } catch {
          // A cancelled render rejects its promise.
        }
      }
      if (cancelled) return;
      const doc = pdfDocRef.current;
      const canvas = canvasRef.current;
      if (!doc || !canvas) return;
      let activeRenderTask: { cancel: () => void; promise: Promise<unknown> } | null = null;
      try {
        const page = await doc.getPage(pageNumber);
        if (cancelled) return;
        const viewport = page.getViewport({ scale });
        const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const renderTask = page.render({ canvasContext: ctx, viewport });
        activeRenderTask = renderTask;
        renderTaskRef.current = renderTask;
        await renderTask.promise;
      } catch (err) {
        if (!cancelled) {
          console.error("PDF page render error:", err);
          setPdfError("Unable to render this PDF page. You can download it below.");
        }
      } finally {
        if (activeRenderTask && renderTaskRef.current === activeRenderTask) {
          renderTaskRef.current = null;
        }
      }
    }
    if (!loadingPdf && !pdfError) {
      renderPage();
    }
    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
    };
  }, [pageNumber, scale, loadingPdf, pdfError]);

  // Meaningful active reading tracker heartbeat every 4 seconds (only when tab visible)
  useEffect(() => {
    if (loadingPdf) return;
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      sendReadingPing("heartbeat", pageNumber, 4);
    }, 4000);
    return () => clearInterval(interval);
  }, [loadingPdf, pageNumber, sendReadingPing]);

  const goToPage = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(numPages, nextPage));
    setPageNumber(clamped);
    sendReadingPing("heartbeat", clamped, 1);
  };

  const handleManualComplete = () => {
    sendReadingPing("manual", pageNumber, 0);
  };

  const targetPages = Math.min(numPages, requiredPages || numPages);
  const pagesRatio = Math.min(100, Math.round((pagesViewed.length / Math.max(1, targetPages)) * 100));

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {/* Automatic Reading Activity Status Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 text-xs ${
          completed
            ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
            : "border-blue-100 bg-blue-50/70 text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-200"
        }`}
      >
        <div className="flex flex-wrap items-center gap-3">
          {completed ? (
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              {justAutoCompleted
                ? "Topic automatically marked complete after reading!"
                : via === "reading"
                ? "Completed via PDF Reading Activity"
                : "Topic Marked Complete"}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Eye className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span>
                Reading Tracker: Read all {targetPages} pages &amp; spend {minReadSeconds}s to
                auto-complete
              </span>
            </span>
          )}

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white/80 px-2.5 py-0.5 font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              Pages: {pagesViewed.length}/{targetPages} ({pagesRatio}%)
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-0.5 font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <Clock className="h-3 w-3" /> {readSeconds}s read
            </span>
          </div>
        </div>

        {!completed && (
          <button
            onClick={handleManualComplete}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
          >
            Mark as Complete
          </button>
        )}
      </div>

      {/* PDF Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800/60">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-blue-600" />
          <span className="max-w-xs truncate text-sm font-bold text-slate-900 dark:text-white">
            {pdfTitle}
          </span>
        </div>

        {/* Page Navigation */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => goToPage(pageNumber - 1)}
            disabled={pageNumber <= 1}
            aria-label="Previous page"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-1 px-2">
            {Array.from({ length: numPages }, (_, i) => i + 1).map((p) => {
              const read = pagesViewed.includes(p);
              const active = p === pageNumber;
              return (
                <button
                  key={p}
                  onClick={() => goToPage(p)}
                  title={`Page ${p}${read ? " (Read)" : ""}`}
                  className={`h-7 min-w-7 rounded-md px-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-blue-600 text-white shadow-sm"
                      : read
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "bg-white text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-300"
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => goToPage(pageNumber + 1)}
            disabled={pageNumber >= numPages}
            aria-label="Next page"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Zoom & Download */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setScale((s) => Math.max(0.7, Number((s - 0.15).toFixed(2))))}
            aria-label="Zoom out"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[44px] text-center text-xs font-bold text-slate-700 dark:text-slate-200">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={() => setScale((s) => Math.min(2.2, Number((s + 0.15).toFixed(2))))}
            aria-label="Zoom in"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ZoomIn className="h-4 w-4" />
          </button>

          <a
            href={fileUrl}
            download
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download PDF</span>
          </a>
        </div>
      </div>

      {/* PDF Canvas Area */}
      <div className="flex max-h-[720px] justify-center overflow-auto bg-slate-200/75 p-4 sm:p-6 dark:bg-slate-950">
        {loadingPdf ? (
          <div className="flex h-96 flex-col items-center justify-center gap-3 text-sm font-medium text-slate-500">
            <p>
              {pdfLoadProgress === null
                ? "Preparing PDF viewer..."
                : `Loading PDF study material... ${pdfLoadProgress}%`}
            </p>
            {pdfLoadProgress !== null && (
              <progress
                aria-label="PDF loading progress"
                className="h-2 w-48 accent-blue-600"
                max={100}
                value={pdfLoadProgress}
              />
            )}
          </div>
        ) : pdfError ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-300">{pdfError}</p>
            <a
              href={fileUrl}
              download
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white"
            >
              Download PDF Directly
            </a>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            className="rounded-lg bg-white shadow-xl"
          />
        )}
      </div>

      {/* Bottom Next Page Helper */}
      <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
        <span>
          Page {pageNumber} of {numPages}
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => goToPage(pageNumber - 1)}
            disabled={pageNumber <= 1}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-semibold hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900"
          >
            ← Prev Page
          </button>
          <button
            onClick={() => goToPage(pageNumber + 1)}
            disabled={pageNumber >= numPages}
            className="rounded-lg bg-blue-600 px-3 py-1 font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
          >
            Next Page →
          </button>
        </div>
      </div>
    </div>
  );
}
