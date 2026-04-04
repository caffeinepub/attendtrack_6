import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Calendar,
  CheckCircle2,
  Clock,
  RefreshCw,
  UserCheck,
  UserMinus,
  Users,
} from "lucide-react";

import type { AttendanceRecord } from "../backend";
import { useTodayAttendance } from "../hooks/useQueries";
import { formatTimestamp, todayDateString } from "../types";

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
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${cls}`}
    >
      {status}
    </span>
  );
}

export default function DashboardPage() {
  const today = todayDateString();
  const {
    data: rawRecords = [],
    isLoading,
    refetch,
    isFetching,
  } = useTodayAttendance(today);

  const records = rawRecords as AttendanceRecordExt[];

  const entryCount = records.filter(
    (r) => r.logType === "Entry" || r.logType === "entry",
  ).length;
  const presentCount = records.filter((r) =>
    [
      "Present - OT",
      "Present - LA",
      "Present - ED",
      "Present - HD",
      "Present",
      "On Time",
      "Early Entry",
      "Half Day",
    ].includes(r.status),
  ).length;
  const weekOffCount = records.filter((r) => r.status === "Week Off").length;
  const lateCount = records.filter((r) =>
    ["Present - HD", "Present - LA", "Half Day"].includes(r.status),
  ).length;

  const kpis = [
    {
      label: "Total",
      value: records.length,
      icon: Users,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      label: "Present",
      value: presentCount,
      icon: UserCheck,
      color: "text-success",
      bg: "bg-success/10",
    },
    {
      label: "Entries",
      value: entryCount,
      icon: CheckCircle2,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      label: "Late",
      value: lateCount,
      icon: Clock,
      color: "text-warning",
      bg: "bg-warning/10",
    },
    {
      label: "Week Off",
      value: weekOffCount,
      icon: Calendar,
      color: "text-muted-foreground",
      bg: "bg-muted",
    },
  ];

  return (
    <div className="p-4 flex flex-col gap-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-heading font-bold text-foreground">
            Overview
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Real-time attendance for {today}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="rounded-xl h-9 text-xs"
          data-ocid="dashboard.refresh.button"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 mr-1.5 ${isFetching ? "animate-spin" : ""}`}
          />
          Refresh
        </Button>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-5 gap-2">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-card rounded-xl border border-border shadow-card p-2.5 flex flex-col items-center gap-1"
          >
            <div
              className={`w-7 h-7 rounded-lg ${kpi.bg} flex items-center justify-center`}
            >
              <kpi.icon className={`h-3.5 w-3.5 ${kpi.color}`} />
            </div>
            {isLoading ? (
              <Skeleton className="h-5 w-6" />
            ) : (
              <span className="text-base font-bold text-foreground leading-none">
                {kpi.value}
              </span>
            )}
            <span className="text-[9px] font-medium text-muted-foreground uppercase tracking-wide leading-none">
              {kpi.label}
            </span>
          </div>
        ))}
      </div>

      {/* Records table */}
      <div className="bg-card rounded-2xl border border-border shadow-card">
        <div className="px-4 pt-4 pb-3 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground">
            Today's Records
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {records.length} entries logged
          </p>
        </div>
        {isLoading ? (
          <div
            className="p-4 flex flex-col gap-2"
            data-ocid="dashboard.loading_state"
          >
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        ) : records.length === 0 ? (
          <div className="p-10 text-center" data-ocid="dashboard.empty_state">
            <UserMinus className="h-8 w-8 mx-auto mb-2 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              No attendance records for today
            </p>
          </div>
        ) : (
          <div className="max-h-[440px] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="text-xs font-semibold">Name</TableHead>
                  <TableHead className="text-xs font-semibold">Type</TableHead>
                  <TableHead className="text-xs font-semibold">
                    Status
                  </TableHead>
                  <TableHead className="text-xs font-semibold">Entry</TableHead>
                  <TableHead className="text-xs font-semibold">Exit</TableHead>
                  <TableHead className="text-xs font-semibold">
                    Work Location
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
                {records.map((r, idx) => {
                  const isExit = r.logType === "Exit" || r.logType === "exit";
                  const expHour = r.expHour || "-";
                  const actHour = r.actHour || "-";
                  return (
                    <TableRow
                      key={String(r.id)}
                      data-ocid={`dashboard.item.${idx + 1}`}
                      className="hover:bg-muted/20 transition-colors"
                    >
                      <TableCell className="text-xs font-semibold py-2.5">
                        {r.name}
                      </TableCell>
                      <TableCell className="text-xs py-2.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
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
