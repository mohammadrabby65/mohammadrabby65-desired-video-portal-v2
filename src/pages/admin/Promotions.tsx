import { useState, useEffect } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { Save, Loader2, CheckCircle2, PauseCircle } from "lucide-react";
import {
  ADSTERRA_ENABLED,
  ADSTERRA_CONFIG,
  DEFAULT_ADVERTISEMENT_SETTINGS,
  normalizeAdvertisementSettings,
  updateCachedAdvertisementSettings,
  AdvertisementSettingsData,
} from "../../lib/adsterraConfig";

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

      {ADSTERRA_ENABLED ? (
        <div
          role="note"
          className="flex items-start gap-3 px-4 py-3.5 rounded-xl text-sm border bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-400" />
          <div className="space-y-1">
            <p className="font-semibold text-emerald-200">
              Adsterra Network Active (desiredhub.xyz)
            </p>
            <p className="text-emerald-300/90 text-xs leading-relaxed">
              All 6 verified{" "}
              <code className="font-mono text-emerald-200">desiredhub.xyz</code> Adsterra
              placements are active and managed below, with homepage Popunder/Social Bar
              exclusion and admin/legal/age-gate safety guards enabled.
            </p>
          </div>
        </div>
      ) : (
        <div
          role="note"
          className="flex items-start gap-3 px-4 py-3.5 rounded-xl text-sm border bg-amber-500/10 border-amber-500/30 text-amber-300"
        >
          <PauseCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-400" />
          <div className="space-y-1">
            <p className="font-semibold text-amber-200">
              Adsterra Ads Paused via Environment Override
            </p>
            <p className="text-amber-300/90 text-xs leading-relaxed">
              <code className="font-mono text-amber-200">VITE_ADSTERRA_ENABLED</code> is
              currently disabled, suspending all Adsterra scripts and Smartlink CTAs.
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

        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
            <h2 className="text-lg font-semibold text-white">
              Adsterra Ad Placements
            </h2>
            <span
              className={`text-xs font-medium px-2.5 py-0.5 rounded-md border ${
                ADSTERRA_ENABLED
                  ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                  : "text-amber-400 bg-amber-500/10 border-amber-500/20"
              }`}
            >
              {ADSTERRA_ENABLED ? "Active Network" : "Globally Paused"}
            </span>
          </div>

          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-white font-medium">
                  Popunder ({ADSTERRA_CONFIG.popunder.name})
                </h3>
                <p className="text-neutral-400 text-sm">
                  Placement ID:{" "}
                  <code className="font-mono text-neutral-300">
                    {ADSTERRA_CONFIG.popunder.id}
                  </code>{" "}
                  · Video, Category, Tag &amp; Search pages (Homepage excluded)
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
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

            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-white font-medium">
                  Social Bar ({ADSTERRA_CONFIG.socialBar.name})
                </h3>
                <p className="text-neutral-400 text-sm">
                  Placement ID:{" "}
                  <code className="font-mono text-neutral-300">
                    {ADSTERRA_CONFIG.socialBar.id}
                  </code>{" "}
                  · Video, Category, Tag &amp; Search pages (Homepage excluded)
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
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

            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-white font-medium">
                  Native Banner ({ADSTERRA_CONFIG.nativeBanner.name})
                </h3>
                <p className="text-neutral-400 text-sm">
                  Placement ID:{" "}
                  <code className="font-mono text-neutral-300">
                    {ADSTERRA_CONFIG.nativeBanner.id}
                  </code>{" "}
                  · In-grid promotional widget on Category, Tag, Search &amp; Related Videos
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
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

            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-white font-medium">
                  Banner 320x50 ({ADSTERRA_CONFIG.banner320x50.name})
                </h3>
                <p className="text-neutral-400 text-sm">
                  Placement ID:{" "}
                  <code className="font-mono text-neutral-300">
                    {ADSTERRA_CONFIG.banner320x50.id}
                  </code>{" "}
                  · Directly above Video Player on video pages
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={formData.banner320x50Enabled}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      banner320x50Enabled: e.target.checked,
                    })
                  }
                />
                <div className="w-11 h-6 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-white font-medium">
                  Banner 300x250 ({ADSTERRA_CONFIG.banner300x250.name})
                </h3>
                <p className="text-neutral-400 text-sm">
                  Placement ID:{" "}
                  <code className="font-mono text-neutral-300">
                    {ADSTERRA_CONFIG.banner300x250.id}
                  </code>{" "}
                  · Mobile slots on Home, Video details, and listing grids
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={formData.banner300x250Enabled}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      banner300x250Enabled: e.target.checked,
                    })
                  }
                />
                <div className="w-11 h-6 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-white font-medium">
                  Smartlink CTA ({ADSTERRA_CONFIG.smartlink.name})
                </h3>
                <p className="text-neutral-400 text-sm">
                  Placement ID:{" "}
                  <code className="font-mono text-neutral-300">
                    {ADSTERRA_CONFIG.smartlink.id}
                  </code>{" "}
                  · Download button fallback when video has no direct download URL
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={formData.smartlinkEnabled}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      smartlinkEnabled: e.target.checked,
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
