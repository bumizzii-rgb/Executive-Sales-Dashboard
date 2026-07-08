import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { TopNav } from "./TopNav";
import { Footer } from "./Footer";
import { Toaster } from "@/components/ui/toaster";

export function AppLayout() {
  // Keying <main> on the path forces a remount per page, so the
  // "every page should smoothly fade in" entrance animation replays on
  // every navigation, not just the app's initial load.
  const location = useLocation();

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="hidden w-64 shrink-0 border-r lg:block">
        <Sidebar />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopNav />

        <main
          key={location.pathname}
          className="animate-fade-in min-w-0 flex-1 overflow-y-auto p-6"
        >
          <Outlet />
        </main>

        <Footer />
      </div>

      <Toaster />
    </div>
  );
}
