"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export default function WebsiteMotionController({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const trickleTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevPathnameRef = useRef(pathname);
  const hasShownInitialRef = useRef(false);

  const clearTimers = useCallback(() => {
    if (trickleTimerRef.current) {
      clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const startProgress = useCallback((initialValue = 22) => {
    clearTimers();
    setVisible(true);
    setProgress(initialValue);
    trickleTimerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 88) return prev;
        const step = prev < 50 ? 10 : prev < 75 ? 5 : 2;
        return Math.min(88, prev + step);
      });
    }, 110);
  }, [clearTimers]);

  const finishProgress = useCallback((delayMs = 350) => {
    clearTimers();
    setVisible(true);
    setProgress(100);
    hideTimerRef.current = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, delayMs);
  }, [clearTimers]);

  // Show branded logo progress bar on initial page load / hard refresh
  useEffect(() => {
    if (!enabled || hasShownInitialRef.current) return;
    hasShownInitialRef.current = true;

    let minTimer: ReturnType<typeof setTimeout> | null = null;
    let loadHandled = false;

    const completeInitialLoad = () => {
      if (loadHandled) return;
      loadHandled = true;
      finishProgress(360);
    };

    const startRaf = requestAnimationFrame(() => {
      startProgress(28);
      if (document.readyState === "complete") {
        minTimer = setTimeout(completeInitialLoad, 450);
      } else {
        window.addEventListener("load", completeInitialLoad, { once: true });
        // Safety fallback so it always completes even if a third-party asset is slow
        minTimer = setTimeout(completeInitialLoad, 1600);
      }
    });

    return () => {
      cancelAnimationFrame(startRaf);
      if (minTimer) clearTimeout(minTimer);
      window.removeEventListener("load", completeInitialLoad);
    };
  }, [enabled, finishProgress, startProgress]);

  // Start top progress bar immediately when user clicks an internal navigation link
  useEffect(() => {
    if (!enabled) return;

    const handleClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        anchor.hasAttribute("download") ||
        anchor.getAttribute("target") === "_blank"
      ) {
        return;
      }

      try {
        const url = new URL(anchor.href, window.location.href);
        if (url.origin !== window.location.origin) return;
        if (url.pathname === window.location.pathname && url.search === window.location.search) {
          return;
        }
        startProgress(20);
      } catch {
        // Ignore invalid URLs
      }
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      clearTimers();
    };
  }, [clearTimers, enabled, startProgress]);

  // Complete top progress bar and reset scroll to top when route finishes changing
  useEffect(() => {
    if (!enabled) return;
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      const htmlEl = document.documentElement;
      const prevScrollBehavior = htmlEl.style.scrollBehavior;

      const forceScrollTop = () => {
        if (!window.location.hash) {
          htmlEl.style.scrollBehavior = "auto";
          window.scrollTo(0, 0);
        }
      };

      forceScrollTop();
      const finishRaf = requestAnimationFrame(() => {
        forceScrollTop();
        htmlEl.style.scrollBehavior = prevScrollBehavior;
        finishProgress(360);
      });
      const settleTimer = setTimeout(() => {
        if (!window.location.hash && window.scrollY > 0 && window.scrollY < 400) {
          htmlEl.style.scrollBehavior = "auto";
          window.scrollTo(0, 0);
          htmlEl.style.scrollBehavior = prevScrollBehavior;
        }
      }, 180);

      return () => {
        cancelAnimationFrame(finishRaf);
        clearTimeout(settleTimer);
        htmlEl.style.scrollBehavior = prevScrollBehavior;
      };
    }
  }, [enabled, finishProgress, pathname]);

  // Scroll-reveal & motion class controller
  useEffect(() => {
    const root = document.documentElement;
    if (!enabled) {
      root.classList.remove("viros-motion");
      return;
    }

    root.classList.add("viros-motion");

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      return () => {
        root.classList.remove("viros-motion");
      };
    }

    const mainEl = document.querySelector("main");
    if (!mainEl) return;

    const observer =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                if (entry.isIntersecting) {
                  entry.target.setAttribute("data-reveal", "in");
                  observer?.unobserve(entry.target);
                }
              });
            },
            { threshold: 0.01, rootMargin: "0px 0px -16px 0px" }
          )
        : null;

    const registerSections = () => {
      const sections = mainEl.querySelectorAll("section");
      const viewportLimit = window.innerHeight * 0.95;

      sections.forEach((section, index) => {
        if (section.hasAttribute("data-reveal")) return;

        if (!observer || index === 0) {
          section.setAttribute("data-reveal", "ready");
          return;
        }

        const rect = section.getBoundingClientRect();
        if (rect.top < viewportLimit) {
          section.setAttribute("data-reveal", "ready");
        } else {
          section.setAttribute("data-reveal", "watch");
          observer.observe(section);
        }
      });
    };

    registerSections();

    const mutationObserver = new MutationObserver(() => {
      registerSections();
    });
    mutationObserver.observe(mainEl, { childList: true, subtree: true });

    return () => {
      observer?.disconnect();
      mutationObserver.disconnect();
      root.classList.remove("viros-motion");
    };
  }, [enabled, pathname]);

  if (!enabled || !visible) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-[9999] h-[3px] pointer-events-none bg-transparent"
    >
      <div
        className="h-full viros-route-progress transition-all duration-200 ease-out rounded-r-full"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
