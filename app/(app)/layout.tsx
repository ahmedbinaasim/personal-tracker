import BottomBar from "@/components/shell/BottomBar";
import { OfflineBanner, RegisterSW, Ridges, Toaster } from "@/components/shell/Chrome";
import LiveWatcher from "@/components/shell/LiveWatcher";
import Splash from "@/components/shell/Splash";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Ridges />
      <main className="mx-auto w-full max-w-[32rem] px-4 pb-[calc(7.5rem+env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))]">
        <OfflineBanner />
        {children}
      </main>
      <BottomBar />
      <Toaster />
      <RegisterSW />
      <LiveWatcher />
      <Splash />
    </>
  );
}
