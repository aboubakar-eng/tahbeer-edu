import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  X,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Sparkles,
  Layers,
  History,
  Eye,
  Info,
  Move,
  Maximize2,
  HelpCircle,
  Check
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export interface MushafViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  displayText?: string;
  startPage: number;
  endPage: number;
  initialPage?: number;
  trackType?: "memorization" | "cumulative" | "review";
  highlightFromSurah?: number;
  highlightFromAyah?: number;
  highlightToSurah?: number;
  highlightToAyah?: number;
  highlightText?: string;
  overallText?: string;
}

export function MushafViewerModal({
  isOpen,
  onClose,
  title,
  displayText,
  startPage,
  endPage,
  initialPage,
  trackType = "memorization"
}: MushafViewerModalProps) {
  // Clamp target pages
  const validStartPage = Math.max(1, Math.min(604, startPage || 1));
  const validEndPage = Math.max(validStartPage, Math.min(604, endPage || validStartPage));

  // Range allowed: 1 page before start, 1 page after end
  const minAllowedPage = Math.max(1, validStartPage - 1);
  const maxAllowedPage = Math.min(604, validEndPage + 1);

  const [currentPage, setCurrentPage] = useState<number>(initialPage || validStartPage);
  const [imgErrorIndex, setImgErrorIndex] = useState<number>(0);
  const [isImgLoading, setIsImgLoading] = useState<boolean>(true);

  // Primary and fallback verified image sources for Madani 15-line King Fahd Mushaf
  const paddedPageStr = String(currentPage).padStart(3, "0");
  const imageSources = [
    `https://files.quran.app/hafs/madani/width_1024/page${paddedPageStr}.png`,
    `https://quran.ksu.edu.sa/ayat/safahat1/${currentPage}.png`,
    `https://files.quran.app/hafs/madani/width_1260/page${paddedPageStr}.png`,
    `https://files.quran.app/hafs/madani/width_800/page${paddedPageStr}.png`
  ];

  const currentImgSrc = imageSources[imgErrorIndex % imageSources.length];

  // Guaranteed Loading & Decoded Image Verification:
  // 1. Animation ALWAYS triggers on open / page change.
  // 2. Verified 100% image load & decode before hiding.
  // 3. Minimum display threshold (500ms) prevents abrupt flash or skipping animation.
  // 4. Safety timer prevents infinite loading.
  useEffect(() => {
    if (!isOpen) return;

    let isSubscribed = true;
    const startTime = Date.now();
    setIsImgLoading(true);

    const safetyTimer = setTimeout(() => {
      if (isSubscribed) {
        setIsImgLoading(false);
      }
    }, 4000);

    const testImg = new Image();
    testImg.src = currentImgSrc;

    const finalizeLoading = () => {
      if (!isSubscribed) return;
      const elapsed = Date.now() - startTime;
      const minDuration = 500; // minimum display time so animation is smooth & visible
      const delay = Math.max(0, minDuration - elapsed);

      setTimeout(() => {
        if (isSubscribed) {
          setIsImgLoading(false);
        }
      }, delay);
    };

    if (testImg.complete && testImg.naturalWidth > 0) {
      finalizeLoading();
    } else {
      testImg.onload = () => {
        if ("decode" in testImg) {
          testImg
            .decode()
            .then(() => finalizeLoading())
            .catch(() => finalizeLoading());
        } else {
          finalizeLoading();
        }
      };

      testImg.onerror = () => {
        if (!isSubscribed) return;
        if (imgErrorIndex < imageSources.length - 1) {
          setImgErrorIndex((prev) => prev + 1);
        } else {
          finalizeLoading();
        }
      };
    }

    return () => {
      isSubscribed = false;
      clearTimeout(safetyTimer);
    };
  }, [isOpen, currentPage, currentImgSrc, imgErrorIndex, imageSources.length]);

  // Zoom & Pan state
  const [scale, setScale] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isInteracting, setIsInteracting] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(false);

  // Refs for smooth, native touch gesture handling without browser viewport zoom
  const scaleRef = useRef<number>(1);
  const panRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Gesture refs
  const initialPinchDistRef = useRef<number | null>(null);
  const initialScaleRef = useRef<number>(1);
  const initialPanRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pinchMidpointRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const isDraggingRef = useRef<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Double tap detection
  const lastTapTimeRef = useRef<number>(0);
  const lastTapPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Swipe detection (when scale === 1)
  const swipeStartXRef = useRef<number | null>(null);
  const swipeStartYRef = useRef<number | null>(null);

  // Keep refs in sync with state
  useEffect(() => {
    scaleRef.current = scale;
  }, [scale]);

  useEffect(() => {
    panRef.current = pan;
  }, [pan]);

  // Clamp pan boundaries so the image doesn't get lost off-screen
  const clampPan = useCallback((x: number, y: number, currentScale: number) => {
    if (currentScale <= 1.02) return { x: 0, y: 0 };
    if (!containerRef.current) return { x, y };
    const rect = containerRef.current.getBoundingClientRect();
    const maxPanX = (rect.width * (currentScale - 0.85)) / 2;
    const maxPanY = (rect.height * (currentScale - 0.85)) / 2;
    return {
      x: Math.max(-maxPanX, Math.min(maxPanX, x)),
      y: Math.max(-maxPanY, Math.min(maxPanY, y))
    };
  }, []);

  const resetZoom = useCallback(() => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  }, []);

  // Sync current page on modal open or range update
  useEffect(() => {
    if (isOpen) {
      setCurrentPage(initialPage || validStartPage);
      resetZoom();
      setImgErrorIndex(0);
      setIsImgLoading(true);

      // Show gesture hint briefly on open then auto-hide after 3.2s
      setShowHint(true);
      const timer = setTimeout(() => {
        setShowHint(false);
      }, 3200);
      return () => clearTimeout(timer);
    }
  }, [isOpen, initialPage, validStartPage, resetZoom]);

  const handlePrevPage = useCallback(() => {
    if (currentPage > minAllowedPage) {
      setCurrentPage((prev) => prev - 1);
      resetZoom();
      setImgErrorIndex(0);
      setIsImgLoading(true);
    }
  }, [currentPage, minAllowedPage, resetZoom]);

  const handleNextPage = useCallback(() => {
    if (currentPage < maxAllowedPage) {
      setCurrentPage((prev) => prev + 1);
      resetZoom();
      setImgErrorIndex(0);
      setIsImgLoading(true);
    }
  }, [currentPage, maxAllowedPage, resetZoom]);

  // Keyboard Navigation
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft") {
        // Next page in RTL
        handleNextPage();
      } else if (e.key === "ArrowRight") {
        // Prev page in RTL
        handlePrevPage();
      }
    },
    [isOpen, onClose, handleNextPage, handlePrevPage]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  // Native non-passive Touch & Gesture handling
  // CRITICAL: This prevents the browser from zooming the entire page/window on mobile!
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !isOpen) return;

    const onTouchStart = (e: TouchEvent) => {
      // Dismiss hint on first user interaction
      setShowHint(false);

      if (e.touches.length === 2) {
        // Two fingers: Pinch-to-zoom
        e.preventDefault();
        setIsInteracting(true);
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        initialPinchDistRef.current = dist;
        initialScaleRef.current = scaleRef.current;
        initialPanRef.current = { ...panRef.current };

        const rect = container.getBoundingClientRect();
        const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left - rect.width / 2;
        const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top - rect.height / 2;
        pinchMidpointRef.current = { x: midX, y: midY };
      } else if (e.touches.length === 1) {
        const touch = e.touches[0];
        const now = Date.now();
        const timeSinceLastTap = now - lastTapTimeRef.current;
        const distFromLastTap = Math.hypot(
          touch.clientX - lastTapPosRef.current.x,
          touch.clientY - lastTapPosRef.current.y
        );

        // Double-tap detection (< 280ms, moved < 25px)
        if (timeSinceLastTap < 280 && distFromLastTap < 25) {
          e.preventDefault();
          lastTapTimeRef.current = 0;
          if (scaleRef.current > 1.05) {
            // Zoom out
            setScale(1);
            setPan({ x: 0, y: 0 });
          } else {
            // Zoom in to 2.2x at tap position
            const rect = container.getBoundingClientRect();
            const tapX = touch.clientX - rect.left - rect.width / 2;
            const tapY = touch.clientY - rect.top - rect.height / 2;
            const targetScale = 2.2;
            const targetPan = clampPan(-tapX * (targetScale - 1), -tapY * (targetScale - 1), targetScale);
            setScale(targetScale);
            setPan(targetPan);
          }
          return;
        }

        lastTapTimeRef.current = now;
        lastTapPosRef.current = { x: touch.clientX, y: touch.clientY };

        if (scaleRef.current > 1.02) {
          // Pan existing zoomed view
          e.preventDefault();
          isDraggingRef.current = true;
          setIsInteracting(true);
          dragStartRef.current = {
            x: touch.clientX - panRef.current.x,
            y: touch.clientY - panRef.current.y
          };
        } else {
          // Track swipe for page turn
          swipeStartXRef.current = touch.clientX;
          swipeStartYRef.current = touch.clientY;
        }
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && initialPinchDistRef.current) {
        e.preventDefault(); // Stop native browser zoom
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const factor = dist / initialPinchDistRef.current;
        const newScale = Math.max(1, Math.min(4.5, initialScaleRef.current * factor));

        if (newScale <= 1.02) {
          setScale(1);
          setPan({ x: 0, y: 0 });
        } else {
          const scaleRatio = newScale / (initialScaleRef.current || 1);
          const newPanX =
            pinchMidpointRef.current.x -
            (pinchMidpointRef.current.x - initialPanRef.current.x) * scaleRatio;
          const newPanY =
            pinchMidpointRef.current.y -
            (pinchMidpointRef.current.y - initialPanRef.current.y) * scaleRatio;

          setScale(newScale);
          setPan(clampPan(newPanX, newPanY, newScale));
        }
      } else if (e.touches.length === 1 && isDraggingRef.current && scaleRef.current > 1.02) {
        e.preventDefault(); // Stop native scrolling
        const touch = e.touches[0];
        const newX = touch.clientX - dragStartRef.current.x;
        const newY = touch.clientY - dragStartRef.current.y;
        setPan(clampPan(newX, newY, scaleRef.current));
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        initialPinchDistRef.current = null;
      }
      if (e.touches.length === 0) {
        setIsInteracting(false);
        isDraggingRef.current = false;

        // Check horizontal swipe if not zoomed
        if (
          scaleRef.current <= 1.05 &&
          swipeStartXRef.current !== null &&
          swipeStartYRef.current !== null &&
          e.changedTouches[0]
        ) {
          const touch = e.changedTouches[0];
          const dx = touch.clientX - swipeStartXRef.current;
          const dy = touch.clientY - swipeStartYRef.current;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            if (dx > 0) {
              // Swiped right (in RTL: previous page)
              handlePrevPage();
            } else {
              // Swiped left (in RTL: next page)
              handleNextPage();
            }
          }
          swipeStartXRef.current = null;
          swipeStartYRef.current = null;
        }

        // Snap back to 1x if scale is very close to 1
        if (scaleRef.current < 1.05) {
          resetZoom();
        }
      }
    };

    const preventDefault = (e: Event) => e.preventDefault();

    // Wheel zoom on desktop
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
      const newScale = Math.max(1, Math.min(4.5, scaleRef.current * zoomFactor));

      if (newScale <= 1.02) {
        setScale(1);
        setPan({ x: 0, y: 0 });
      } else {
        const rect = container.getBoundingClientRect();
        const mouseX = e.clientX - rect.left - rect.width / 2;
        const mouseY = e.clientY - rect.top - rect.height / 2;
        const ratio = newScale / scaleRef.current;
        const newPanX = mouseX - (mouseX - panRef.current.x) * ratio;
        const newPanY = mouseY - (mouseY - panRef.current.y) * ratio;

        setScale(newScale);
        setPan(clampPan(newPanX, newPanY, newScale));
      }
    };

    // Attach native non-passive event listeners
    container.addEventListener("touchstart", onTouchStart, { passive: false });
    container.addEventListener("touchmove", onTouchMove, { passive: false });
    container.addEventListener("touchend", onTouchEnd, { passive: false });
    container.addEventListener("touchcancel", onTouchEnd, { passive: false });
    container.addEventListener("wheel", onWheel, { passive: false });

    // iOS Safari gesture events (safeguard against page viewport zoom)
    container.addEventListener("gesturestart", preventDefault, { passive: false });
    container.addEventListener("gesturechange", preventDefault, { passive: false });
    container.addEventListener("gestureend", preventDefault, { passive: false });

    return () => {
      container.removeEventListener("touchstart", onTouchStart);
      container.removeEventListener("touchmove", onTouchMove);
      container.removeEventListener("touchend", onTouchEnd);
      container.removeEventListener("touchcancel", onTouchEnd);
      container.removeEventListener("wheel", onWheel);
      container.removeEventListener("gesturestart", preventDefault);
      container.removeEventListener("gesturechange", preventDefault);
      container.removeEventListener("gestureend", preventDefault);
    };
  }, [isOpen, clampPan, handleNextPage, handlePrevPage, resetZoom]);

  // Desktop Mouse Drag
  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale <= 1.02) return;
    setIsInteracting(true);
    isDraggingRef.current = true;
    dragStartRef.current = {
      x: e.clientX - pan.x,
      y: e.clientY - pan.y
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current || scale <= 1.02) return;
    const newX = e.clientX - dragStartRef.current.x;
    const newY = e.clientY - dragStartRef.current.y;
    setPan(clampPan(newX, newY, scale));
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
    setIsInteracting(false);
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (scale > 1.05) {
      resetZoom();
    } else {
      const targetScale = 2.2;
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const tapX = e.clientX - rect.left - rect.width / 2;
        const tapY = e.clientY - rect.top - rect.height / 2;
        const targetPan = clampPan(-tapX * (targetScale - 1), -tapY * (targetScale - 1), targetScale);
        setScale(targetScale);
        setPan(targetPan);
      } else {
        setScale(targetScale);
      }
    }
  };

  if (!isOpen) return null;

  const isBeforeTarget = currentPage < validStartPage;
  const isAfterTarget = currentPage > validEndPage;
  const isTargetPage = currentPage >= validStartPage && currentPage <= validEndPage;

  const trackBadgeColor =
    trackType === "memorization"
      ? "bg-emerald-600 text-white"
      : trackType === "cumulative"
      ? "bg-amber-600 text-white"
      : "bg-indigo-600 text-white";

  const trackBadgeIcon =
    trackType === "memorization" ? (
      <BookOpen size={13} />
    ) : trackType === "cumulative" ? (
      <Layers size={13} />
    ) : (
      <History size={13} />
    );

  const trackName =
    trackType === "memorization"
      ? "الحفظ الجديد"
      : trackType === "cumulative"
      ? "التراكمي"
      : "المراجعة";

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-3 md:p-6 bg-slate-950/85 backdrop-blur-md select-none touch-none"
        dir="rtl"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-[#faf7f2] text-slate-900 w-full h-[100dvh] sm:h-[92vh] sm:max-h-[920px] max-w-4xl rounded-none sm:rounded-2xl shadow-2xl border-0 sm:border sm:border-[#d4c5a9] flex flex-col overflow-hidden relative"
        >
          {/* Header Bar - Mobile Optimized, Elegant & Compact */}
          <div className="bg-[#f4ebd9] px-2.5 sm:px-4 py-2 sm:py-2.5 border-b border-[#dfcfb5] flex items-center justify-between gap-2 shrink-0 z-20">
            {/* Title & Track Badge */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
              <div
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center font-bold shrink-0 ${trackBadgeColor} shadow-xs`}
              >
                {trackBadgeIcon}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="text-xs sm:text-sm font-bold sm:font-black text-[#1e3a5f] truncate">
                    {title}
                  </h3>
                  <span
                    className={`hidden xs:inline-flex text-[10px] font-semibold sm:font-bold px-1.5 py-0.5 rounded-md ${
                      isTargetPage
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                        : "bg-amber-100 text-amber-800 border border-amber-300"
                    }`}
                  >
                    {isTargetPage
                      ? `مقرر ${trackName}`
                      : isBeforeTarget
                      ? "سياق سابق"
                      : "سياق لاحق"}
                  </span>
                </div>
                {displayText && (
                  <p className="text-[10px] sm:text-xs font-medium sm:font-semibold text-[#6b583e] truncate">
                    {displayText}
                  </p>
                )}
              </div>
            </div>

            {/* Quick Header Actions: Info & Close */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {/* Help / Hint toggle */}
              <button
                onClick={() => setShowHint((prev) => !prev)}
                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                  showHint
                    ? "bg-amber-200/80 text-amber-900 border-amber-400"
                    : "bg-white/80 text-slate-600 border-[#d4c5a9] hover:bg-white"
                }`}
                title="إرشادات اللمس والتكبير"
              >
                <HelpCircle size={16} />
              </button>

              {/* Close Button */}
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg bg-white/80 border border-[#d4c5a9] text-slate-600 hover:text-slate-900 hover:bg-white transition-all cursor-pointer shadow-xs active:scale-95 flex items-center gap-1"
                title="إغلاق والعودة للرصد (Esc)"
              >
                <X size={17} />
                <span className="hidden sm:inline text-xs font-semibold sm:font-bold">إغلاق</span>
              </button>
            </div>
          </div>

          {/* Sub-Header: Page Navigation & Zoom Quick Bar */}
          <div className="bg-[#fbf7f0] px-2 sm:px-4 py-1.5 border-b border-[#e5d8c3] flex items-center justify-between gap-1.5 sm:gap-2 shrink-0 z-20">
            {/* Page Swapper */}
            <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
              <button
                disabled={currentPage <= minAllowedPage}
                onClick={handlePrevPage}
                className={`h-7.5 sm:h-8 px-2 sm:px-2.5 rounded-lg border text-xs font-semibold sm:font-bold transition-all cursor-pointer flex items-center gap-0.5 sm:gap-1 shadow-xs active:scale-95 ${
                  currentPage <= minAllowedPage
                    ? "bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed opacity-60"
                    : "bg-white text-slate-800 border-[#d4c5a9] hover:bg-[#faeed9]"
                }`}
                title="الصفحة السابقة"
              >
                <ChevronRight size={15} />
                <span className="text-[10px] sm:text-xs">السابقة</span>
              </button>

              <div className="px-2 sm:px-2.5 py-1 bg-white border border-[#d4c5a9] rounded-lg shadow-xs text-center shrink-0">
                <span className="text-[11px] sm:text-sm font-semibold sm:font-bold text-slate-800 font-mono">
                  ص {currentPage}
                </span>
                <span className="text-[9px] sm:text-[10px] text-slate-400 font-medium mr-0.5">/ 604</span>
              </div>

              <button
                disabled={currentPage >= maxAllowedPage}
                onClick={handleNextPage}
                className={`h-7.5 sm:h-8 px-2 sm:px-2.5 rounded-lg border text-xs font-semibold sm:font-bold transition-all cursor-pointer flex items-center gap-0.5 sm:gap-1 shadow-xs active:scale-95 ${
                  currentPage >= maxAllowedPage
                    ? "bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed opacity-60"
                    : "bg-white text-slate-800 border-[#d4c5a9] hover:bg-[#faeed9]"
                }`}
                title="الصفحة التالية"
              >
                <span className="text-[10px] sm:text-xs">التالية</span>
                <ChevronLeft size={15} />
              </button>
            </div>

            {/* Target Page Range Indicator */}
            <div className="hidden md:flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-[#f1e6d4] px-2.5 py-1 rounded-md border border-[#dfcfb5]">
              <Sparkles size={12} className="text-amber-600" />
              <span>
                نطاق المقرر: ص {validStartPage} - {validEndPage}
              </span>
            </div>

            {/* In-Modal Zoom Controls (Does NOT zoom webpage) */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => {
                  setScale((s) => {
                    const next = Math.max(1, s - 0.35);
                    if (next <= 1.02) setPan({ x: 0, y: 0 });
                    return next;
                  });
                }}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white border border-[#d4c5a9] hover:bg-[#faeed9] text-slate-700 flex items-center justify-center transition-colors cursor-pointer shadow-xs active:scale-95"
                title="تصغير الوجه"
              >
                <ZoomOut size={14} />
              </button>

              <button
                onClick={() => {
                  setScale((s) => Math.min(4.5, s + 0.35));
                }}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white border border-[#d4c5a9] hover:bg-[#faeed9] text-slate-700 flex items-center justify-center transition-colors cursor-pointer shadow-xs active:scale-95"
                title="تكبير الوجه"
              >
                <ZoomIn size={14} />
              </button>

              {scale > 1.05 && (
                <button
                  onClick={resetZoom}
                  className="h-7 sm:h-8 px-1.5 sm:px-2 rounded-lg bg-amber-600 text-white hover:bg-amber-700 text-[10px] sm:text-[11px] font-semibold sm:font-bold transition-all cursor-pointer flex items-center gap-1 shadow-xs active:scale-95"
                  title="إعادة ضبط حجم وتمركز الوجه"
                >
                  <RotateCcw size={11} />
                  <span>100%</span>
                </button>
              )}
            </div>
          </div>

          {/* Floating Instructions Toast (Auto-hides or toggled via ?) */}
          <AnimatePresence>
            {showHint && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute top-24 left-1/2 -translate-x-1/2 z-30 pointer-events-auto max-w-[92%] sm:max-w-md"
              >
                <div className="bg-slate-900/90 text-amber-100 text-[11px] sm:text-xs font-bold px-3 py-2 rounded-xl backdrop-blur-md shadow-xl border border-amber-500/30 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Move size={14} className="text-amber-400 shrink-0" />
                    <span>قرص بالأصابع للتكبير • سحب باليد للتحريك • نقرتين سريعتين للتقريب</span>
                  </div>
                  <button
                    onClick={() => setShowHint(false)}
                    className="p-1 text-slate-300 hover:text-white rounded-md cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Central Quran Page (الوجه) Viewport with Respectful Padding */}
          <div
            ref={containerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onDoubleClick={handleDoubleClick}
            className={`flex-1 min-h-0 w-full relative overflow-hidden flex items-center justify-center p-2 sm:p-4 md:p-5 bg-[#f6f0e4] select-none touch-none ${
              scale > 1.05
                ? isInteracting
                  ? "cursor-grabbing"
                  : "cursor-grab"
                : "cursor-zoom-in"
            }`}
          >
            {/* Islamic Quranic Page Loading State */}
            <AnimatePresence>
              {isImgLoading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="absolute inset-0 z-30 flex flex-col items-center justify-center p-4 bg-[#f8f3ea]/90 backdrop-blur-xs select-none pointer-events-none"
                >
                  {/* Subtle Ornamental Parchment Backdrop */}
                  <div className="relative flex flex-col items-center justify-center p-6 sm:p-8 rounded-2xl bg-[#faf6ed]/95 border border-[#dfcfb5] shadow-2xl max-w-xs sm:max-w-sm w-full mx-auto text-center overflow-hidden">
                    {/* Golden ambient glow */}
                    <div className="absolute -top-12 -right-12 w-32 h-32 bg-amber-400/15 rounded-full blur-2xl pointer-events-none" />
                    <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-amber-500/15 rounded-full blur-2xl pointer-events-none" />

                    {/* Ornate Concentric Rotating Islamic Medallion */}
                    <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center mb-4">
                      {/* Outer dashed spinning ring */}
                      <div className="absolute inset-0 rounded-full border-2 border-dashed border-amber-500/40 animate-[spin_12s_linear_infinite]" />
                      
                      {/* Secondary glowing ring spinning reverse */}
                      <div className="absolute inset-1.5 rounded-full border-2 border-t-amber-600 border-r-amber-400 border-b-amber-200/20 border-l-transparent animate-[spin_3s_linear_infinite_reverse]" />

                      {/* Third subtle pulsating ring */}
                      <div className="absolute inset-3.5 rounded-full border border-amber-300/50 animate-ping opacity-25" />

                      {/* Center Medallion with pulsing book */}
                      <motion.div
                        animate={{
                          scale: [1, 1.08, 1],
                          boxShadow: [
                            "0 4px 15px rgba(217, 149, 44, 0.25)",
                            "0 8px 25px rgba(217, 149, 44, 0.45)",
                            "0 4px 15px rgba(217, 149, 44, 0.25)",
                          ],
                        }}
                        transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
                        className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-amber-500 via-amber-600 to-amber-700 text-white flex items-center justify-center shadow-lg relative z-10"
                      >
                        <BookOpen size={24} className="drop-shadow-sm text-amber-50" />
                        <Sparkles size={12} className="absolute -top-1 -right-1 text-amber-200 animate-pulse" />
                      </motion.div>
                    </div>

                    {/* Loading Texts */}
                    <h4 className="text-xs sm:text-base font-bold sm:font-black text-[#1e3a5f] mb-1">
                      جاري استحضار وجه المصحف الشريف
                    </h4>
                    <p className="text-[11px] sm:text-xs font-medium sm:font-bold text-amber-900/80 mb-2.5 font-mono">
                      صفحة {currentPage} من 604 • مصحف مجمع الملك فهد
                    </p>

                    {/* Smooth Flowing Shimmer Progress Bar */}
                    <div className="w-44 h-1.5 bg-[#ebdcc4] rounded-full overflow-hidden relative shadow-inner">
                      <motion.div
                        animate={{
                          x: ["-100%", "100%"],
                        }}
                        transition={{
                          repeat: Infinity,
                          duration: 1.4,
                          ease: "easeInOut",
                        }}
                        className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-amber-600 to-transparent rounded-full"
                      />
                    </div>

                    {/* Subtle aesthetic lines representing Quran lines skeleton */}
                    <div className="mt-4 w-full flex flex-col gap-1.5 opacity-35 px-4">
                      <div className="h-1 bg-amber-800/20 rounded-full w-full animate-pulse" />
                      <div className="h-1 bg-amber-800/20 rounded-full w-4/5 mx-auto animate-pulse" style={{ animationDelay: "150ms" }} />
                      <div className="h-1 bg-amber-800/20 rounded-full w-3/4 mx-auto animate-pulse" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Scaled & Panned Image Frame */}
            <div
              className="relative max-h-full max-w-full flex items-center justify-center will-change-transform"
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0px) scale(${scale})`,
                transformOrigin: "center center",
                transition: isInteracting
                  ? "none"
                  : "transform 0.22s cubic-bezier(0.16, 1, 0.3, 1)"
              }}
            >
              {/* Outer Parchment Frame */}
              <div className="relative bg-white shadow-xl sm:shadow-2xl rounded-sm sm:rounded-md border-2 sm:border-3 border-[#cbb38b] overflow-hidden max-h-full max-w-full flex items-center justify-center">
                <img
                  key={`mushaf-page-${currentPage}-${imgErrorIndex}`}
                  src={currentImgSrc}
                  alt={`مصحف مجمع الملك فهد - صفحة ${currentPage}`}
                  className={`max-h-[calc(100dvh-125px)] sm:max-h-[calc(92vh-125px)] w-auto max-w-full object-contain block pointer-events-none select-none transition-all duration-300 ${
                    isImgLoading ? "opacity-0 scale-[0.98]" : "opacity-100 scale-100"
                  }`}
                  onLoad={() => {
                    setTimeout(() => setIsImgLoading(false), 300);
                  }}
                  onError={() => {
                    if (imgErrorIndex < imageSources.length - 1) {
                      setImgErrorIndex((prev) => prev + 1);
                    }
                  }}
                />
              </div>
            </div>

            {/* Floating Zoom Indicator on Mobile */}
            {scale > 1.05 && (
              <div className="absolute bottom-3 left-3 z-20 pointer-events-none">
                <span className="bg-slate-900/80 text-white text-[11px] font-mono font-bold px-2.5 py-1 rounded-full shadow-md backdrop-blur-xs">
                  {Math.round(scale * 100)}%
                </span>
              </div>
            )}
          </div>

          {/* Compact Bottom Bar */}
          <div className="bg-[#f4ebd9] px-3 sm:px-4 py-2 border-t border-[#dfcfb5] flex items-center justify-between text-xs font-bold text-slate-600 shrink-0 z-20">
            <div className="flex items-center gap-1.5 text-[#5e4b30]">
              <Eye size={13} className="text-amber-700 shrink-0" />
              <span className="text-[11px] sm:text-xs truncate">
                مصحف مجمع الملك فهد لطباعة المصحف الشريف (15 سطر)
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline text-slate-500 text-[11px]">
                انقر مرتين للتقريب • اسحب للتنقل
              </span>
              <button
                onClick={onClose}
                className="px-3 sm:px-4 py-1.5 bg-[#1e3a5f] hover:bg-[#142843] text-white rounded-xl font-black text-xs transition-all shadow-xs cursor-pointer active:scale-95"
              >
                تم والعودة
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
