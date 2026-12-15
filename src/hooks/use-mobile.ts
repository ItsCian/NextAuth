import * as React from "react";

/** Width in pixels below which the layout switches to mobile. */
const MOBILE_BREAKPOINT = 768;

/**
 * Whether the viewport is narrower than {@link MOBILE_BREAKPOINT}. Updates on
 * resize. It is `false` until the first effect runs, including on the server.
 */
export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(
    undefined,
  );

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };
    mql.addEventListener("change", onChange);
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return !!isMobile;
}
