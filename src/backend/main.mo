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

  // V1 shape kept ONLY so Motoko can deserialize old on-chain stable data.
  // Must never be removed until every deployment has migrated past it.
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
  // RULE: never use [var T] stable arrays – they cause upgrade traps.
  // Old mutable vars are kept with their original types so Motoko can read
  // the on-chain memory; migration clears them into the new immutable vars.

  stable var nextId : Nat = 0;
  stable var officeLocation : OfficeLocation = { lat = 0.0; lng = 0.0 };
  stable var geofenceRadius : Nat = 100;
  stable var appsScriptUrl : Text = "";
  stable var adminPin : Text = "0000";

  // Legacy mutable vars – kept to satisfy the Motoko compatibility checker.
  // They are drained in postupgrade and must not be written to again.
  stable var stableEmployees   : [var Employee]            = [var];
  stable var stableAttendance  : [var AttendanceRecordV1]  = [var];
  stable var stableAttendanceV2: [var AttendanceRecord]    = [var];

  // Canonical immutable stable storage (new).
  stable var empData  : [Employee]        = [];
  stable var attData  : [AttendanceRecord] = [];

  // ── Working state ────────────────────────────────────────────────────────
  var employees  : [Employee]        = [];
  var attendance : [AttendanceRecord] = [];

  // ── Migration helpers ────────────────────────────────────────────────────

  func v1ToV2(r : AttendanceRecordV1) : AttendanceRecord = {
    id             = r.id;
    name           = r.name;
    mobile         = r.mobile;
    date           = r.date;
    logType        = r.logType;
    status         = r.status;
    entryTimestamp = r.entryTimestamp;
    exitTimestamp  = r.exitTimestamp;
    locationLat    = r.locationLat;
    locationLng    = r.locationLng;
    locationType   = r.locationType;
    workLocation   = r.workLocation;
    geoLocation    = r.geoLocation;
    expHour        = "-";
    actHour        = "-";
  };

  // ── Upgrade hooks ────────────────────────────────────────────────────────

  system func preupgrade() {
    // Persist working state into canonical stable vars.
    empData := employees;
    attData := attendance;
    // Clear legacy vars so they don't waste memory.
    stableEmployees    := [var];
    stableAttendance   := [var];
    stableAttendanceV2 := [var];
  };

  system func postupgrade() {
    // Prefer canonical vars; fall back to legacy vars for one-time migration.
    if (empData.size() > 0) {
      employees := empData;
    } else {
      employees := Array.freeze<Employee>(stableEmployees);
      stableEmployees := [var];
    };

    if (attData.size() > 0) {
      attendance := attData;
    } else if (stableAttendanceV2.size() > 0) {
      attendance := Array.freeze<AttendanceRecord>(stableAttendanceV2);
      stableAttendanceV2 := [var];
    } else if (stableAttendance.size() > 0) {
      let buf = Buffer.Buffer<AttendanceRecord>(stableAttendance.size());
      for (r in stableAttendance.vals()) { buf.add(v1ToV2(r)) };
      attendance := Buffer.toArray(buf);
      stableAttendance := [var];
    };
  };

  // ── Employee operations ──────────────────────────────────────────────────

  public query func getAllEmployees() : async [Employee] { employees };

  public query func getEmployeeByMobile(mobile : Text) : async ?Employee {
    var result : ?Employee = null;
    for (e in employees.vals()) {
      if (e.mobile == mobile) { result := ?e };
    };
    result;
  };

  public shared func addEmployee(
    name : Text, mobile : Text, shiftStart : Text, shiftEnd : Text,
  ) : async Bool {
    let buf = Buffer.fromArray<Employee>(employees);
    buf.add({ name; mobile; shiftStart; shiftEnd });
    employees := Buffer.toArray(buf);
    empData   := employees;
    true;
  };

  public shared func updateEmployee(
    mobile : Text, name : Text, shiftStart : Text, shiftEnd : Text,
  ) : async Bool {
    employees := Array.map<Employee, Employee>(employees, func(e) {
      if (e.mobile == mobile) { { name; mobile; shiftStart; shiftEnd } } else { e };
    });
    empData := employees;
    true;
  };

  public shared func deleteEmployee(mobile : Text) : async Bool {
    employees := Array.filter<Employee>(employees, func(e) { e.mobile != mobile });
    empData   := employees;
    true;
  };

  // ── Attendance operations ────────────────────────────────────────────────

  public shared func addAttendance(input : AttendanceInput) : async Nat {
    let id = nextId;
    nextId += 1;
    let rec : AttendanceRecord = {
      id;
      name           = input.name;
      mobile         = input.mobile;
      date           = input.date;
      logType        = input.logType;
      status         = input.status;
      entryTimestamp = input.entryTimestamp;
      exitTimestamp  = input.exitTimestamp;
      locationLat    = input.locationLat;
      locationLng    = input.locationLng;
      locationType   = input.locationType;
      workLocation   = input.workLocation;
      geoLocation    = input.geoLocation;
      expHour        = input.expHour;
      actHour        = input.actHour;
    };
    let buf = Buffer.fromArray<AttendanceRecord>(attendance);
    buf.add(rec);
    attendance := Buffer.toArray(buf);
    attData    := attendance;
    id;
  };

  public shared func updateAttendance(
    id : Nat, exitTimestamp : Int, status : Text,
  ) : async Bool {
    attendance := Array.map<AttendanceRecord, AttendanceRecord>(attendance, func(a) {
      if (a.id == id) {
        { id = a.id; name = a.name; mobile = a.mobile; date = a.date;
          logType = a.logType; status; entryTimestamp = a.entryTimestamp;
          exitTimestamp; locationLat = a.locationLat; locationLng = a.locationLng;
          locationType = a.locationType; workLocation = a.workLocation;
          geoLocation = a.geoLocation; expHour = a.expHour; actHour = a.actHour; };
      } else { a };
    });
    attData := attendance;
    true;
  };

  public shared func updateAttendanceRecord(
    id : Nat, name : Text, mobile : Text, date : Text, logType : Text,
    status : Text, entryTimestamp : Int, exitTimestamp : Int,
    workLocation : Text, geoLocation : Text,
  ) : async Bool {
    attendance := Array.map<AttendanceRecord, AttendanceRecord>(attendance, func(a) {
      if (a.id == id) {
        { id = a.id; name; mobile; date; logType; status; entryTimestamp;
          exitTimestamp; locationLat = a.locationLat; locationLng = a.locationLng;
          locationType = a.locationType; workLocation; geoLocation;
          expHour = a.expHour; actHour = a.actHour; };
      } else { a };
    });
    attData := attendance;
    true;
  };

  public shared func deleteAttendance(id : Nat) : async Bool {
    attendance := Array.filter<AttendanceRecord>(attendance, func(a) { a.id != id });
    attData    := attendance;
    true;
  };

  public query func getAllAttendance() : async [AttendanceRecord] { attendance };

  public query func getAttendanceByMobile(mobile : Text) : async [AttendanceRecord] {
    Array.filter<AttendanceRecord>(attendance, func(a) { a.mobile == mobile });
  };

  public query func getTodayAttendance(date : Text) : async [AttendanceRecord] {
    Array.filter<AttendanceRecord>(attendance, func(a) { a.date == date });
  };

  // ── Config operations ────────────────────────────────────────────────────

  public query func getOfficeLocation() : async OfficeLocation { officeLocation };

  public shared func setOfficeLocation(lat : Float, lng : Float) : async () {
    officeLocation := { lat; lng };
  };

  public query func getGeofenceRadius() : async Nat { geofenceRadius };

  public shared func setGeofenceRadius(radius : Nat) : async () {
    geofenceRadius := radius;
  };

  public query func getAppsScriptUrl() : async Text { appsScriptUrl };

  public shared func setAppsScriptUrl(url : Text) : async () {
    appsScriptUrl := url;
  };

  public query func getAdminPin() : async Text { adminPin };

  public shared func setAdminPin(pin : Text) : async () {
    adminPin := pin;
  };
};
