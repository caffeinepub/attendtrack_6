// AttendTrack - Attendance Management Backend
import Array "mo:base/Array";
import Int "mo:base/Int";
import Float "mo:base/Float";
import Nat "mo:base/Nat";
import Text "mo:base/Text";
import Buffer "mo:base/Buffer";

actor {
  // ── Types ───────────────────────────────────────────────────────────────

  public type Employee = {
    name : Text;
    mobile : Text;
    shiftStart : Text;
    shiftEnd : Text;
  };

  // Old record shape (no expHour/actHour) — used only to deserialize legacy stable data
  type AttendanceRecordV1 = {
    id : Nat;
    name : Text;
    mobile : Text;
    date : Text;
    logType : Text;
    status : Text;
    entryTimestamp : Int;
    exitTimestamp : Int;
    locationLat : Float;
    locationLng : Float;
    locationType : Text;
    workLocation : Text;
    geoLocation : Text;
  };

  public type AttendanceRecord = {
    id : Nat;
    name : Text;
    mobile : Text;
    date : Text;
    logType : Text;
    status : Text;
    entryTimestamp : Int;
    exitTimestamp : Int;
    locationLat : Float;
    locationLng : Float;
    locationType : Text;
    workLocation : Text;
    geoLocation : Text;
    expHour : Text;
    actHour : Text;
  };

  public type AttendanceInput = {
    name : Text;
    mobile : Text;
    date : Text;
    logType : Text;
    status : Text;
    entryTimestamp : Int;
    exitTimestamp : Int;
    locationLat : Float;
    locationLng : Float;
    locationType : Text;
    workLocation : Text;
    geoLocation : Text;
    expHour : Text;
    actHour : Text;
  };

  public type OfficeLocation = {
    lat : Float;
    lng : Float;
  };

  // ── Stable state ─────────────────────────────────────────────────────────
  // Keep [var T] to stay wire-compatible with the previously deployed schema.
  // We use preupgrade/postupgrade to migrate data.

  stable var nextId : Nat = 0;
  stable var officeLocation : OfficeLocation = { lat = 0.0; lng = 0.0 };
  stable var geofenceRadius : Nat = 100;
  stable var appsScriptUrl : Text = "";
  stable var adminPin : Text = "0000";

  // Legacy stable vars — kept as [var AttendanceRecordV1] so Motoko can
  // deserialize the on-chain data that was stored without expHour/actHour.
  stable var stableEmployees : [var Employee] = [var];
  stable var stableAttendance : [var AttendanceRecordV1] = [var];

  // Live working array (new schema, with expHour/actHour)
  var employees : [Employee] = [];
  var attendance : [AttendanceRecord] = [];

  // ── Migration hooks ──────────────────────────────────────────────────────

  system func preupgrade() {
    // Freeze working arrays back into stable vars (V1 shape for attendance,
    // preserving existing expHour/actHour as empty strings so the old type fits).
    stableEmployees := Array.thaw<Employee>(employees);
    // We cannot store new AttendanceRecord into [var AttendanceRecordV1],
    // so we persist via a separate stable var defined below.
  };

  // Separate stable var for the migrated (new-schema) attendance data.
  // After the first upgrade this will hold all records with expHour/actHour.
  stable var stableAttendanceV2 : [var AttendanceRecord] = [var];

  system func postupgrade() {
    // Restore employees
    employees := Array.freeze<Employee>(stableEmployees);

    // If V2 already has data, prefer it; otherwise migrate from V1
    if (stableAttendanceV2.size() > 0) {
      attendance := Array.freeze<AttendanceRecord>(stableAttendanceV2);
    } else if (stableAttendance.size() > 0) {
      // Migrate V1 records: add expHour/actHour with default "-"
      let buf = Buffer.Buffer<AttendanceRecord>(stableAttendance.size());
      for (r in stableAttendance.vals()) {
        buf.add({
          id = r.id;
          name = r.name;
          mobile = r.mobile;
          date = r.date;
          logType = r.logType;
          status = r.status;
          entryTimestamp = r.entryTimestamp;
          exitTimestamp = r.exitTimestamp;
          locationLat = r.locationLat;
          locationLng = r.locationLng;
          locationType = r.locationType;
          workLocation = r.workLocation;
          geoLocation = r.geoLocation;
          expHour = "-";
          actHour = "-";
        });
      };
      attendance := Buffer.toArray(buf);
      // Clear V1 so we don't re-migrate next time
      stableAttendance := [var];
    };

    // Persist current attendance into V2 for next upgrade
    stableAttendanceV2 := Array.thaw<AttendanceRecord>(attendance);
  };

  // ── Employee operations ──────────────────────────────────────────────────

  public query func getAllEmployees() : async [Employee] {
    employees;
  };

  public query func getEmployeeByMobile(mobile : Text) : async ?Employee {
    var result : ?Employee = null;
    for (e in employees.vals()) {
      if (e.mobile == mobile) { result := ?e };
    };
    result;
  };

  public shared func addEmployee(
    name : Text,
    mobile : Text,
    shiftStart : Text,
    shiftEnd : Text,
  ) : async Bool {
    let newEmp : Employee = { name; mobile; shiftStart; shiftEnd };
    let buf = Buffer.fromArray<Employee>(employees);
    buf.add(newEmp);
    employees := Buffer.toArray(buf);
    stableEmployees := Array.thaw<Employee>(employees);
    true;
  };

  public shared func updateEmployee(
    mobile : Text,
    name : Text,
    shiftStart : Text,
    shiftEnd : Text,
  ) : async Bool {
    employees := Array.map<Employee, Employee>(
      employees,
      func(e) {
        if (e.mobile == mobile) { { name; mobile; shiftStart; shiftEnd } }
        else { e };
      },
    );
    stableEmployees := Array.thaw<Employee>(employees);
    true;
  };

  public shared func deleteEmployee(mobile : Text) : async Bool {
    employees := Array.filter<Employee>(
      employees,
      func(e) { e.mobile != mobile },
    );
    stableEmployees := Array.thaw<Employee>(employees);
    true;
  };

  // ── Attendance operations ────────────────────────────────────────────────

  public shared func addAttendance(input : AttendanceInput) : async Nat {
    let id = nextId;
    nextId += 1;
    let newRecord : AttendanceRecord = {
      id;
      name = input.name;
      mobile = input.mobile;
      date = input.date;
      logType = input.logType;
      status = input.status;
      entryTimestamp = input.entryTimestamp;
      exitTimestamp = input.exitTimestamp;
      locationLat = input.locationLat;
      locationLng = input.locationLng;
      locationType = input.locationType;
      workLocation = input.workLocation;
      geoLocation = input.geoLocation;
      expHour = input.expHour;
      actHour = input.actHour;
    };
    let buf = Buffer.fromArray<AttendanceRecord>(attendance);
    buf.add(newRecord);
    attendance := Buffer.toArray(buf);
    stableAttendanceV2 := Array.thaw<AttendanceRecord>(attendance);
    id;
  };

  public shared func updateAttendance(
    id : Nat,
    exitTimestamp : Int,
    status : Text,
  ) : async Bool {
    attendance := Array.map<AttendanceRecord, AttendanceRecord>(
      attendance,
      func(a) {
        if (a.id == id) {
          {
            id = a.id;
            name = a.name;
            mobile = a.mobile;
            date = a.date;
            logType = a.logType;
            status;
            entryTimestamp = a.entryTimestamp;
            exitTimestamp;
            locationLat = a.locationLat;
            locationLng = a.locationLng;
            locationType = a.locationType;
            workLocation = a.workLocation;
            geoLocation = a.geoLocation;
            expHour = a.expHour;
            actHour = a.actHour;
          };
        } else { a };
      },
    );
    stableAttendanceV2 := Array.thaw<AttendanceRecord>(attendance);
    true;
  };

  public shared func updateAttendanceRecord(
    id : Nat,
    name : Text,
    mobile : Text,
    date : Text,
    logType : Text,
    status : Text,
    entryTimestamp : Int,
    exitTimestamp : Int,
    workLocation : Text,
    geoLocation : Text,
  ) : async Bool {
    attendance := Array.map<AttendanceRecord, AttendanceRecord>(
      attendance,
      func(a) {
        if (a.id == id) {
          {
            id = a.id;
            name;
            mobile;
            date;
            logType;
            status;
            entryTimestamp;
            exitTimestamp;
            locationLat = a.locationLat;
            locationLng = a.locationLng;
            locationType = a.locationType;
            workLocation;
            geoLocation;
            expHour = a.expHour;
            actHour = a.actHour;
          };
        } else { a };
      },
    );
    stableAttendanceV2 := Array.thaw<AttendanceRecord>(attendance);
    true;
  };

  public shared func deleteAttendance(id : Nat) : async Bool {
    attendance := Array.filter<AttendanceRecord>(
      attendance,
      func(a) { a.id != id },
    );
    stableAttendanceV2 := Array.thaw<AttendanceRecord>(attendance);
    true;
  };

  public query func getAllAttendance() : async [AttendanceRecord] {
    attendance;
  };

  public query func getAttendanceByMobile(mobile : Text) : async [AttendanceRecord] {
    Array.filter<AttendanceRecord>(attendance, func(a) { a.mobile == mobile });
  };

  public query func getTodayAttendance(date : Text) : async [AttendanceRecord] {
    Array.filter<AttendanceRecord>(attendance, func(a) { a.date == date });
  };

  // ── Config operations ────────────────────────────────────────────────────

  public query func getOfficeLocation() : async OfficeLocation {
    officeLocation;
  };

  public shared func setOfficeLocation(lat : Float, lng : Float) : async () {
    officeLocation := { lat; lng };
  };

  public query func getGeofenceRadius() : async Nat {
    geofenceRadius;
  };

  public shared func setGeofenceRadius(radius : Nat) : async () {
    geofenceRadius := radius;
  };

  public query func getAppsScriptUrl() : async Text {
    appsScriptUrl;
  };

  public shared func setAppsScriptUrl(url : Text) : async () {
    appsScriptUrl := url;
  };

  public query func getAdminPin() : async Text {
    adminPin;
  };

  public shared func setAdminPin(pin : Text) : async () {
    adminPin := pin;
  };
};
