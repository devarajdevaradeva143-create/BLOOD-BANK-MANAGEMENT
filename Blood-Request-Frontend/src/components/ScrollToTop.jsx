import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

// The auth screens scroll inside their own wrapper (`.login-page` /
// `.register-page` CSS-module containers) instead of the window, so
// `window.scrollTo` alone leaves them at the previous offset. Those class
// names are hashed by CSS modules, hence the substring selectors too.
const SCROLL_CONTAINER_SELECTOR = [
  '.login-page',
  '.register-page',
  '[class*="login-page"]',
  '[class*="register-page"]',
  '#app-scroll',
  '[class*="overflow-y-auto"]',
  '[class*="overflow-auto"]',
].join(', ')

export default function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
    // Reset every internal scroll container (auth pages, chat, dropdowns).
    document.querySelectorAll(SCROLL_CONTAINER_SELECTOR).forEach((el) => {
      if (el.scrollTop) el.scrollTop = 0
    })
  }, [pathname])

  return null
}
