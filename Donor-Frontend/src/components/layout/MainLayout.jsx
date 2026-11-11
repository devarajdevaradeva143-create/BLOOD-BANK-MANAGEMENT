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
      <ScrollToTop />
      <Navbar />
      <div
        id="app-scroll"
        className={`app-scroll ${native ? "pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0" : ""}`}
      >
        <main className="min-h-screen pt-[84px] sm:pt-[80px] lg:pt-16">
          <Outlet />
        </main>
        <Footer />
      </div>
      <Toast />
      <ChatWidget />
      {native && <MobileTabBar />}
    </>
  );
}
