// SPDX-License-Identifier: Apache-2.0
// Modified by SaMappp for inline reading lookup; see NOTICE.
"use client";

import { useEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { apiFetch, apiUrl } from "@/shared/api/client";
import type { LLMSelection } from "@/features/chat/model/protocol";
import {
  courseMeaning,
  localDictionaryMeaning,
  QUICK_TRANSLATION_LIMIT,
  wordAtTextOffset,
  type LookupMeaning,
} from "@/lib/reading-lookup";

export interface LookupText {
  text: string;
  context: string;
  locator: number;
}

type HoverWord = LookupText & { wordBox: DOMRect };

type CaretDocument = Document & {
  caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
  caretRangeFromPoint?: (x: number, y: number) => Range | null;
};

export function pdfTextContext(layer: HTMLElement, range: Range) {
  const before = document.createRange();
  before.selectNodeContents(layer);
  before.setEnd(range.startContainer, range.startOffset);
  const after = document.createRange();
  after.selectNodeContents(layer);
  after.setStart(range.endContainer, range.endOffset);
  return before.toString().slice(-80) + range.toString() + after.toString().slice(0, 80);
}

export function PdfHoverLookup({ scrollRef, title }: {
  scrollRef: RefObject<HTMLDivElement | null>;
  title: string;
}) {
  const [word, setWord] = useState<HoverWord | null>(null);

  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    let candidate: { node: Node; start: number; box: DOMRect } | null = null;
    let timer: number | undefined;

    function clear() {
      if (!candidate) return;
      window.clearTimeout(timer);
      candidate = null;
      setWord(null);
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || event.buttons !== 0) return clear();
      const layer = (event.target as HTMLElement).closest<HTMLElement>(".textLayer");
      const page = layer?.closest<HTMLElement>("[data-reader-unit]");
      if (!layer || !page || window.getSelection()?.isCollapsed === false) return clear();

      const { clientX: x, clientY: y } = event;
      const doc: CaretDocument = document;
      const caret = doc.caretPositionFromPoint?.(x, y);
      const fallback = caret ? null : doc.caretRangeFromPoint?.(x, y);
      const node = caret?.offsetNode ?? fallback?.startContainer;
      const offset = caret?.offset ?? fallback?.startOffset;
      if (!node || node.nodeType !== Node.TEXT_NODE || !layer.contains(node) || offset === undefined) {
        return clear();
      }
      const match = wordAtTextOffset(node.textContent ?? "", offset);
      if (!match) return clear();
      if (candidate?.node === node && candidate.start === match.start) {
        const { left, right, top, bottom } = candidate.box;
        if (x >= left && x <= right && y >= top && y <= bottom) return;
        return clear();
      }
      const range = document.createRange();
      range.setStart(node, match.start);
      range.setEnd(node, match.end);
      const wordBox = range.getBoundingClientRect();
      if (x < wordBox.left || x > wordBox.right || y < wordBox.top || y > wordBox.bottom) return clear();
      clear();
      candidate = { node, start: match.start, box: wordBox };
      timer = window.setTimeout(() => {
        if (!layer.contains(node) || window.getSelection()?.isCollapsed === false) return clear();
        setWord({
          text: match.text,
          context: pdfTextContext(layer, range),
          locator: Number(page.dataset.readerUnit),
          wordBox,
        });
      }, 500);
    }

    root.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", clear);
    root.addEventListener("pointerdown", clear);
    root.addEventListener("scroll", clear, { passive: true });
    const resize = new ResizeObserver(clear);
    resize.observe(root);
    return () => {
      window.clearTimeout(timer);
      resize.disconnect();
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", clear);
      root.removeEventListener("pointerdown", clear);
      root.removeEventListener("scroll", clear);
    };
  }, [scrollRef]);

  return word && (
    <HoverMeaning key={`${word.locator}:${word.wordBox.x}:${word.wordBox.y}:${word.text}`} word={word} title={title} />
  );
}

function HoverMeaning({ word, title }: { word: HoverWord; title: string }) {
  const { t } = useTranslation();
  const course = courseMeaning(word.text, word.context, title);
  const courseTranslation = course?.translation;
  const [meaning, setMeaning] = useState<LookupMeaning | null>();
  useEffect(() => {
    if (courseTranslation) return;
    let active = true;
    void localDictionaryMeaning(word.text).then((result) => {
      if (active) setMeaning(result);
    });
    return () => { active = false; };
  }, [courseTranslation, word.text]);
  const result = course ?? meaning;
  if (result === undefined) return null;
  const left = Math.max(8, Math.min(word.wordBox.left, window.innerWidth - 288));
  const below = word.wordBox.bottom + 8;
  // The generated PDF text layer has no React tooltip trigger to wrap.
  /* eslint-disable no-restricted-syntax */
  return createPortal(
    <div
      role="tooltip"
      data-reading-hover-meaning
      className="pointer-events-none fixed z-[69] max-w-[min(280px,calc(100vw-16px))] rounded-lg border border-[var(--border)] bg-[var(--popover)] px-2.5 py-1.5 text-[12px] leading-snug text-[var(--foreground)] shadow-lg"
      style={below + 54 < window.innerHeight ? { left, top: below } : { left, bottom: window.innerHeight - word.wordBox.top + 8 }}
    >
      <span lang="en" className="mr-2 font-semibold">{word.text}</span>
      <span lang={result ? "zh-Hans" : undefined}>{result?.translation ?? t("No offline meaning")}</span>
    </div>,
    document.body,
  );
  /* eslint-enable no-restricted-syntax */
}

export function SelectionMeaning({
  materialId, selection, title, useModel, modelSelection, enableModel,
}: {
  materialId: string;
  selection: LookupText;
  title: string;
  useModel: boolean;
  modelSelection: LLMSelection | null;
  enableModel: () => void;
}) {
  const { t } = useTranslation();
  const course = courseMeaning(selection.text, selection.context, title);
  const courseTranslation = course?.translation;
  const [offline, setOffline] = useState<LookupMeaning | null>();
  const tooLong = selection.text.length > QUICK_TRANSLATION_LIMIT;

  useEffect(() => {
    if (courseTranslation || tooLong) return;
    let active = true;
    void localDictionaryMeaning(selection.text).then((result) => {
      if (active) setOffline(result);
    });
    return () => { active = false; };
  }, [courseTranslation, selection.text, tooLong]);

  const modelNeeded = !tooLong && !course && offline !== undefined && (!offline || offline.ambiguous);
  const local = course ?? offline;
  const showModel = useModel && modelNeeded;
  let status: string | undefined;
  if (tooLong) status = t("Select a shorter passage (up to 480 characters).");
  else if (!local && offline === undefined) status = t("Looking up…");
  else if (!local && !showModel) status = t("No offline meaning");

  const disclosure = t("Sends the selection and a short excerpt to the reading companion model.");
  return (
    <div data-reading-selection-meaning className="mb-1.5 w-72 max-w-full border-b border-[var(--border)] px-2 pb-1.5 pt-1">
      <p lang="en" className="line-clamp-2 break-words text-[11px] leading-snug text-[var(--muted-foreground)]">
        {selection.text}
      </p>
      <div className="mt-0.5 max-h-32 space-y-1.5 overflow-auto">
        <div role="status" data-reading-local-meaning>
          {local && (
            <>
              <p className="text-[10px] font-medium text-[var(--muted-foreground)]">{t("Dictionary meaning")}</p>
              <p lang="zh-Hans" className="break-words text-[13px] font-medium leading-relaxed text-[var(--foreground)]">{local.translation}</p>
            </>
          )}
          {status && <p className="text-[11px] leading-snug text-[var(--muted-foreground)]">{status}</p>}
        </div>
        {showModel && (
          <ModelMeaning
            key={JSON.stringify(modelSelection)}
            materialId={materialId}
            selection={selection}
            modelSelection={modelSelection}
            afterLocalMeaning={Boolean(local)}
          />
        )}
      </div>
      {!useModel && modelNeeded && (
        <>
          <button
            type="button"
            onClick={enableModel}
            aria-describedby="reading-model-disclosure"
            className="mt-1 rounded text-[11px] font-medium text-[var(--primary)] underline underline-offset-2 focus-visible:outline focus-visible:outline-2"
          >
            {t("Enable model translation for this reading session")}
          </button>
          <p id="reading-model-disclosure" className="mt-0.5 text-[10px] leading-snug text-[var(--muted-foreground)]">
            {disclosure}
          </p>
        </>
      )}
    </div>
  );
}

function ModelMeaning({ materialId, selection, modelSelection, afterLocalMeaning }: {
  materialId: string;
  selection: LookupText;
  modelSelection: LLMSelection | null;
  afterLocalMeaning: boolean;
}) {
  const { t } = useTranslation();
  const [online, setOnline] = useState<LookupMeaning | null>();
  useEffect(() => {
    const controller = new AbortController();
    const { text, locator, context } = selection;
    const translate = async () => {
      try {
        const response = await apiFetch(
          apiUrl(`/api/reading/materials/${encodeURIComponent(materialId)}/quick-translation`),
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ locator, selection: text, context, llm_selection: modelSelection }),
            signal: controller.signal,
          },
        );
        if (!response.ok) throw new Error("Translation request failed");
        const payload = await response.json();
        if (typeof payload.translation !== "string" || !payload.translation.trim()) {
          throw new Error("Missing translation");
        }
        if (!controller.signal.aborted) setOnline(payload);
      } catch {
        if (!controller.signal.aborted) setOnline(null);
      }
    };
    const timer = window.setTimeout(() => void translate(), 160);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [materialId, modelSelection, selection]);

  return (
    <div role="status" data-reading-model-meaning className={afterLocalMeaning ? "border-t border-[var(--border)] pt-1.5" : undefined}>
      <p className="text-[10px] font-medium text-[var(--muted-foreground)]">{t("Model translation")}</p>
      {online ? (
        <>
          <p lang="zh-Hans" className="break-words text-[13px] font-medium leading-relaxed text-[var(--foreground)]">{online.translation}</p>
          {online.note && <p lang="zh-Hans" className="mt-0.5 text-[11px] leading-snug text-[var(--muted-foreground)]">{online.note}</p>}
        </>
      ) : (
        <p className="text-[11px] leading-snug text-[var(--muted-foreground)]">
          {online === undefined ? t("Translating…") : t("Translation unavailable. Try selecting again.")}
        </p>
      )}
    </div>
  );
}
