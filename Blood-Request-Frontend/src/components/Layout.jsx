import { Outlet } from 'react-router-dom'
import Footer from './Footer'
import MobileTabBar from './MobileTabBar'
import Navbar from './Navbar'
import ChatWidget from './chat/ChatWidget'

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 pb-[calc(4.5rem+var(--sa-bottom))] font-sans text-slate-900 lg:pb-0 dark:bg-slate-950 dark:text-slate-100">
      <div className="fixed inset-x-0 top-0 z-[60] h-[var(--sa-top)] bg-black" aria-hidden="true" />
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-[calc(3.5rem+var(--sa-top))] sm:px-6 lg:px-8">
        <div className="py-6 sm:py-8 lg:py-12">
          <Outlet />
        </div>
      </main>
      <Footer />
      <ChatWidget />
      <MobileTabBar />
    </div>
  )
}
