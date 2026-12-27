// Local routing for the bundled Android build. Keep history in the WebView
// so the device Back action works for both static and user-created pages.
import { useSyncExternalStore, type ComponentProps } from "react";

function subscribe(update: () => void) {
  window.addEventListener("popstate", update);
  return () => window.removeEventListener("popstate", update);
}

export function usePathname() {
  return useSyncExternalStore(subscribe, () => location.pathname);
}

export function useParams() {
  return { id: decodeURIComponent(usePathname().split("/").at(-1) || "") };
}

function push(href: string) {
  history.pushState(null, "", href);
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo({ top: 0, behavior: "instant" });
}

export function useRouter() {
  return { push };
}

export default function Link({ href, onClick, ...props }: ComponentProps<"a">) {
  return <a {...props} href={href} onClick={(e) => {
    onClick?.(e);
    if (!e.defaultPrevented && href?.startsWith("/") && !href.startsWith("//")) {
      e.preventDefault();
      push(href);
    }
  }} />;
}
