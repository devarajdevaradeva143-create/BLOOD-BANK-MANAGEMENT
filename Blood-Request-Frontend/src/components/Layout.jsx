import { Outlet } from 'react-router-dom'
import Footer from './Footer'
import MobileTabBar from './MobileTabBar'
import Navbar from './Navbar'
import ChatWidget from './chat/ChatWidget'
import { isNativeApp } from '../lib/platform'

export default function Layout() {
  const native = isNativeApp()

  return (
    <div className={`flex min-h-screen flex-col bg-slate-50 font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-100 ${native ? 'pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0' : ''}`}>
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-[84px] sm:px-6 sm:pt-[80px] lg:px-8 lg:pt-16">
        <div className="py-8 lg:py-12">
          <Outlet />
        </div>
      </main>
      <Footer />
      <ChatWidget />
      {native && <MobileTabBar />}
    </div>
  )
}
