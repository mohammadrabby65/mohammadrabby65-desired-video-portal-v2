import { ADSTERRA_ENABLED } from "../../lib/adsterraConfig";

export function PromoWidget() {
  if (!ADSTERRA_ENABLED) return null;
  return null;
}
