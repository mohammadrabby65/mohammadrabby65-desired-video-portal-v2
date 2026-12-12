import { memo, useMemo } from "react";
import { useLocation } from "react-router-dom";
import {
  ADSTERRA_ENABLED,
  ADSTERRA_CONFIG,
  isAdExcludedPath,
  useAdvertisementSettings,
  useAgeVerificationGate,
} from "../../lib/adsterraConfig";

interface AdsterraBanner300x250Props {
  placement?: string;
  className?: string;
}

/**
 * AdsterraBanner300x250 — Placement: 300x250_1 (ID: 30673196)
 * Renders inside an isolated srcDoc iframe so window.atOptions cannot collide
 * with 320x50 or other Adsterra display placements on the same page.
 */
export const AdsterraBanner300x250 = memo(function AdsterraBanner300x250({
  placement = "default",
  className = "",
}: AdsterraBanner300x250Props) {
  const location = useLocation();
  const { settings, loaded } = useAdvertisementSettings();
  const isAgeGateActive = useAgeVerificationGate(location.pathname);

  const shouldRender =
    ADSTERRA_ENABLED &&
    loaded &&
    settings.banner300x250Enabled &&
    !isAdExcludedPath(location.pathname) &&
    !isAgeGateActive;

  const srcDoc = useMemo(() => {
    const { key, width, height, src } = ADSTERRA_CONFIG.banner300x250;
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
      data-adsterra-zone={ADSTERRA_CONFIG.banner300x250.id}
      data-adsterra-name={ADSTERRA_CONFIG.banner300x250.name}
      data-adsterra-placement={placement}
      className={`w-full h-[238px] min-[360px]:h-[250px] flex justify-center overflow-hidden ${className}`.trim()}
    >
      <div className="w-[300px] h-[250px] shrink-0 origin-top scale-95 min-[360px]:scale-100 overflow-hidden rounded-xl bg-neutral-900/60 border border-neutral-850 flex items-center justify-center">
        <iframe
          title="Advertisement 300x250"
          srcDoc={srcDoc}
          width={ADSTERRA_CONFIG.banner300x250.width}
          height={ADSTERRA_CONFIG.banner300x250.height}
          scrolling="no"
          frameBorder={0}
          className="w-[300px] h-[250px] border-0 block"
        />
      </div>
    </div>
  );
});
