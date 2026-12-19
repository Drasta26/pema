// Address of the PeMA relay, and Drasta's saved voice lines fetched from it.
// Kept apart from claudeService.ts so the session player can play clips without loading the AI code up front.
export const SESSION_RELAY: string = import.meta.env.VITE_SESSION_RELAY ?? "https://pema-relay.rentuk.workers.dev/";

// Each clip is fetched once per visit and kept as a local blob: address, which the security policy allows for audio
const clipUrls = new Map<string, Promise<string | null>>();
export function clipUrl(id: string): Promise<string | null> {
  if (!clipUrls.has(id)) {
    clipUrls.set(id, fetch(`${SESSION_RELAY.replace(/\/$/, "")}/voice/${id}`)
      .then(r => (r.ok ? r.blob() : null))
      .then(b => (b ? URL.createObjectURL(b) : null))
      .catch(() => null));
  }
  return clipUrls.get(id)!;
}
