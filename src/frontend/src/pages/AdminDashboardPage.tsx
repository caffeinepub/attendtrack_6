import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  Download,
  Filter,
  Loader2,
  Pencil,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { AttendanceRecord } from "../backend";
import {
  useAllAttendance,
  useAllEmployees,
  useDeleteAttendance,
  useUpdateAttendanceRecord,
} from "../hooks/useQueries";
import { exportToCSV, formatTimestamp, todayDateString } from "../types";

const STATUS_COLORS: Record<string, string> = {
  "On Time": "bg-success/15 text-success",
  "Early Entry": "bg-primary/15 text-primary",
  "Half Day": "bg-warning/20 text-warning-foreground",
  "Early Exit": "bg-warning/20 text-warning-foreground",
  "On Time Exit": "bg-success/15 text-success",
  "Late Exit": "bg-primary/15 text-primary",
  "Week Off": "bg-muted text-muted-foreground",
  Present: "bg-success/15 text-success",
  Absent: "bg-destructive/15 text-destructive",
};

const STATUS_OPTIONS = [
  "On Time",
  "Early Entry",
  "Half Day",
  "Early Exit",
  "On Time Exit",
  "Late Exit",
  "Week Off",
  "Absent",
];

const LOG_TYPE_OPTIONS = ["entry", "exit"];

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

function tsToDatetimeLocal(ts: bigint): string {
  if (ts === 0n) return "";
  const d = new Date(Number(ts));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function datetimeLocalToTs(val: string): bigint {
  if (!val) return 0n;
  return BigInt(new Date(val).getTime());
}

/** Format minutes to HH:MM */
function minsToHHMM(mins: number): string {
  if (mins <= 0) return "-";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Calculate worked hours from entry/exit timestamps (bigint ms) */
function calcWorkedHour(entryTs: bigint, exitTs: bigint): string {
  if (exitTs === 0n || entryTs === 0n) return "-";
  const diffMs = Number(exitTs - entryTs);
  if (diffMs <= 0) return "-";
  return minsToHHMM(Math.floor(diffMs / 60000));
}

/** Calculate ACT hour from shiftStart/shiftEnd strings ("HH:MM") */
function calcActHour(shiftStart?: string, shiftEnd?: string): string {
  if (!shiftStart || !shiftEnd) return "-";
  const [sh, sm] = shiftStart.split(":").map(Number);
  const [eh, em] = shiftEnd.split(":").map(Number);
  const diff = eh * 60 + em - (sh * 60 + sm);
  return minsToHHMM(diff);
}

interface EditForm {
  name: string;
  mobile: string;
  date: string;
  logType: string;
  status: string;
  entryTimestamp: string;
  exitTimestamp: string;
  workLocation: string;
  geoLocation: string;
}

function recordToForm(r: AttendanceRecord): EditForm {
  return {
    name: r.name,
    mobile: r.mobile,
    date: r.date,
    logType: r.logType,
    status: r.status,
    entryTimestamp: tsToDatetimeLocal(r.entryTimestamp),
    exitTimestamp: tsToDatetimeLocal(r.exitTimestamp),
    workLocation: r.workLocation,
    geoLocation: r.geoLocation,
  };
}

export default function AdminDashboardPage() {
  const {
    data: allRecords = [],
    isLoading,
    refetch,
    isFetching,
  } = useAllAttendance();
  const { data: employees = [] } = useAllEmployees();
  const [filterDate, setFilterDate] = useState(todayDateString());

  // Build mobile -> employee map for shift lookup
  const empMap = useMemo(
    () => new Map(employees.map((e) => [e.mobile, e])),
    [employees],
  );

  // Delete dialog state
  const [deleteTarget, setDeleteTarget] = useState<AttendanceRecord | null>(
    null,
  );
  const deleteMutation = useDeleteAttendance();

  // Edit dialog state
  const [editTarget, setEditTarget] = useState<AttendanceRecord | null>(null);
  const [editForm, setEditForm] = useState<EditForm | null>(null);
  const updateMutation = useUpdateAttendanceRecord();

  const filtered = useMemo(() => {
    const base = filterDate
      ? allRecords.filter((r) => r.date === filterDate)
      : allRecords;
    return [...base].sort((a, b) => {
      if (b.date !== a.date) return b.date.localeCompare(a.date);
      const ta = a.entryTimestamp > 0n ? a.entryTimestamp : a.exitTimestamp;
      const tb = b.entryTimestamp > 0n ? b.entryTimestamp : b.exitTimestamp;
      return Number(tb - ta);
    });
  }, [allRecords, filterDate]);

  function handleExportCSV() {
    const headers = [
      "Name",
      "Mobile",
      "Date",
      "Log Type",
      "Status",
      "Entry Time",
      "Exit Time",
      "Work Location",
      "Geo Location",
      "Location Type",
      "ACT Hour",
      "Worked Hour",
    ];
    const rows = filtered.map((r) => {
      const isExit = r.logType === "Exit" || r.logType === "exit";
      const emp = empMap.get(r.mobile);
      return [
        r.name,
        r.mobile,
        r.date,
        r.logType,
        r.status,
        formatTimestamp(r.entryTimestamp),
        formatTimestamp(r.exitTimestamp),
        r.workLocation,
        r.geoLocation,
        r.locationType,
        isExit ? calcActHour(emp?.shiftStart, emp?.shiftEnd) : "-",
        isExit ? calcWorkedHour(r.entryTimestamp, r.exitTimestamp) : "-",
      ];
    });
    exportToCSV(`attendance-${filterDate || "all"}.csv`, headers, rows);
  }

  function openEdit(r: AttendanceRecord) {
    setEditTarget(r);
    setEditForm(recordToForm(r));
  }

  function closeEdit() {
    setEditTarget(null);
    setEditForm(null);
  }

  async function handleEditSubmit() {
    if (!editTarget || !editForm) return;
    await updateMutation.mutateAsync({
      id: editTarget.id,
      name: editForm.name,
      mobile: editForm.mobile,
      date: editForm.date,
      logType: editForm.logType,
      status: editForm.status,
      entryTimestamp: datetimeLocalToTs(editForm.entryTimestamp),
      exitTimestamp: datetimeLocalToTs(editForm.exitTimestamp),
      workLocation: editForm.workLocation,
      geoLocation: editForm.geoLocation,
    });
    closeEdit();
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    await deleteMutation.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  }

  const fieldCls = "h-8 text-xs rounded-lg";

  return (
    <div className="p-4 flex flex-col gap-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-heading font-bold text-foreground">
            All Records
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {filtered.length} records
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="rounded-xl h-9 w-9 p-0"
            data-ocid="admin-dashboard.refresh.button"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
            />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={filtered.length === 0}
            className="rounded-xl h-9 text-xs"
            data-ocid="admin-dashboard.export.button"
          >
            <Download className="h-3.5 w-3.5 mr-1.5" />
            CSV
          </Button>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-card rounded-xl border border-border shadow-xs p-3 flex items-center gap-2">
        <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
        <Input
          type="date"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
          className="h-8 text-sm flex-1 max-w-[180px] rounded-lg"
          data-ocid="admin-dashboard.date-filter.input"
        />
        {filterDate && (
          <button
            type="button"
            className="text-xs text-muted-foreground hover:text-foreground transition-colors font-medium"
            onClick={() => setFilterDate("")}
            data-ocid="admin-dashboard.clear-filter.button"
          >
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
        <div className="px-4 pt-4 pb-3 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground">
            Attendance Records
          </h2>
        </div>
        {isLoading ? (
          <div
            className="p-4 flex flex-col gap-2"
            data-ocid="admin-dashboard.loading_state"
          >
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        ) : filtered.length === 0 ? (
          <div
            className="p-10 text-center"
            data-ocid="admin-dashboard.empty_state"
          >
            <p className="text-sm text-muted-foreground">
              No records for the selected date
            </p>
          </div>
        ) : (
          <ScrollArea className="max-h-[520px]">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead className="text-xs font-semibold">
                      Name
                    </TableHead>
                    <TableHead className="text-xs font-semibold">
                      Mobile
                    </TableHead>
                    <TableHead className="text-xs font-semibold">
                      Date
                    </TableHead>
                    <TableHead className="text-xs font-semibold">
                      Type
                    </TableHead>
                    <TableHead className="text-xs font-semibold">
                      Status
                    </TableHead>
                    <TableHead className="text-xs font-semibold">
                      Entry
                    </TableHead>
                    <TableHead className="text-xs font-semibold">
                      Exit
                    </TableHead>
                    <TableHead className="text-xs font-semibold">
                      Location
                    </TableHead>
                    <TableHead className="text-xs font-semibold">Geo</TableHead>
                    <TableHead className="text-xs font-semibold">
                      ACT Hr
                    </TableHead>
                    <TableHead className="text-xs font-semibold">
                      Worked Hr
                    </TableHead>
                    <TableHead className="text-xs font-semibold text-center">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((r, idx) => {
                    const isExit = r.logType === "Exit" || r.logType === "exit";
                    const emp = empMap.get(r.mobile);
                    const actHour = isExit
                      ? calcActHour(emp?.shiftStart, emp?.shiftEnd)
                      : "-";
                    const workedHour = isExit
                      ? calcWorkedHour(r.entryTimestamp, r.exitTimestamp)
                      : "-";
                    return (
                      <TableRow
                        key={String(r.id)}
                        data-ocid={`admin-dashboard.item.${idx + 1}`}
                        className="hover:bg-muted/20 transition-colors"
                      >
                        <TableCell className="text-xs font-semibold py-2.5">
                          {r.name}
                        </TableCell>
                        <TableCell className="text-xs py-2.5 font-mono text-muted-foreground">
                          {r.mobile}
                        </TableCell>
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
                        <TableCell
                          className="text-xs py-2.5 max-w-[100px] truncate text-muted-foreground"
                          title={r.geoLocation}
                        >
                          {r.geoLocation || "-"}
                        </TableCell>
                        <TableCell className="text-xs py-2.5 font-mono text-muted-foreground">
                          {actHour}
                        </TableCell>
                        <TableCell className="text-xs py-2.5 font-mono text-muted-foreground">
                          {workedHour}
                        </TableCell>
                        <TableCell className="py-2.5">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-primary hover:text-primary hover:bg-primary/10 rounded-lg"
                              onClick={() => openEdit(r)}
                              data-ocid={`admin-dashboard.edit_button.${idx + 1}`}
                              title="Edit record"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-destructive hover:text-destructive hover:bg-destructive/10 rounded-lg"
                              onClick={() => setDeleteTarget(r)}
                              data-ocid={`admin-dashboard.delete_button.${idx + 1}`}
                              title="Delete record"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </ScrollArea>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent data-ocid="admin-dashboard.dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this record?</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to permanently delete the attendance record for{" "}
              <span className="font-semibold text-foreground">
                {deleteTarget?.name}
              </span>{" "}
              on{" "}
              <span className="font-semibold text-foreground">
                {deleteTarget?.date}
              </span>
              . This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={deleteMutation.isPending}
              data-ocid="admin-dashboard.cancel_button"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-ocid="admin-dashboard.confirm_button"
            >
              {deleteMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1" />
              ) : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit Record Dialog */}
      <Dialog
        open={!!editTarget}
        onOpenChange={(open) => {
          if (!open) closeEdit();
        }}
      >
        <DialogContent
          className="max-w-lg rounded-2xl"
          data-ocid="admin-dashboard.modal"
        >
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">
              Edit Attendance Record
            </DialogTitle>
          </DialogHeader>

          {editForm && (
            <div className="grid grid-cols-2 gap-3 py-2">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-medium">Name</Label>
                <Input
                  className={fieldCls}
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm((f) => (f ? { ...f, name: e.target.value } : f))
                  }
                  data-ocid="admin-dashboard.input"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-medium">Mobile</Label>
                <Input
                  className={fieldCls}
                  value={editForm.mobile}
                  onChange={(e) =>
                    setEditForm((f) =>
                      f ? { ...f, mobile: e.target.value } : f,
                    )
                  }
                  data-ocid="admin-dashboard.input"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-medium">Date</Label>
                <Input
                  type="date"
                  className={fieldCls}
                  value={editForm.date}
                  onChange={(e) =>
                    setEditForm((f) => (f ? { ...f, date: e.target.value } : f))
                  }
                  data-ocid="admin-dashboard.input"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-medium">Log Type</Label>
                <Select
                  value={editForm.logType}
                  onValueChange={(v) =>
                    setEditForm((f) => (f ? { ...f, logType: v } : f))
                  }
                >
                  <SelectTrigger
                    className={fieldCls}
                    data-ocid="admin-dashboard.select"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LOG_TYPE_OPTIONS.map((o) => (
                      <SelectItem key={o} value={o} className="text-xs">
                        {o === "entry" ? "Entry (IN)" : "Exit (OUT)"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5 col-span-2">
                <Label className="text-xs font-medium">Status</Label>
                <Select
                  value={editForm.status}
                  onValueChange={(v) =>
                    setEditForm((f) => (f ? { ...f, status: v } : f))
                  }
                >
                  <SelectTrigger
                    className={fieldCls}
                    data-ocid="admin-dashboard.select"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((o) => (
                      <SelectItem key={o} value={o} className="text-xs">
                        {o}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-medium">Entry Time</Label>
                <Input
                  type="datetime-local"
                  className={fieldCls}
                  value={editForm.entryTimestamp}
                  onChange={(e) =>
                    setEditForm((f) =>
                      f ? { ...f, entryTimestamp: e.target.value } : f,
                    )
                  }
                  data-ocid="admin-dashboard.input"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-medium">Exit Time</Label>
                <Input
                  type="datetime-local"
                  className={fieldCls}
                  value={editForm.exitTimestamp}
                  onChange={(e) =>
                    setEditForm((f) =>
                      f ? { ...f, exitTimestamp: e.target.value } : f,
                    )
                  }
                  data-ocid="admin-dashboard.input"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-medium">Work Location</Label>
                <Input
                  className={fieldCls}
                  value={editForm.workLocation}
                  onChange={(e) =>
                    setEditForm((f) =>
                      f ? { ...f, workLocation: e.target.value } : f,
                    )
                  }
                  data-ocid="admin-dashboard.input"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-medium">Geo Location</Label>
                <Input
                  className={fieldCls}
                  value={editForm.geoLocation}
                  onChange={(e) =>
                    setEditForm((f) =>
                      f ? { ...f, geoLocation: e.target.value } : f,
                    )
                  }
                  data-ocid="admin-dashboard.input"
                />
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              onClick={closeEdit}
              disabled={updateMutation.isPending}
              className="rounded-xl text-xs"
              data-ocid="admin-dashboard.cancel_button"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleEditSubmit}
              disabled={updateMutation.isPending}
              className="rounded-xl text-xs"
              data-ocid="admin-dashboard.save_button"
            >
              {updateMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
              ) : null}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
