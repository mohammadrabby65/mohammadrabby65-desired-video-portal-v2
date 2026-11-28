/// <reference types="vite/client" />

/**
 * Centralized Adsterra Advertisement Configuration & Feature Toggle
 *
 * All Adsterra advertisements are temporarily disabled via ADSTERRA_DEFAULT_ENABLED = false.
 * All existing Adsterra scripts, placement IDs, Smartlink URLs, components, and Firestore
 * settings are preserved intact for future reactivation without reinstalling anything.
 *
 * HOW TO REACTIVATE ADSTERRA:
 * Option 1 (Code toggle): Change `ADSTERRA_DEFAULT_ENABLED` below from `false` to `true` and redeploy.
 * Option 2 (Env variable): Set `VITE_ADSTERRA_ENABLED=true` in your hosting environment (e.g., Render) and redeploy.
 */
const ADSTERRA_DEFAULT_ENABLED = false;

function resolveAdsterraEnabled(): boolean {
  const envValue = import.meta.env.VITE_ADSTERRA_ENABLED;
  if (typeof envValue === "string") {
    const normalized = envValue.trim().toLowerCase();
    if (normalized === "true" || normalized === "1") return true;
    if (normalized === "false" || normalized === "0") return false;
  }
  return ADSTERRA_DEFAULT_ENABLED;
}

export const ADSTERRA_ENABLED: boolean = resolveAdsterraEnabled();

export const ADSTERRA_CONFIG = {
  /** Adsterra Social Bar script (Placement ID: 30417136) */
  socialBarSrc:
    "https://pl30417136.effectivecpmnetwork.com/a8/c5/ae/a8c5ae6b95183bffe51c005c71b9acfd.js",
  /** Adsterra Popunder script */
  popunderSrc:
    "https://predestineheadypleasure.com/46/fb/02/46fb02b7663603a5ec0e75ce574d43f4.js",
  /** Adsterra Smartlink (fallback Download CTA when a video has no direct downloadUrl) */
  smartlinkUrl:
    "https://predestineheadypleasure.com/wbunjk6rq?key=53693a97cb2d7fe1805610bc89cca2ab",
} as const;
