import Navbar from "../Navbar";
import Toast from "../Toast";
import ScrollToTop from "../ScrollToTop";
import Footer from "../Footer";
import ChatWidget from "../chat/ChatWidget";
import MobileTabBar from "../MobileTabBar";
import { Outlet } from "react-router-dom";
import { isNativeApp } from "../../lib/platform";

export default function MainLayout() {
  const native = isNativeApp();
  return (
    <>
      <div className="fixed inset-x-0 top-0 z-[60] h-[var(--sa-top)] bg-black" aria-hidden="true" />
      <ScrollToTop />
      <Navbar />
      <div
        id="app-scroll"
        className={`app-scroll ${native ? "pb-[calc(4.5rem+var(--sa-bottom))] lg:pb-0" : "pb-0"}`}
      >
        <main className="min-h-screen pt-[calc(3rem+var(--sa-top))] sm:pt-[calc(3.5rem+var(--sa-top))]">
          <Outlet />
        </main>
        <Footer />
      </div>
      <Toast />
      <ChatWidget />
      <MobileTabBar />
    </>
  );
}
