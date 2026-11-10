import Navbar from "../Navbar";
import Toast from "../Toast";
import ScrollToTop from "../ScrollToTop";
import Footer from "../Footer";
import ChatWidget from "../chat/ChatWidget";
import MobileTabBar from "../MobileTabBar";
import { Outlet } from "react-router-dom";

export default function MainLayout() {
  return (
    <>
      <ScrollToTop />
      <Navbar />
      <div
        id="app-scroll"
        className="app-scroll pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0"
      >
        <main className="min-h-screen pt-16">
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
