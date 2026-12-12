import { memo, useMemo } from "react";
import { useLocation } from "react-router-dom";
import {
  ADSTERRA_ENABLED,
  ADSTERRA_CONFIG,
  isAdExcludedPath,
  useAdvertisementSettings,
  useAgeVerificationGate,
} from "../../lib/adsterraConfig";

/**
 * AdsterraBanner320x50 — Placement: 320x50_1 (ID: 31244280)
 * Renders inside an isolated srcDoc iframe so window.atOptions cannot collide
 * with other Adsterra display banner zones on the same route.
 */
export const AdsterraBanner320x50 = memo(function AdsterraBanner320x50() {
  const location = useLocation();
  const { settings, loaded } = useAdvertisementSettings();
  const isAgeGateActive = useAgeVerificationGate(location.pathname);

  const shouldRender =
    ADSTERRA_ENABLED &&
    loaded &&
    settings.banner320x50Enabled &&
    !isAdExcludedPath(location.pathname) &&
    !isAgeGateActive;

  const srcDoc = useMemo(() => {
    const { key, width, height, src } = ADSTERRA_CONFIG.banner320x50;
    return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <base target="_top" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        overflow: hidden;
        background: transparent;
        width: ${width}px;
        height: ${height}px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
    </style>
  </head>
  <body>
    <script type="text/javascript">
      atOptions = {
        'key': '${key}',
        'format': 'iframe',
        'height': ${height},
        'width': ${width},
        'params': {}
      };
    </script>
    <script type="text/javascript" src="${src}"></script>
  </body>
</html>`;
  }, []);

  if (!shouldRender) {
    return null;
  }

  return (
    <div
      data-adsterra-zone={ADSTERRA_CONFIG.banner320x50.id}
      data-adsterra-name={ADSTERRA_CONFIG.banner320x50.name}
      className="w-full h-[45px] min-[360px]:h-[50px] flex justify-center overflow-hidden mb-2.5 sm:mb-3"
    >
      <div className="w-[320px] h-[50px] shrink-0 origin-top scale-90 min-[360px]:scale-100 overflow-hidden rounded-lg bg-neutral-900/60 border border-neutral-850 flex items-center justify-center">
        <iframe
          title="Advertisement 320x50"
          srcDoc={srcDoc}
          width={ADSTERRA_CONFIG.banner320x50.width}
          height={ADSTERRA_CONFIG.banner320x50.height}
          scrolling="no"
          frameBorder={0}
          className="w-[320px] h-[50px] border-0 block"
        />
      </div>
    </div>
  );
});
