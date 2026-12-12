import { AdsterraBanner300x250 } from "../ads/AdsterraBanner300x250";
import { AdsterraNativeBanner } from "../ads/AdsterraNativeBanner";

export function PromoWidget() {
  return (
    <div className="col-span-full flex flex-col items-center gap-3 my-1">
      <AdsterraBanner300x250
        placement="grid-inline-promo"
        className="md:hidden"
      />
      <AdsterraNativeBanner placement="promo-widget-native" />
    </div>
  );
}
