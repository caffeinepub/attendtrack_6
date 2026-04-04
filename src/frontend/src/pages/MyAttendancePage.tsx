import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CalendarDays, Clock, Filter } from "lucide-react";
import { useMemo, useState } from "react";
import type { AttendanceRecord } from "../backend";
import { useMyAttendance } from "../hooks/useQueries";
import { type Session, formatTimestamp } from "../types";

interface Props {
  session: Session;
}

// Extend backend type to include new fields that may not yet be in the generated types
type AttendanceRecordExt = AttendanceRecord & {
  expHour?: string;
  actHour?: string;
};

const STATUS_COLORS: Record<string, string> = {
  "Present - OT": "bg-success/15 text-success",
  "Present - LA": "bg-warning/20 text-warning-foreground",
  "Present - ED": "bg-primary/15 text-primary",
  "Present - HD": "bg-orange-100 text-orange-700",
  "Week Off": "bg-muted text-muted-foreground",
  Present: "bg-success/15 text-success",
  Absent: "bg-destructive/15 text-destructive",
  // legacy
  "On Time": "bg-success/15 text-success",
  "Early Entry": "bg-primary/15 text-primary",
  "Half Day": "bg-orange-100 text-orange-700",
  "Early Exit": "bg-warning/20 text-warning-foreground",
  "On Time Exit": "bg-success/15 text-success",
  "Late Exit": "bg-primary/15 text-primary",
};

function StatusPill({ status }: { status: string }) {
  const cls = STATUS_COLORS[status] ?? "bg-muted text-muted-foreground";
  return (
    <span
      className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${cls}`}
    >
      {status}
    </span>
  );
}

function getDefaultDates() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();
  return {
    from: `${year}-${month}-01`,
    to: `${year}-${month}-${String(lastDay).padStart(2, "0")}`,
  };
}

export default function MyAttendancePage({ session }: Props) {
  const { data: rawRecords = [], isLoading } = useMyAttendance(session.mobile);
  const records = rawRecords as AttendanceRecordExt[];

  const defaults = useMemo(() => getDefaultDates(), []);
  const [fromDate, setFromDate] = useState(defaults.from);
  const [toDate, setToDate] = useState(defaults.to);

  const filtered = useMemo(() => {
    return records.filter((r) => {
      if (fromDate && r.date < fromDate) return false;
      if (toDate && r.date > toDate) return false;
      return true;
    });
  }, [records, fromDate, toDate]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      if (b.date !== a.date) return b.date.localeCompare(a.date);
      const ta = a.entryTimestamp > 0n ? a.entryTimestamp : a.exitTimestamp;
      const tb = b.entryTimestamp > 0n ? b.entryTimestamp : b.exitTimestamp;
      return Number(tb - ta);
    });
  }, [filtered]);

  function resetToCurrentMonth() {
    const d = getDefaultDates();
    setFromDate(d.from);
    setToDate(d.to);
  }

  return (
    <div className="p-4 flex flex-col gap-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-heading font-bold text-foreground">
            My Attendance
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">{session.name}</p>
        </div>
        <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-semibold">
          {sorted.length} Records
        </span>
      </div>

      {/* Date Filter */}
      <div className="bg-card rounded-2xl border border-border shadow-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">
            Filter by Date
          </span>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label
              htmlFor="att-from-date"
              className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1 block"
            >
              From
            </label>
            <Input
              id="att-from-date"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-9 text-sm rounded-xl"
              data-ocid="my-attendance.from_date"
            />
          </div>
          <div className="flex-1">
            <label
              htmlFor="att-to-date"
              className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1 block"
            >
              To
            </label>
            <Input
              id="att-to-date"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-9 text-sm rounded-xl"
              data-ocid="my-attendance.to_date"
            />
          </div>
          <div className="flex items-end">
            <Button
              variant="outline"
              size="sm"
              onClick={resetToCurrentMonth}
              className="h-9 rounded-xl text-xs font-semibold whitespace-nowrap"
              data-ocid="my-attendance.reset_month"
            >
              This Month
            </Button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-card rounded-2xl border border-border shadow-card">
        <div className="px-4 pt-4 pb-3 border-b border-border flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">
            Attendance History
          </h2>
        </div>
        {isLoading ? (
          <div
            className="p-4 flex flex-col gap-2"
            data-ocid="my-attendance.loading_state"
          >
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        ) : sorted.length === 0 ? (
          <div
            className="p-10 text-center"
            data-ocid="my-attendance.empty_state"
          >
            <Clock className="h-8 w-8 mx-auto mb-2 text-muted-foreground/30" />
            <p className="text-sm text-muted-foreground">
              No records found for selected range
            </p>
          </div>
        ) : (
          <div className="max-h-[520px] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="text-xs font-semibold">Date</TableHead>
                  <TableHead className="text-xs font-semibold">Type</TableHead>
                  <TableHead className="text-xs font-semibold">
                    Status
                  </TableHead>
                  <TableHead className="text-xs font-semibold">Entry</TableHead>
                  <TableHead className="text-xs font-semibold">Exit</TableHead>
                  <TableHead className="text-xs font-semibold">
                    Location
                  </TableHead>
                  <TableHead className="text-xs font-semibold">
                    EXP Hr
                  </TableHead>
                  <TableHead className="text-xs font-semibold">
                    ACT Hr
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map((r, idx) => {
                  const isExit = r.logType === "Exit" || r.logType === "exit";
                  const expHour = r.expHour || "-";
                  const actHour = r.actHour || "-";
                  return (
                    <TableRow
                      key={String(r.id)}
                      data-ocid={`my-attendance.item.${idx + 1}`}
                      className="hover:bg-muted/20 transition-colors"
                    >
                      <TableCell className="text-xs py-2.5 font-mono text-muted-foreground">
                        {r.date}
                      </TableCell>
                      <TableCell className="text-xs py-2.5">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            !isExit
                              ? "bg-primary/12 text-primary"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {isExit ? "OUT" : "IN"}
                        </span>
                      </TableCell>
                      <TableCell className="py-2.5">
                        <StatusPill status={r.status} />
                      </TableCell>
                      <TableCell className="text-xs py-2.5 font-mono text-muted-foreground">
                        {formatTimestamp(r.entryTimestamp)}
                      </TableCell>
                      <TableCell className="text-xs py-2.5 font-mono text-muted-foreground">
                        {formatTimestamp(r.exitTimestamp)}
                      </TableCell>
                      <TableCell className="text-xs py-2.5">
                        <span className="px-2 py-0.5 bg-muted rounded-full text-[10px] text-muted-foreground font-medium">
                          {r.workLocation || "-"}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs py-2.5 font-mono text-muted-foreground">
                        {expHour}
                      </TableCell>
                      <TableCell className="text-xs py-2.5 font-mono text-muted-foreground">
                        {actHour}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
