import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { track } from "./track.js";

// Records a page_view on every route change, and a time_on_page (seconds) for
// the page the visitor is leaving — including when they close/hide the tab.
export function usePageTracking() {
  const location = useLocation();
  const enteredAt = useRef(Date.now());
  const currentPath = useRef(null);

  useEffect(() => {
    const path = location.pathname;
    if (currentPath.current && currentPath.current !== path) {
      const seconds = Math.round((Date.now() - enteredAt.current) / 1000);
      track("time_on_page", { path: currentPath.current, seconds });
    }
    track("page_view", { path });
    currentPath.current = path;
    enteredAt.current = Date.now();
  }, [location.pathname]);

  useEffect(() => {
    const flush = () => {
      if (document.visibilityState === "hidden" && currentPath.current) {
        const seconds = Math.round((Date.now() - enteredAt.current) / 1000);
        track("time_on_page", { path: currentPath.current, seconds });
        enteredAt.current = Date.now();
      }
    };
    document.addEventListener("visibilitychange", flush);
    return () => document.removeEventListener("visibilitychange", flush);
  }, []);
}
