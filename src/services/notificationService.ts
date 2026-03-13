import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from "@tauri-apps/plugin-notification";

let permissionGranted: boolean | null = null;

async function ensurePermission(): Promise<boolean> {
  if (permissionGranted !== null) return permissionGranted;
  permissionGranted = await isPermissionGranted();
  if (!permissionGranted) {
    const permission = await requestPermission();
    permissionGranted = permission === "granted";
  }
  return permissionGranted;
}

export async function notify(title: string, body?: string): Promise<void> {
  try {
    const ok = await ensurePermission();
    if (ok) {
      sendNotification({ title, body });
    }
  } catch {
    // Notifications are non-critical – silently ignore failures
  }
}
