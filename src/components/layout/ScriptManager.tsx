import { useEffect, useRef } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { ADSTERRA_ENABLED, ADSTERRA_CONFIG } from "../../lib/adsterraConfig";

const SOCIAL_BAR_SRC = ADSTERRA_CONFIG.socialBarSrc;
const POPUNDER_SRC = ADSTERRA_CONFIG.popunderSrc;

export function ScriptManager() {
  const injected = useRef(false);

  useEffect(() => {
    if (!ADSTERRA_ENABLED) return;
    if (injected.current) return;

    let isMounted = true;

    const loadAds = async () => {
      try {
        const docRef = doc(db, "settings", "advertisements");
        const snap = await getDoc(docRef);

        if (!isMounted) return;

        if (snap.exists()) {
          const data = snap.data();
          injected.current = true; // Mark as fetched to avoid duplicate queries

          if (data.socialBarEnabled) {
            injectScript(SOCIAL_BAR_SRC);
          }
          if (data.popunderEnabled) {
            injectScript(POPUNDER_SRC);
          }
        } else {
          injected.current = true;
        }
      } catch (e) {
        // Silently ignore errors as per requirements
      }
    };

    const injectScript = (src: string) => {
      // Prevent duplicate injection
      if (document.querySelector(`script[src="${src}"]`)) return;

      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onerror = () => {
        // Silently handle load failure so website continues normally
      };
      document.body.appendChild(script);
    };

    loadAds();

    return () => {
      isMounted = false;
    };
  }, []);

  return null;
}
