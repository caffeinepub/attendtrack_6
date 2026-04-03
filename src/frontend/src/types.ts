export interface Session {
  mobile: string;
  name: string;
  role: "admin" | "employee";
}

export function getSession(): Session | null {
  try {
    const raw = localStorage.getItem("session");
    if (!raw) return null;
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  localStorage.setItem("session", JSON.stringify(session));
}

export function clearSession(): void {
  localStorage.removeItem("session");
}

/** Format bigint millisecond timestamp to HH:MM:SS or "-" if 0 */
export function formatTimestamp(ts: bigint): string {
  if (ts === 0n) return "-";
  const d = new Date(Number(ts));
  return d.toLocaleTimeString("en-IN", { hour12: false });
}

/** Today's date string YYYY-MM-DD */
export function todayDateString(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/** Haversine distance in meters between two lat/lng points */
export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Reverse geocode lat/lng using Nominatim */
export async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<string> {
  try {
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
      { headers: { "Accept-Language": "en" } },
    );
    if (!resp.ok) return "Unknown";
    const data = await resp.json();
    return (data as { display_name?: string }).display_name ?? "Unknown";
  } catch {
    return "Unknown";
  }
}

/** Export records to CSV and trigger download */
export function exportToCSV(
  filename: string,
  headers: string[],
  rows: string[][],
): void {
  const csvContent = [
    headers.join(","),
    ...rows.map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","),
    ),
  ].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
