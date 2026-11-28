import { ADSTERRA_ENABLED } from "../../lib/adsterraConfig";
import { ExoClickMobileBanner } from "../ads/ExoClickMobileBanner";

export function PromoWidget() {
  // Keep existing Adsterra integration disabled while allowing ExoClick Zone 1 (6112668) on mobile
  void ADSTERRA_ENABLED;
  return (
    <div className="col-span-full md:hidden flex justify-center">
      <ExoClickMobileBanner placement="grid-inline-promo" className="my-1" />
    </div>
  );
}
