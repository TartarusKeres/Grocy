import * as React from "react"

/** Tailwind `md`: below it, tables switch to card lists (ui-guidelines.md). */
const MOBILE_BREAKPOINT = 768

/** Tailwind `lg`: below it, the app sidebar becomes a drawer (ui-guidelines.md, P1-13). */
export const SIDEBAR_DRAWER_BREAKPOINT = 1024

/** True while the viewport is narrower than `breakpoint` px (false during SSR). */
export function useIsBelow(breakpoint: number) {
  const [isBelow, setIsBelow] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${breakpoint - 1}px)`)
    const onChange = () => {
      setIsBelow(window.innerWidth < breakpoint)
    }
    mql.addEventListener("change", onChange)
    setIsBelow(window.innerWidth < breakpoint)
    return () => mql.removeEventListener("change", onChange)
  }, [breakpoint])

  return !!isBelow
}

export function useIsMobile() {
  return useIsBelow(MOBILE_BREAKPOINT)
}
