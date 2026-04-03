import { Toaster } from "@/components/ui/sonner";
import { useEffect, useState } from "react";
import MainLayout from "./components/MainLayout";
import LoginPage from "./pages/LoginPage";
import { type Session, getSession } from "./types";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const s = getSession();
    setSession(s);
    setReady(true);
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground text-sm">Loading...</div>
      </div>
    );
  }

  if (!session) {
    return (
      <>
        <LoginPage onLogin={setSession} />
        <Toaster richColors position="top-center" />
      </>
    );
  }

  return (
    <>
      <MainLayout session={session} onLogout={() => setSession(null)} />
      <Toaster richColors position="top-center" />
    </>
  );
}
