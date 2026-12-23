export interface AlertPayload {
  entryKey: string;
  source: "today" | "journey" | "mood" | "healing" | "music" | "inspirations" | "chatbot" | "images" | "gamification";
  title: string;
  detail: string;
  route: string;
  entryDate: string;
  // ADD THESE THREE LINES - They fix the errors in your screenshots
  choice?: string; 
  goal?: string;
  reflection?: string;
  payload?: Record<string, any>;
}

export interface AlertRecord {
  _id?: string | number;
  entryKey?: string;
  updatedAt?: string | number;
  createdAt?: string | number;
  title?: string;
  detail?: string;
  source?: string;
  route?: string;
  goal?: string;
  entryDate?: string;
}

export type AlertFetchResult =
  | { status: "ok"; alerts: AlertRecord[] }
  | { status: "unauthorized" }
  | { status: "error"; message: string };

const API = "/api/alerts";

export async function fetchAlerts(limit = 30): Promise<AlertFetchResult> {
  try {
    const res = await fetch(`${API}?limit=${limit}`, {
      method: "GET",
      credentials: "include",
    });

    if (res.status === 401) return { status: "unauthorized" };
    if (!res.ok) {
      return { status: "error", message: `Alerts request failed (${res.status}).` };
    }

    const contentType = res.headers.get("content-type");
    if (!contentType || !contentType.includes("application/json")) {
      return { status: "error", message: "Alerts endpoint returned an unexpected response." };
    }

    const data = await res.json() as { alerts?: unknown };
    if (!Array.isArray(data.alerts)) {
      return { status: "error", message: "Alerts endpoint returned invalid data." };
    }
    return { status: "ok", alerts: data.alerts as AlertRecord[] };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Could not load alerts.",
    };
  }
}

// Ensure these are exported so Navbar and HealingPage don't crash the site
// --- SAVE OR UPDATE AN ALERT ---
export async function upsertAlert(alert: AlertPayload): Promise<void> {
  try {
    // This line uses the 'alert' variable, fixing your "never read" warning
    const res = await fetch(`${API}/upsert`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(alert), 
    });

    if (!res.ok) console.warn("Upsert failed:", res.status);
  } catch (err) {
    console.error("Upsert error:", err);
  }
}

// --- DELETE ONE ALERT ---
export async function deleteAlert(id: string): Promise<void> {
  try {
    // This line uses the 'id' variable, fixing your "never read" warning
    const res = await fetch(`${API}/delete`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });

    if (!res.ok) console.warn("Delete failed:", res.status);
  } catch (err) {
    console.error("Delete error:", err);
  }
}