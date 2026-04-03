import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Check,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  Navigation,
  Pencil,
  Plus,
  Save,
  Settings,
  Trash2,
  Users,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Employee } from "../backend";
import {
  useAddEmployee,
  useAdminPin,
  useAllEmployees,
  useAppsScriptUrl,
  useDeleteEmployee,
  useGeofenceRadius,
  useOfficeLocation,
  useSetAdminPin,
  useSetAppsScriptUrl,
  useSetGeofenceRadius,
  useSetOfficeLocation,
  useUpdateEmployee,
} from "../hooks/useQueries";

export default function AdminConsolePage() {
  return (
    <div className="p-4 animate-fade-in">
      <h1 className="text-xl font-heading font-bold text-foreground mb-4">
        Admin Console
      </h1>
      <Tabs defaultValue="employees">
        <TabsList
          className="w-full grid grid-cols-2 mb-4 rounded-xl h-10"
          data-ocid="admin-console.tab"
        >
          <TabsTrigger
            value="employees"
            className="rounded-lg text-xs font-semibold"
            data-ocid="admin-console.employees.tab"
          >
            <Users className="h-3.5 w-3.5 mr-1.5" />
            Employees
          </TabsTrigger>
          <TabsTrigger
            value="settings"
            className="rounded-lg text-xs font-semibold"
            data-ocid="admin-console.settings.tab"
          >
            <Settings className="h-3.5 w-3.5 mr-1.5" />
            Settings
          </TabsTrigger>
        </TabsList>
        <TabsContent value="employees">
          <EmployeesTab />
        </TabsContent>
        <TabsContent value="settings">
          <SettingsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmployeesTab() {
  const { data: employees = [], isLoading } = useAllEmployees();
  const addEmployee = useAddEmployee();
  const deleteEmployee = useDeleteEmployee();

  const [newName, setNewName] = useState("");
  const [newMobile, setNewMobile] = useState("");
  const [newShiftStart, setNewShiftStart] = useState("10:30");
  const [newShiftEnd, setNewShiftEnd] = useState("20:00");
  const [editEmp, setEditEmp] = useState<Employee | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newMobile.trim()) {
      toast.error("Name and mobile are required");
      return;
    }
    try {
      const ok = await addEmployee.mutateAsync({
        name: newName.trim(),
        mobile: newMobile.trim(),
        shiftStart: newShiftStart,
        shiftEnd: newShiftEnd,
      });
      if (ok) {
        toast.success("Employee added");
        setNewName("");
        setNewMobile("");
        setNewShiftStart("10:30");
        setNewShiftEnd("20:00");
      } else {
        toast.error("Failed to add (mobile may already exist)");
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to add employee",
      );
    }
  }

  async function handleDelete(mobile: string) {
    try {
      await deleteEmployee.mutateAsync(mobile);
      toast.success("Employee deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Add form */}
      <div className="bg-card rounded-2xl border border-border shadow-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center">
            <Plus className="h-3.5 w-3.5 text-primary" />
          </div>
          <h2 className="text-sm font-semibold text-foreground">
            Add Employee
          </h2>
        </div>
        <form onSubmit={handleAdd} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs font-medium mb-1 block">Name</Label>
              <Input
                placeholder="Full name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="h-9 rounded-xl"
                data-ocid="admin-console.employee.name.input"
              />
            </div>
            <div>
              <Label className="text-xs font-medium mb-1 block">Mobile</Label>
              <Input
                placeholder="10-digit"
                value={newMobile}
                onChange={(e) => setNewMobile(e.target.value)}
                className="h-9 rounded-xl"
                data-ocid="admin-console.employee.mobile.input"
              />
            </div>
            <div>
              <Label className="text-xs font-medium mb-1 block">
                Shift Start
              </Label>
              <Input
                type="time"
                value={newShiftStart}
                onChange={(e) => setNewShiftStart(e.target.value)}
                className="h-9 rounded-xl"
                data-ocid="admin-console.employee.shift-start.input"
              />
            </div>
            <div>
              <Label className="text-xs font-medium mb-1 block">
                Shift End
              </Label>
              <Input
                type="time"
                value={newShiftEnd}
                onChange={(e) => setNewShiftEnd(e.target.value)}
                className="h-9 rounded-xl"
                data-ocid="admin-console.employee.shift-end.input"
              />
            </div>
          </div>
          <Button
            type="submit"
            size="sm"
            disabled={addEmployee.isPending}
            className="rounded-xl"
            data-ocid="admin-console.employee.add.primary_button"
          >
            {addEmployee.isPending ? (
              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5 mr-1.5" />
            )}
            Add Employee
          </Button>
        </form>
      </div>

      {/* Employee list */}
      <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
        <div className="px-4 pt-4 pb-3 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground">
            Employees ({employees.length})
          </h2>
        </div>
        {isLoading ? (
          <div
            className="p-4 flex flex-col gap-2"
            data-ocid="admin-console.loading_state"
          >
            <Skeleton className="h-12 rounded-xl" />
            <Skeleton className="h-12 rounded-xl" />
          </div>
        ) : employees.length === 0 ? (
          <div
            className="p-8 text-center text-sm text-muted-foreground"
            data-ocid="admin-console.empty_state"
          >
            No employees registered yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="text-xs font-semibold">Name</TableHead>
                  <TableHead className="text-xs font-semibold">
                    Mobile
                  </TableHead>
                  <TableHead className="text-xs font-semibold">Shift</TableHead>
                  <TableHead className="text-xs font-semibold">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.map((emp, idx) => (
                  <TableRow
                    key={emp.mobile}
                    data-ocid={`admin-console.employee.item.${idx + 1}`}
                    className="hover:bg-muted/20 transition-colors"
                  >
                    <TableCell className="text-xs font-semibold py-2.5">
                      {emp.name}
                    </TableCell>
                    <TableCell className="text-xs py-2.5 font-mono text-muted-foreground">
                      {emp.mobile}
                    </TableCell>
                    <TableCell className="text-xs py-2.5 text-muted-foreground">
                      {emp.shiftStart} – {emp.shiftEnd}
                    </TableCell>
                    <TableCell className="py-2.5">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setEditEmp(emp)}
                          className="w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                          data-ocid={`admin-console.employee.edit_button.${idx + 1}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <button
                              type="button"
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                              data-ocid={`admin-console.employee.delete_button.${idx + 1}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </AlertDialogTrigger>
                          <AlertDialogContent data-ocid="admin-console.employee.delete.dialog">
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Delete Employee
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                Delete <strong>{emp.name}</strong> ({emp.mobile}
                                )? This cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel data-ocid="admin-console.employee.delete.cancel_button">
                                Cancel
                              </AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(emp.mobile)}
                                className="bg-destructive hover:bg-destructive/90"
                                data-ocid="admin-console.employee.delete.confirm_button"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {editEmp && (
        <EditEmployeeDialog
          employee={editEmp}
          onClose={() => setEditEmp(null)}
        />
      )}
    </div>
  );
}

function EditEmployeeDialog({
  employee,
  onClose,
}: { employee: Employee; onClose: () => void }) {
  const updateEmployee = useUpdateEmployee();
  const [name, setName] = useState(employee.name);
  const [shiftStart, setShiftStart] = useState(employee.shiftStart);
  const [shiftEnd, setShiftEnd] = useState(employee.shiftEnd);

  async function handleSave() {
    if (!name.trim()) {
      toast.error("Name is required");
      return;
    }
    try {
      await updateEmployee.mutateAsync({
        mobile: employee.mobile,
        name: name.trim(),
        shiftStart,
        shiftEnd,
      });
      toast.success("Employee updated");
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent data-ocid="admin-console.employee.edit.dialog">
        <DialogHeader>
          <DialogTitle>Edit Employee</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-3 py-2">
          <div>
            <Label className="text-xs mb-1 block">Mobile (readonly)</Label>
            <Input
              value={employee.mobile}
              disabled
              className="bg-muted rounded-xl"
            />
          </div>
          <div>
            <Label className="text-xs mb-1 block">Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-xl"
              data-ocid="admin-console.employee.edit.name.input"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs mb-1 block">Shift Start</Label>
              <Input
                type="time"
                value={shiftStart}
                onChange={(e) => setShiftStart(e.target.value)}
                className="rounded-xl"
                data-ocid="admin-console.employee.edit.shift-start.input"
              />
            </div>
            <div>
              <Label className="text-xs mb-1 block">Shift End</Label>
              <Input
                type="time"
                value={shiftEnd}
                onChange={(e) => setShiftEnd(e.target.value)}
                className="rounded-xl"
                data-ocid="admin-console.employee.edit.shift-end.input"
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl"
              data-ocid="admin-console.employee.edit.cancel_button"
            >
              Cancel
            </Button>
          </DialogClose>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={updateEmployee.isPending}
            className="rounded-xl"
            data-ocid="admin-console.employee.edit.save_button"
          >
            {updateEmployee.isPending ? (
              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5 mr-1.5" />
            )}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SettingCard({
  title,
  icon,
  children,
}: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-card rounded-2xl border border-border shadow-card p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center">
          {icon}
        </div>
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function SettingsTab() {
  const { data: officeLocation } = useOfficeLocation();
  const { data: geofenceRadius } = useGeofenceRadius();
  const { data: appsScriptUrl = "" } = useAppsScriptUrl();
  const { data: adminPin = "0000" } = useAdminPin();

  const setOfficeLocation = useSetOfficeLocation();
  const setGeofenceRadius = useSetGeofenceRadius();
  const setAppsScriptUrl = useSetAppsScriptUrl();
  const setAdminPin = useSetAdminPin();

  const [lat, setLat] = useState(String(officeLocation?.lat ?? ""));
  const [lng, setLng] = useState(String(officeLocation?.lng ?? ""));
  const [radius, setRadius] = useState(String(geofenceRadius ?? "100"));
  const [scriptUrl, setScriptUrl] = useState(appsScriptUrl);
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);

  function handleUseMyLocation() {
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(String(pos.coords.latitude));
        setLng(String(pos.coords.longitude));
        setGpsLoading(false);
        toast.success("Location filled from GPS");
      },
      () => {
        toast.error("Could not get GPS location");
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function handleSetOffice() {
    const latNum = Number.parseFloat(lat);
    const lngNum = Number.parseFloat(lng);
    if (Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      toast.error("Invalid coordinates");
      return;
    }
    try {
      await setOfficeLocation.mutateAsync({ lat: latNum, lng: lngNum });
      toast.success("Office location saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    }
  }

  async function handleSetRadius() {
    const r = Number.parseInt(radius);
    if (Number.isNaN(r) || r < 0) {
      toast.error("Invalid radius");
      return;
    }
    try {
      await setGeofenceRadius.mutateAsync(BigInt(r));
      toast.success("Geofence radius saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    }
  }

  async function handleSetScriptUrl() {
    try {
      await setAppsScriptUrl.mutateAsync(scriptUrl);
      toast.success("Apps Script URL saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    }
  }

  async function handleChangePin() {
    if (newPin.length !== 4 || !/^\d{4}$/.test(newPin)) {
      toast.error("PIN must be exactly 4 digits");
      return;
    }
    if (newPin !== confirmPin) {
      toast.error("PINs do not match");
      return;
    }
    try {
      await setAdminPin.mutateAsync(newPin);
      toast.success("Admin PIN updated");
      setNewPin("");
      setConfirmPin("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update PIN");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <SettingCard
        title="Office Location"
        icon={<MapPin className="h-3.5 w-3.5 text-primary" />}
      >
        <div className="grid grid-cols-2 gap-2 mb-2">
          <div>
            <Label className="text-xs mb-1 block">Latitude</Label>
            <Input
              type="number"
              step="any"
              placeholder="12.9716"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              className="h-9 rounded-xl"
              data-ocid="admin-console.settings.lat.input"
            />
          </div>
          <div>
            <Label className="text-xs mb-1 block">Longitude</Label>
            <Input
              type="number"
              step="any"
              placeholder="77.5946"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              className="h-9 rounded-xl"
              data-ocid="admin-console.settings.lng.input"
            />
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleUseMyLocation}
            disabled={gpsLoading}
            className="flex-1 rounded-xl"
            data-ocid="admin-console.settings.use-location.button"
          >
            {gpsLoading ? (
              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
            ) : (
              <Navigation className="h-3.5 w-3.5 mr-1.5" />
            )}
            Use GPS
          </Button>
          <Button
            size="sm"
            onClick={handleSetOffice}
            disabled={setOfficeLocation.isPending}
            className="flex-1 rounded-xl"
            data-ocid="admin-console.settings.set-location.primary_button"
          >
            {setOfficeLocation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
            ) : (
              <Check className="h-3.5 w-3.5 mr-1.5" />
            )}
            Save
          </Button>
        </div>
      </SettingCard>

      <SettingCard
        title="Geofence Radius (meters)"
        icon={<MapPin className="h-3.5 w-3.5 text-primary" />}
      >
        <div className="flex gap-2">
          <Input
            type="number"
            min="0"
            value={radius}
            onChange={(e) => setRadius(e.target.value)}
            className="h-9 rounded-xl flex-1"
            placeholder="100"
            data-ocid="admin-console.settings.geofence.input"
          />
          <Button
            size="sm"
            onClick={handleSetRadius}
            disabled={setGeofenceRadius.isPending}
            className="rounded-xl"
            data-ocid="admin-console.settings.geofence.save_button"
          >
            {setGeofenceRadius.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      </SettingCard>

      <SettingCard
        title="Google Apps Script URL"
        icon={<Settings className="h-3.5 w-3.5 text-primary" />}
      >
        <div className="flex gap-2">
          <Input
            type="url"
            placeholder="https://script.google.com/..."
            value={scriptUrl}
            onChange={(e) => setScriptUrl(e.target.value)}
            className="h-9 rounded-xl flex-1"
            data-ocid="admin-console.settings.apps-script.input"
          />
          <Button
            size="sm"
            onClick={handleSetScriptUrl}
            disabled={setAppsScriptUrl.isPending}
            className="rounded-xl"
            data-ocid="admin-console.settings.apps-script.save_button"
          >
            {setAppsScriptUrl.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      </SettingCard>

      <SettingCard
        title="Admin PIN"
        icon={<Settings className="h-3.5 w-3.5 text-primary" />}
      >
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
          <span>Current PIN:</span>
          <span className="font-mono font-semibold text-foreground">
            {showPin ? adminPin : "••••"}
          </span>
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => setShowPin((p) => !p)}
          >
            {showPin ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div>
            <Label className="text-xs mb-1 block">New PIN</Label>
            <Input
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder="••••"
              value={newPin}
              onChange={(e) =>
                setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))
              }
              className="h-9 rounded-xl"
              data-ocid="admin-console.settings.new-pin.input"
            />
          </div>
          <div>
            <Label className="text-xs mb-1 block">Confirm PIN</Label>
            <Input
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder="••••"
              value={confirmPin}
              onChange={(e) =>
                setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4))
              }
              className="h-9 rounded-xl"
              data-ocid="admin-console.settings.confirm-pin.input"
            />
          </div>
        </div>
        <Button
          size="sm"
          onClick={handleChangePin}
          disabled={setAdminPin.isPending}
          className="w-full rounded-xl"
          data-ocid="admin-console.settings.change-pin.primary_button"
        >
          {setAdminPin.isPending ? (
            <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5 mr-1.5" />
          )}
          Update PIN
        </Button>
      </SettingCard>
    </div>
  );
}
