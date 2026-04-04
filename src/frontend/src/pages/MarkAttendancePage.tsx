import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertTriangle,
  CalendarX2,
  Clock,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  Navigation,
  RefreshCw,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  useAddAttendance,
  useAppsScriptUrl,
  useEmployeeByMobile,
  useGeofenceRadius,
  useMyAttendance,
  useOfficeLocation,
} from "../hooks/useQueries";
import {
  type Session,
  haversineDistance,
  reverseGeocode,
  todayDateString,
} from "../types";

interface Props {
  session: Session;
}

interface GpsState {
  lat: number;
  lng: number;
  accuracy: number;
}

function fmtTsStr(ts: bigint): string {
  if (!ts || ts === 0n) return "";
  const d = new Date(Number(ts));
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  let h = d.getHours();
  const min = String(d.getMinutes()).padStart(2, "0");
  const ap = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${dd}-${mm}-${yyyy} ${String(h).padStart(2, "0")}:${min} ${ap}`;
}

function formatShiftTime(t: string): string {
  if (!t) return "--:--";
  const [h, m] = t.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, "0")} ${ampm}`;
}

function useClock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return time;
}

/** Format minutes to HH:MM string */
function minsToHHMM(mins: number): string {
  if (mins <= 0) return "-";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Calculate EXP hour from shiftStart/shiftEnd strings ("HH:MM") */
function calcExpHour(shiftStart?: string, shiftEnd?: string): string {
  if (!shiftStart || !shiftEnd) return "-";
  const [sh, sm] = shiftStart.split(":").map(Number);
  const [eh, em] = shiftEnd.split(":").map(Number);
  const diff = eh * 60 + em - (sh * 60 + sm);
  return minsToHHMM(diff);
}

export default function MarkAttendancePage({ session }: Props) {
  const { data: employee, isLoading: empLoading } = useEmployeeByMobile(
    session.mobile,
  );
  const { data: officeLocation } = useOfficeLocation();
  const { data: geofenceRadius } = useGeofenceRadius();
  const { data: appsScriptUrl } = useAppsScriptUrl();
  const { data: myAttendance } = useMyAttendance(session.mobile);
  const addAttendance = useAddAttendance();

  // Resolve effective shift times, falling back to defaults when fields are empty
  const effectiveShiftStart = employee?.shiftStart || "10:30";
  const effectiveShiftEnd = employee?.shiftEnd || "20:00";

  const [gps, setGps] = useState<GpsState | null>(null);
  const [gpsError, setGpsError] = useState("");
  const [gpsLoading, setGpsLoading] = useState(false);
  const now = useClock();
  const [logType, setLogType] = useState<"Entry" | "Exit">("Entry");
  const [locationType, setLocationType] = useState<"In Showroom" | "In Kitty">(
    "In Showroom",
  );

  const requestGps = useCallback(() => {
    setGpsLoading(true);
    setGpsError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        setGpsLoading(false);
      },
      (err) => {
        setGpsError(
          err.code === 1
            ? "Location permission denied."
            : "Unable to get GPS location.",
        );
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }, []);

  useEffect(() => {
    requestGps();
  }, [requestGps]);

  const geofenceRadiusNum = geofenceRadius ? Number(geofenceRadius) : 100;
  const distanceMeters =
    gps &&
    officeLocation &&
    (officeLocation.lat !== 0 || officeLocation.lng !== 0)
      ? haversineDistance(
          gps.lat,
          gps.lng,
          officeLocation.lat,
          officeLocation.lng,
        )
      : null;

  /** Compute entry status using 33% shift threshold for HD */
  function getEntryStatus(): string {
    const [sh, sm] = effectiveShiftStart.split(":").map(Number);
    const [eh, em] = effectiveShiftEnd.split(":").map(Number);
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const shiftStartMins = sh * 60 + sm;
    const shiftDuration = eh * 60 + em - shiftStartMins;
    const hdThreshold = shiftStartMins + Math.floor(shiftDuration * 0.33);
    if (nowMins > hdThreshold) return "Present - HD";
    if (nowMins > shiftStartMins) return "Present - LA";
    return "Present - OT";
  }

  /** Compute exit status using 66% shift threshold for HD; HD on entry takes priority */
  function getExitStatus(): string {
    const [sh, sm] = effectiveShiftStart.split(":").map(Number);
    const [eh, em] = effectiveShiftEnd.split(":").map(Number);
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const shiftStartMins = sh * 60 + sm;
    const shiftEndMins = eh * 60 + em;
    const shiftDuration = shiftEndMins - shiftStartMins;
    const edThreshold = shiftStartMins + Math.floor(shiftDuration * 0.66);
    // Check if entry was already marked as HD today -- HD takes priority
    const entryRecord = todayRecords.find(
      (r) => r.logType === "Entry" || r.logType === "entry",
    );
    if (entryRecord && entryRecord.status === "Present - HD")
      return "Present - HD";
    if (nowMins < edThreshold) return "Present - HD";
    if (nowMins < shiftEndMins) return "Present - ED";
    return "Present - OT";
  }

  const today = todayDateString();
  const todayRecords = (myAttendance ?? []).filter((r) => r.date === today);
  const hasEntryToday = todayRecords.some(
    (r) => r.logType === "Entry" || r.logType === "entry",
  );
  const hasExitToday = todayRecords.some(
    (r) => r.logType === "Exit" || r.logType === "exit",
  );
  const hasWeekOffToday = todayRecords.some((r) => r.status === "Week Off");

  async function submitAttendance(isWeekOff: boolean) {
    if (!employee && !empLoading) {
      toast.error("Employee profile not found. Contact admin.");
      return;
    }
    if (!isWeekOff) {
      if (logType === "Entry" && hasEntryToday) {
        toast.error("Entry already marked for today.");
        return;
      }
      if (logType === "Exit" && hasExitToday) {
        toast.error("Exit already marked for today.");
        return;
      }
    } else if (hasWeekOffToday) {
      toast.error("Week Off already marked for today.");
      return;
    }

    let finalLat = 0;
    let finalLng = 0;

    if (!isWeekOff) {
      if (locationType === "In Showroom") {
        if (
          !officeLocation ||
          (officeLocation.lat === 0 && officeLocation.lng === 0)
        ) {
          toast.error("Office location not configured. Contact admin.");
          return;
        }
        if (!gps) {
          toast.error("GPS location required for In Showroom.");
          return;
        }
        if (distanceMeters === null || distanceMeters > geofenceRadiusNum) {
          const dist =
            distanceMeters !== null
              ? `${Math.round(distanceMeters)}m`
              : "unknown";
          toast.error(
            `You are ${dist} from office. Must be within ${geofenceRadiusNum}m.`,
          );
          return;
        }
        finalLat = gps.lat;
        finalLng = gps.lng;
      } else {
        finalLat = gps?.lat ?? 0;
        finalLng = gps?.lng ?? 0;
      }
    }

    const toastId = toast.loading(
      isWeekOff ? "Marking week off..." : "Marking attendance...",
    );

    try {
      let geoLocation = "";
      if (!isWeekOff && (finalLat !== 0 || finalLng !== 0)) {
        geoLocation = await reverseGeocode(finalLat, finalLng);
      }

      const ts = BigInt(Date.now());
      const status = isWeekOff
        ? "Week Off"
        : logType === "Exit"
          ? getExitStatus()
          : getEntryStatus();
      const lt = isWeekOff ? "entry" : logType === "Exit" ? "exit" : "entry";
      const workLocation = isWeekOff ? "Week Off" : locationType;
      const shiftTiming = `${formatShiftTime(effectiveShiftStart)} - ${formatShiftTime(effectiveShiftEnd)}`;
      const entryTimestamp = lt === "entry" ? ts : 0n;
      const exitTimestamp = lt === "exit" ? ts : 0n;

      // Calculate expHour and actHour for exit records; default to "-" otherwise
      let expHour = "-";
      let actHour = "-";
      if (lt === "exit") {
        expHour = calcExpHour(effectiveShiftStart, effectiveShiftEnd);
        const entryRecord = todayRecords.find(
          (r) => r.logType === "Entry" || r.logType === "entry",
        );
        if (entryRecord && entryRecord.entryTimestamp > 0n) {
          const diffMs = Number(ts - entryRecord.entryTimestamp);
          if (diffMs > 0) {
            const mins = Math.floor(diffMs / 60000);
            const h = Math.floor(mins / 60);
            const m = mins % 60;
            actHour = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
          }
        }
      }

      const input = {
        locationLat: finalLat,
        locationLng: finalLng,
        status,
        entryTimestamp,
        exitTimestamp,
        date: today,
        name: session.name,
        logType: lt,
        mobile: session.mobile,
        locationType: isWeekOff ? "" : locationType,
        geoLocation,
        workLocation,
        expHour,
        actHour,
      };

      await addAttendance.mutateAsync(input);
      toast.dismiss(toastId);
      toast.success(
        isWeekOff ? "Week Off marked." : `${logType} marked: ${status}`,
      );
      setLogType("Entry");
      setLocationType("In Showroom");

      if (appsScriptUrl) {
        fetch(appsScriptUrl, {
          method: "POST",
          mode: "no-cors" as RequestMode,
          body: JSON.stringify({
            name: session.name,
            mobile: session.mobile,
            date: today,
            logType: lt,
            status,
            shiftTiming,
            entryTimestamp: fmtTsStr(entryTimestamp),
            exitTimestamp: fmtTsStr(exitTimestamp),
            workLocation,
            geoLocation,
            expHour,
            actHour,
          }),
        }).catch(() => {});
      }
    } catch (err) {
      toast.dismiss(toastId);
      toast.error(
        err instanceof Error ? err.message : "Failed to mark attendance",
      );
    }
  }

  const timeStr = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const dateStr = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const isSubmitting = addAttendance.isPending;

  return (
    <div className="p-4 flex flex-col gap-4 max-w-lg mx-auto animate-fade-in">
      {/* Clock Banner */}
      <div className="rounded-2xl bg-primary text-primary-foreground px-6 py-7 text-center shadow-glow relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary-foreground/5 to-transparent pointer-events-none" />
        <div className="text-5xl font-mono font-bold tracking-tight tabular-nums">
          {timeStr}
        </div>
        <div className="text-xs text-primary-foreground/70 mt-2 tracking-widest font-medium uppercase">
          {dateStr}
        </div>
      </div>

      {/* Employee Info */}
      <div className="bg-card rounded-2xl border border-border shadow-card p-4">
        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Employee
        </p>
        {empLoading ? (
          <div className="grid grid-cols-2 gap-2">
            <Skeleton className="h-12 rounded-xl col-span-2" />
            <Skeleton className="h-12 rounded-xl" />
            <Skeleton className="h-12 rounded-xl" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <div className="col-span-2 bg-secondary/60 rounded-xl px-3 py-2.5">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-medium">
                Name
              </p>
              <p className="text-sm font-semibold text-foreground mt-0.5">
                {session.name}
              </p>
            </div>
            <div className="bg-secondary/60 rounded-xl px-3 py-2.5">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-medium">
                Mobile
              </p>
              <p className="text-sm font-semibold text-foreground mt-0.5 font-mono">
                {session.mobile}
              </p>
            </div>
            <div className="bg-secondary/60 rounded-xl px-3 py-2.5">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-medium">
                Shift
              </p>
              <p className="text-sm font-semibold text-foreground mt-0.5">
                {formatShiftTime(effectiveShiftStart)} &ndash;{" "}
                {formatShiftTime(effectiveShiftEnd)}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* GPS Status */}
      <div className="bg-card rounded-2xl border border-border shadow-card p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-primary" />
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              GPS Location
            </p>
          </div>
          <button
            type="button"
            onClick={requestGps}
            disabled={gpsLoading}
            className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 font-medium transition-colors"
            data-ocid="mark.secondary_button"
          >
            <RefreshCw
              className={`h-3 w-3 ${gpsLoading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>
        {gpsLoading && (
          <div
            className="flex items-center gap-2 text-sm text-muted-foreground"
            data-ocid="mark.loading_state"
          >
            <Loader2 className="h-4 w-4 animate-spin" /> Getting location...
          </div>
        )}
        {gpsError && (
          <Alert
            variant="destructive"
            className="py-2"
            data-ocid="mark.error_state"
          >
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription className="text-xs">{gpsError}</AlertDescription>
          </Alert>
        )}
        {gps && !gpsLoading && (
          <div className="flex items-center gap-2">
            <Navigation className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="text-xs font-mono text-muted-foreground">
              {gps.lat.toFixed(5)}, {gps.lng.toFixed(5)}
            </span>
            <span className="text-xs text-muted-foreground">
              (±{Math.round(gps.accuracy)}m)
            </span>
          </div>
        )}
        {distanceMeters !== null && gps && (
          <p className="text-xs text-muted-foreground mt-1">
            {distanceMeters < 1000
              ? `${Math.round(distanceMeters)}m`
              : `${(distanceMeters / 1000).toFixed(1)}km`}{" "}
            from office
          </p>
        )}
      </div>

      {/* Attendance Form */}
      <div className="bg-card rounded-2xl border border-border shadow-card p-4 space-y-4">
        {/* Work Location */}
        <div className="space-y-1.5">
          <Label className="text-sm font-semibold">Work Location</Label>
          <Select
            value={locationType}
            onValueChange={(v) =>
              setLocationType(v as "In Showroom" | "In Kitty")
            }
          >
            <SelectTrigger className="h-11 rounded-xl" data-ocid="mark.select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="In Showroom">In Showroom</SelectItem>
              <SelectItem value="In Kitty">In Kitty</SelectItem>
            </SelectContent>
          </Select>
          {locationType === "In Kitty" && (
            <p className="text-xs text-muted-foreground">
              Geo-fence bypassed. GPS coordinates still recorded.
            </p>
          )}
          {locationType === "In Showroom" &&
            officeLocation &&
            (officeLocation.lat !== 0 || officeLocation.lng !== 0) &&
            gps &&
            distanceMeters !== null &&
            distanceMeters > geofenceRadiusNum && (
              <Alert variant="destructive" className="py-2">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="text-xs">
                  You are {Math.round(distanceMeters)}m from office. Must be
                  within {geofenceRadiusNum}m.
                </AlertDescription>
              </Alert>
            )}
        </div>

        {/* Shift info strip */}
        <div className="flex items-center gap-2 px-3 py-2.5 bg-primary/8 border border-primary/20 rounded-xl text-sm text-primary">
          <Clock className="w-4 h-4 shrink-0" />
          <span>
            Shift: <strong>{formatShiftTime(effectiveShiftStart)}</strong>{" "}
            &ndash; <strong>{formatShiftTime(effectiveShiftEnd)}</strong>
          </span>
        </div>

        {/* Log Type Toggle */}
        <div className="space-y-1.5">
          <Label className="text-sm font-semibold">Log Type</Label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              data-ocid="mark.entry.toggle"
              onClick={() => setLogType("Entry")}
              className={`flex flex-col items-center gap-2 py-5 rounded-xl border-2 transition-all font-medium ${
                logType === "Entry"
                  ? "bg-primary/10 border-primary text-primary shadow-card"
                  : "bg-background border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
              }`}
            >
              <LogIn className="w-5 h-5" />
              <span className="text-sm font-semibold">Entry</span>
            </button>
            <button
              type="button"
              data-ocid="mark.exit.toggle"
              onClick={() => setLogType("Exit")}
              className={`flex flex-col items-center gap-2 py-5 rounded-xl border-2 transition-all font-medium ${
                logType === "Exit"
                  ? "bg-primary/10 border-primary text-primary shadow-card"
                  : "bg-background border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
              }`}
            >
              <LogOut className="w-5 h-5" />
              <span className="text-sm font-semibold">Exit</span>
            </button>
          </div>
        </div>

        {/* Submit */}
        <Button
          data-ocid="mark.submit_button"
          className="w-full h-12 rounded-xl font-semibold text-sm shadow-card hover:shadow-card-hover transition-all"
          onClick={() => submitAttendance(false)}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : null}
          Confirm {logType === "Entry" ? "Entry" : "Exit"}
        </Button>

        <Button
          data-ocid="mark.weekoff.button"
          variant="outline"
          className="w-full h-11 rounded-xl gap-2 font-medium"
          onClick={() => submitAttendance(true)}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <CalendarX2 className="w-4 h-4" />
          )}
          Mark Week Off
        </Button>
      </div>
    </div>
  );
}
