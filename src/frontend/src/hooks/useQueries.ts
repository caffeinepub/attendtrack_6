import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AttendanceInput } from "../backend";
import { useActor } from "./useActor";

export function useAllEmployees() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["employees"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllEmployees();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useEmployeeByMobile(mobile: string) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["employee", mobile],
    queryFn: async () => {
      if (!actor || !mobile) return null;
      const result = await actor.getEmployeeByMobile(mobile);
      // ICP Candid optional ?Employee is returned as [Employee] | [] in JS,
      // even though backend.d.ts declares it as Employee | null.
      // Unwrap the array format to get the actual Employee object.
      if (Array.isArray(result)) return (result as any[])[0] ?? null;
      return result;
    },
    enabled: !!actor && !isFetching && !!mobile,
  });
}

export function useTodayAttendance(date: string) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["attendance", "today", date],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getTodayAttendance(date);
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30000,
  });
}

export function useMyAttendance(mobile: string) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["attendance", "my", mobile],
    queryFn: async () => {
      if (!actor || !mobile) return [];
      return actor.getAttendanceByMobile(mobile);
    },
    enabled: !!actor && !isFetching && !!mobile,
  });
}

export function useAllAttendance() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["attendance", "all"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllAttendance();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useOfficeLocation() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["officeLocation"],
    queryFn: async () => {
      if (!actor) return { lat: 0, lng: 0 };
      return actor.getOfficeLocation();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGeofenceRadius() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["geofenceRadius"],
    queryFn: async () => {
      if (!actor) return 100n;
      return actor.getGeofenceRadius();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAdminPin() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["adminPin"],
    queryFn: async () => {
      if (!actor) return "0000";
      return actor.getAdminPin();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAppsScriptUrl() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["appsScriptUrl"],
    queryFn: async () => {
      if (!actor) return "";
      return actor.getAppsScriptUrl();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddAttendance() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: AttendanceInput) => {
      if (!actor) throw new Error("Backend not ready");
      return actor.addAttendance(input);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance"] });
    },
  });
}

export function useAddEmployee() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      name,
      mobile,
      shiftStart,
      shiftEnd,
    }: {
      name: string;
      mobile: string;
      shiftStart: string;
      shiftEnd: string;
    }) => {
      if (!actor) throw new Error("Backend not ready");
      return actor.addEmployee(name, mobile, shiftStart, shiftEnd);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
    },
  });
}

export function useUpdateEmployee() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      mobile,
      name,
      shiftStart,
      shiftEnd,
    }: {
      mobile: string;
      name: string;
      shiftStart: string;
      shiftEnd: string;
    }) => {
      if (!actor) throw new Error("Backend not ready");
      return actor.updateEmployee(mobile, name, shiftStart, shiftEnd);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
    },
  });
}

export function useDeleteEmployee() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (mobile: string) => {
      if (!actor) throw new Error("Backend not ready");
      return actor.deleteEmployee(mobile);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
    },
  });
}

export function useSetOfficeLocation() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ lat, lng }: { lat: number; lng: number }) => {
      if (!actor) throw new Error("Backend not ready");
      return actor.setOfficeLocation(lat, lng);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["officeLocation"] });
    },
  });
}

export function useSetGeofenceRadius() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (radius: bigint) => {
      if (!actor) throw new Error("Backend not ready");
      return actor.setGeofenceRadius(radius);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["geofenceRadius"] });
    },
  });
}

export function useSetAppsScriptUrl() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (url: string) => {
      if (!actor) throw new Error("Backend not ready");
      return actor.setAppsScriptUrl(url);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["appsScriptUrl"] });
    },
  });
}

export function useSetAdminPin() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (pin: string) => {
      if (!actor) throw new Error("Backend not ready");
      return actor.setAdminPin(pin);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["adminPin"] });
    },
  });
}

export function useDeleteAttendance() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Backend not ready");
      return actor.deleteAttendance(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance"] });
    },
  });
}

export function useUpdateAttendanceRecord() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      id: bigint;
      name: string;
      mobile: string;
      date: string;
      logType: string;
      status: string;
      entryTimestamp: bigint;
      exitTimestamp: bigint;
      workLocation: string;
      geoLocation: string;
    }) => {
      if (!actor) throw new Error("Backend not ready");
      return actor.updateAttendanceRecord(
        data.id,
        data.name,
        data.mobile,
        data.date,
        data.logType,
        data.status,
        data.entryTimestamp,
        data.exitTimestamp,
        data.workLocation,
        data.geoLocation,
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance"] });
    },
  });
}
