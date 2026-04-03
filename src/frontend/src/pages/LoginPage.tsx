import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ClipboardCheck, Eye, EyeOff, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useActor } from "../hooks/useActor";
import { type Session, saveSession } from "../types";

interface Props {
  onLogin: (session: Session) => void;
}

export default function LoginPage({ onLogin }: Props) {
  const { actor, isFetching } = useActor();
  const [mobile, setMobile] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!actor) {
      toast.error("Backend not ready, please wait...");
      return;
    }
    if (!mobile.trim() || pin.length !== 4) {
      toast.error("Enter your mobile and 4-digit PIN");
      return;
    }

    setLoading(true);
    try {
      if (mobile.trim().toLowerCase() === "admin") {
        const adminPin = await actor.getAdminPin();
        if (pin !== adminPin) {
          toast.error("Invalid admin PIN");
          return;
        }
        const session: Session = {
          mobile: "admin",
          name: "Administrator",
          role: "admin",
        };
        saveSession(session);
        onLogin(session);
        toast.success("Welcome, Administrator!");
      } else {
        const employees = await actor.getAllEmployees();
        const emp = employees.find((e) => e.mobile === mobile.trim());
        if (!emp) {
          toast.error("Mobile number not registered");
          return;
        }
        const expectedPin = emp.mobile.slice(-4);
        if (pin !== expectedPin) {
          toast.error("Invalid PIN. Use last 4 digits of your mobile");
          return;
        }
        const session: Session = {
          mobile: emp.mobile,
          name: emp.name,
          role: "employee",
        };
        saveSession(session);
        onLogin(session);
        toast.success(`Welcome, ${emp.name}!`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
      {/* Background decorative gradient */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-primary/8 blur-3xl" />
      </div>

      <div className="relative w-full max-w-sm animate-fade-in">
        {/* Logo */}
        <div className="flex flex-col items-center gap-4 mb-8">
          <div className="h-16 w-16 rounded-2xl bg-primary flex items-center justify-center shadow-glow">
            <ClipboardCheck className="h-8 w-8 text-primary-foreground" />
          </div>
          <div className="text-center">
            <h1 className="text-3xl font-heading font-bold text-foreground tracking-tight">
              AttendTrack
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Employee Attendance Management
            </p>
          </div>
        </div>

        {/* Card */}
        <div className="bg-card rounded-2xl border border-border shadow-card p-6">
          <h2 className="text-lg font-semibold text-foreground mb-1">
            Sign In
          </h2>
          <p className="text-sm text-muted-foreground mb-6">
            Enter your mobile number and PIN
          </p>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mobile" className="text-sm font-medium">
                Mobile Number
              </Label>
              <Input
                id="mobile"
                type="text"
                inputMode="text"
                placeholder="e.g. 9876543210 or admin"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                autoComplete="username"
                data-ocid="login.input"
                className="h-11 rounded-xl border-border/80 bg-background focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pin" className="text-sm font-medium">
                PIN (4 digits)
              </Label>
              <div className="relative">
                <Input
                  id="pin"
                  type={showPin ? "text" : "password"}
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="••••"
                  value={pin}
                  onChange={(e) =>
                    setPin(e.target.value.replace(/\D/g, "").slice(0, 4))
                  }
                  autoComplete="current-password"
                  className="h-11 pr-10 rounded-xl border-border/80 bg-background focus:ring-2 focus:ring-primary/30 font-mono tracking-[0.5em]"
                  data-ocid="login.pin.input"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => setShowPin((p) => !p)}
                  tabIndex={-1}
                >
                  {showPin ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Employee PIN = last 4 digits of mobile
              </p>
            </div>

            <Button
              type="submit"
              className="w-full h-11 mt-1 rounded-xl font-semibold text-sm shadow-card hover:shadow-card-hover transition-all"
              disabled={loading || isFetching}
              data-ocid="login.submit_button"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </Button>

            {isFetching && (
              <p
                className="text-xs text-center text-muted-foreground"
                data-ocid="login.loading_state"
              >
                Connecting to backend...
              </p>
            )}
          </form>
        </div>

        <footer className="mt-6 text-center text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()}{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
            className="underline hover:text-foreground transition-colors"
            target="_blank"
            rel="noopener noreferrer"
          >
            caffeine.ai
          </a>
        </footer>
      </div>
    </div>
  );
}
