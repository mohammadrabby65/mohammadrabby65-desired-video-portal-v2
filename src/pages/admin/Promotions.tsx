import { useState, useEffect } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { Save, Loader2, PauseCircle } from "lucide-react";
import { ADSTERRA_ENABLED } from "../../lib/adsterraConfig";
import {
  EXOCLICK_CONFIG,
  DEFAULT_ADVERTISEMENT_SETTINGS,
  normalizeAdvertisementSettings,
  updateCachedAdvertisementSettings,
  AdvertisementSettingsData,
} from "../../lib/exoclickConfig";

export function Promotions() {
  const [formData, setFormData] = useState<AdvertisementSettingsData>({
    ...DEFAULT_ADVERTISEMENT_SETTINGS,
  });
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const docRef = doc(db, "settings", "advertisements");
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          const normalized = normalizeAdvertisementSettings(snap.data());
          setFormData(normalized);
          updateCachedAdvertisementSettings(normalized);
        }
      } catch (err) {
        console.error("Error fetching ads settings", err);
      } finally {
        setInitialLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleSubmit = async (e: import("react").FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMessage(null);
    try {
      await setDoc(doc(db, "settings", "advertisements"), formData, {
        merge: true,
      });
      updateCachedAdvertisementSettings(formData);
      setStatusMessage({
        type: "success",
        text: "Advertisement settings saved successfully.",
      });
    } catch (err) {
      console.error(err);
      setStatusMessage({
        type: "error",
        text: "Failed to save advertisement settings.",
      });
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="p-8 text-neutral-400">
        Loading advertisement settings...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-white tracking-tight">
        Advertisement Settings
      </h1>

      {!ADSTERRA_ENABLED && (
        <div
          role="note"
          className="flex items-start gap-3 px-4 py-3.5 rounded-xl text-sm border bg-amber-500/10 border-amber-500/30 text-amber-300"
        >
          <PauseCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-400" />
          <div className="space-y-1">
            <p className="font-semibold text-amber-200">
              Adsterra Ads Temporarily Paused Globally (ExoClick Active)
            </p>
            <p className="text-amber-300/90 text-xs leading-relaxed">
              All Adsterra scripts, placements, and Smartlink redirects remain suspended via the centralized feature toggle (<code className="font-mono text-amber-200">ADSTERRA_DEFAULT_ENABLED = false</code> in <code className="font-mono text-amber-200">src/lib/adsterraConfig.ts</code>). ExoClick zones below operate independently and can be toggled individually.
            </p>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 space-y-8"
      >
        {statusMessage && (
          <div
            role="status"
            className={`px-4 py-3 rounded-xl text-sm font-medium border ${
              statusMessage.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                : "bg-red-500/10 border-red-500/30 text-red-400"
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        {/* ExoClick Ad Zones */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
            <h2 className="text-lg font-semibold text-white">
              ExoClick Ad Zones
            </h2>
            <span className="text-xs font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-md">
              Active Network
            </span>
          </div>

          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-white font-medium">
                  Mobile Banner (300x250)
                </h3>
                <p className="text-neutral-400 text-sm">
                  {EXOCLICK_CONFIG.mobileBanner.name} — Zone ID:{" "}
                  <code className="font-mono text-neutral-300">
                    {EXOCLICK_CONFIG.mobileBanner.zoneId}
                  </code>
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={formData.exoMobileBannerEnabled}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      exoMobileBannerEnabled: e.target.checked,
                    })
                  }
                />
                <div className="w-11 h-6 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-white font-medium">
                  In-Stream Video Ads (VAST Pre-Roll)
                </h3>
                <p className="text-neutral-400 text-sm">
                  {EXOCLICK_CONFIG.inStreamVast.name} — Zone ID:{" "}
                  <code className="font-mono text-neutral-300">
                    {EXOCLICK_CONFIG.inStreamVast.zoneId}
                  </code>{" "}
                  (5s skip delay)
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={formData.exoInStreamVastEnabled}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      exoInStreamVastEnabled: e.target.checked,
                    })
                  }
                />
                <div className="w-11 h-6 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-white font-medium">
                  In-Page Push Notifications
                </h3>
                <p className="text-neutral-400 text-sm">
                  {EXOCLICK_CONFIG.inPagePush.name} — Zone ID:{" "}
                  <code className="font-mono text-neutral-300">
                    {EXOCLICK_CONFIG.inPagePush.zoneId}
                  </code>
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={formData.exoInPagePushEnabled}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      exoInPagePushEnabled: e.target.checked,
                    })
                  }
                />
                <div className="w-11 h-6 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-white font-medium">
                  ExoClick Mobile Popunder — Zone {EXOCLICK_CONFIG.popunder.zoneId}
                </h3>
                <p className="text-neutral-400 text-sm">
                  {EXOCLICK_CONFIG.popunder.name} — Zone ID:{" "}
                  <code className="font-mono text-neutral-300">
                    {EXOCLICK_CONFIG.popunder.zoneId}
                  </code>{" "}
                  (Mobile only · Video &amp; Category pages · Homepage excluded · Capping:{" "}
                  {EXOCLICK_CONFIG.popunder.frequencyCount}/
                  {EXOCLICK_CONFIG.popunder.frequencyPeriodMinutes}m)
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={formData.exoPopunderEnabled}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      exoPopunderEnabled: e.target.checked,
                    })
                  }
                />
                <div className="w-11 h-6 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-white font-medium">
                  ExoClick Video Slider — Zone {EXOCLICK_CONFIG.videoSlider.zoneId}
                </h3>
                <p className="text-neutral-400 text-sm">
                  {EXOCLICK_CONFIG.videoSlider.name} — Zone ID:{" "}
                  <code className="font-mono text-neutral-300">
                    {EXOCLICK_CONFIG.videoSlider.zoneId}
                  </code>{" "}
                  (Class:{" "}
                  <code className="font-mono text-neutral-300">
                    {EXOCLICK_CONFIG.videoSlider.insClassName}
                  </code>
                  )
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={formData.exoVideoSliderEnabled}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      exoVideoSliderEnabled: e.target.checked,
                    })
                  }
                />
                <div className="w-11 h-6 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
              </label>
            </div>
          </div>
        </div>

        {/* Preserved Adsterra Ad Networks */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
            <h2 className="text-lg font-semibold text-white">
              Adsterra Ad Networks (Preserved)
            </h2>
            <span className="text-xs font-medium text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-md">
              {ADSTERRA_ENABLED ? "Active" : "Globally Paused"}
            </span>
          </div>

          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-white font-medium">Social Bar</h3>
                <p className="text-neutral-400 text-sm">
                  Enable or disable Social Bar script.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={formData.socialBarEnabled}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      socialBarEnabled: e.target.checked,
                    })
                  }
                />
                <div className="w-11 h-6 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
              </label>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-white font-medium">Popunder</h3>
                <p className="text-neutral-400 text-sm">
                  Enable or disable Popunder script.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={formData.popunderEnabled}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      popunderEnabled: e.target.checked,
                    })
                  }
                />
                <div className="w-11 h-6 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
              </label>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-white font-medium">Native Banner</h3>
                <p className="text-neutral-400 text-sm">
                  Enable or disable Native Banner ads.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={formData.nativeBannerEnabled}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      nativeBannerEnabled: e.target.checked,
                    })
                  }
                />
                <div className="w-11 h-6 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
              </label>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-neutral-800 flex justify-end gap-4">
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-6 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Save className="w-5 h-5" />
            )}
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
