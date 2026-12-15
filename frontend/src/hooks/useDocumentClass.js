import { useLayoutEffect } from "react";

/**
 * Adds classes to <body> or <html> while the calling page is mounted (the legacy pages set them in
 * markup: <body class="svc-page sm-scope">, <body class="ab-page">, ...). Runs before paint.
 */
export function useDocumentClass(classNames, target = "body") {
  useLayoutEffect(() => {
    const el = target === "html" ? document.documentElement : document.body;
    const list = (classNames || "").split(/\s+/).filter(Boolean);
    list.forEach((c) => el.classList.add(c));
    return () => list.forEach((c) => el.classList.remove(c));
  }, [classNames, target]);
}
