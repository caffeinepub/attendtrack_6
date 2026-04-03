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
  };

  public type OfficeLocation = {
    lat : Float;
    lng : Float;
  };

  // ── Stable state ─────────────────────────────────────────────────────────
  // Keep [var T] to stay compatible with the previously deployed schema.
  // We only ever write whole arrays via Array.freeze/thaw to avoid traps.

  stable var nextId : Nat = 0;
  stable var officeLocation : OfficeLocation = { lat = 0.0; lng = 0.0 };
  stable var geofenceRadius : Nat = 100;
  stable var appsScriptUrl : Text = "";
  stable var adminPin : Text = "0000";
  stable var stableEmployees : [var Employee] = [var];
  stable var stableAttendance : [var AttendanceRecord] = [var];

  // Helpers to read stable mutable arrays as immutable slices
  func empArray() : [Employee] { Array.freeze(stableEmployees) };
  func attArray() : [AttendanceRecord] { Array.freeze(stableAttendance) };

  // Helpers to persist immutable arrays back to stable mutable vars
  func setEmps(arr : [Employee]) { stableEmployees := Array.thaw(arr) };
  func setAtts(arr : [AttendanceRecord]) { stableAttendance := Array.thaw(arr) };

  // ── Employee operations ──────────────────────────────────────────────────

  public query func getAllEmployees() : async [Employee] {
    empArray();
  };

  public query func getEmployeeByMobile(mobile : Text) : async ?Employee {
    var result : ?Employee = null;
    for (e in stableEmployees.vals()) {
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
    let buf = Buffer.fromArray<Employee>(empArray());
    buf.add(newEmp);
    setEmps(Buffer.toArray(buf));
    true;
  };

  public shared func updateEmployee(
    mobile : Text,
    name : Text,
    shiftStart : Text,
    shiftEnd : Text,
  ) : async Bool {
    setEmps(Array.map<Employee, Employee>(
      empArray(),
      func(e) {
        if (e.mobile == mobile) { { name; mobile; shiftStart; shiftEnd } }
        else { e };
      },
    ));
    true;
  };

  public shared func deleteEmployee(mobile : Text) : async Bool {
    setEmps(Array.filter<Employee>(
      empArray(),
      func(e) { e.mobile != mobile },
    ));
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
    };
    let buf = Buffer.fromArray<AttendanceRecord>(attArray());
    buf.add(newRecord);
    setAtts(Buffer.toArray(buf));
    id;
  };

  public shared func updateAttendance(
    id : Nat,
    exitTimestamp : Int,
    status : Text,
  ) : async Bool {
    setAtts(Array.map<AttendanceRecord, AttendanceRecord>(
      attArray(),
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
          };
        } else { a };
      },
    ));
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
    setAtts(Array.map<AttendanceRecord, AttendanceRecord>(
      attArray(),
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
          };
        } else { a };
      },
    ));
    true;
  };

  public shared func deleteAttendance(id : Nat) : async Bool {
    setAtts(Array.filter<AttendanceRecord>(
      attArray(),
      func(a) { a.id != id },
    ));
    true;
  };

  public query func getAllAttendance() : async [AttendanceRecord] {
    attArray();
  };

  public query func getAttendanceByMobile(mobile : Text) : async [AttendanceRecord] {
    Array.filter<AttendanceRecord>(attArray(), func(a) { a.mobile == mobile });
  };

  public query func getTodayAttendance(date : Text) : async [AttendanceRecord] {
    Array.filter<AttendanceRecord>(attArray(), func(a) { a.date == date });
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
