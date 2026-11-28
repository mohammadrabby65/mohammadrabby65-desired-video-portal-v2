import { memo } from "react";
import { ADSTERRA_ENABLED } from "../../lib/adsterraConfig";

/**
 * AdsterraBanner component.
 * Third-party Adsterra popunder and invocation scripts have been completely removed
 * to comply with cybersecurity and safe browsing standards.
 */
export const AdsterraBanner320x50 = memo(function AdsterraBanner320x50() {
  if (!ADSTERRA_ENABLED) return null;
  return null;
});
