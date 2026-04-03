import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Employee {
    name: string;
    shiftStart: string;
    shiftEnd: string;
    mobile: string;
}
export interface AttendanceRecord {
    id: bigint;
    locationLat: number;
    locationLng: number;
    status: string;
    entryTimestamp: bigint;
    date: string;
    name: string;
    logType: string;
    exitTimestamp: bigint;
    mobile: string;
    locationType: string;
    geoLocation: string;
    workLocation: string;
    expHour: string;
    actHour: string;
}
export interface OfficeLocation {
    lat: number;
    lng: number;
}
export interface AttendanceInput {
    locationLat: number;
    locationLng: number;
    status: string;
    entryTimestamp: bigint;
    date: string;
    name: string;
    logType: string;
    exitTimestamp: bigint;
    mobile: string;
    locationType: string;
    geoLocation: string;
    workLocation: string;
    expHour: string;
    actHour: string;
}
export interface backendInterface {
    addAttendance(input: AttendanceInput): Promise<bigint>;
    addEmployee(name: string, mobile: string, shiftStart: string, shiftEnd: string): Promise<boolean>;
    deleteEmployee(mobile: string): Promise<boolean>;
    deleteAttendance(id: bigint): Promise<boolean>;
    getAdminPin(): Promise<string>;
    getAllAttendance(): Promise<Array<AttendanceRecord>>;
    getAllEmployees(): Promise<Array<Employee>>;
    getAppsScriptUrl(): Promise<string>;
    getAttendanceByMobile(mobile: string): Promise<Array<AttendanceRecord>>;
    getEmployeeByMobile(mobile: string): Promise<Employee | null>;
    getGeofenceRadius(): Promise<bigint>;
    getOfficeLocation(): Promise<OfficeLocation>;
    getTodayAttendance(date: string): Promise<Array<AttendanceRecord>>;
    setAdminPin(pin: string): Promise<void>;
    setAppsScriptUrl(url: string): Promise<void>;
    setGeofenceRadius(radius: bigint): Promise<void>;
    setOfficeLocation(lat: number, lng: number): Promise<void>;
    updateAttendance(id: bigint, exitTimestamp: bigint, status: string): Promise<boolean>;
    updateAttendanceRecord(id: bigint, name: string, mobile: string, date: string, logType: string, status: string, entryTimestamp: bigint, exitTimestamp: bigint, workLocation: string, geoLocation: string): Promise<boolean>;
    updateEmployee(mobile: string, name: string, shiftStart: string, shiftEnd: string): Promise<boolean>;
}
