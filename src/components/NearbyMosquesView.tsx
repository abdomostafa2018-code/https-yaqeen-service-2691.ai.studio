import { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { MapPin, Navigation, ExternalLink, RefreshCw, AlertCircle } from 'lucide-react';
import type { CityInfo } from '../types';
import { toArabicIndic } from '../data/quranData';

interface MosquePlace {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  rating?: number;
  distanceKm: number;
  mapsUrl: string;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return /429|RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|quota/i.test(msg);
}

interface InnerMosqueMapProps {
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  locationLabel: string;
  refreshToken: number;
  mosques: MosquePlace[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onResults: (items: MosquePlace[]) => void;
  onLoading: (v: boolean) => void;
  onError: (msg: string | null) => void;
}

function InnerMosqueMap({
  centerLat,
  centerLng,
  radiusMeters,
  locationLabel,
  refreshToken,
  mosques,
  selectedId,
  onSelect,
  onResults,
  onLoading,
  onError,
}: InnerMosqueMapProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const lastFetchedKeyRef = useRef<string>('');
  const inFlightRef = useRef(false);

  const latKey = centerLat.toFixed(4);
  const lngKey = centerLng.toFixed(4);

  useEffect(() => {
    if (map) {
      map.panTo({ lat: centerLat, lng: centerLng });
    }
  }, [map, centerLat, centerLng]);

  useEffect(() => {
    if (!placesLib) return;
    const queryKey = `${latKey},${lngKey},${radiusMeters},${refreshToken}`;
    if (lastFetchedKeyRef.current === queryKey || inFlightRef.current) return;

    inFlightRef.current = true;
    lastFetchedKeyRef.current = queryKey;
    onLoading(true);
    onError(null);

    const run = async () => {
      try {
        const request = {
          fields: ['displayName', 'formattedAddress', 'location', 'rating', 'googleMapsURI'],
          locationRestriction: {
            center: { lat: centerLat, lng: centerLng },
            radius: radiusMeters,
          },
          includedTypes: ['mosque'],
          maxResultCount: 15,
          language: 'ar',
        };

        const { places } = await placesLib.Place.searchNearby(request);

        const rawPlaces = (places ?? []) as Array<{
          id?: string;
          displayName?: string | null;
          formattedAddress?: string | null;
          location?: { lat: (() => number) | number; lng: (() => number) | number } | null;
          rating?: number | null;
          googleMapsURI?: string | null;
        }>;

        const mapped: MosquePlace[] = rawPlaces
          .map((p, idx): MosquePlace | null => {
            const loc = p.location;
            if (!loc) return null;
            const lat = typeof loc.lat === 'function' ? loc.lat() : Number(loc.lat);
            const lng = typeof loc.lng === 'function' ? loc.lng() : Number(loc.lng);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
            const name = p.displayName ?? `مسجد قريب ${idx + 1}`;
            return {
              id: p.id || `mosque-${lat.toFixed(5)}-${lng.toFixed(5)}-${idx}`,
              name,
              address: p.formattedAddress ?? '',
              lat,
              lng,
              rating: typeof p.rating === 'number' ? p.rating : undefined,
              distanceKm: haversineKm(centerLat, centerLng, lat, lng),
              mapsUrl:
                p.googleMapsURI ||
                `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
            };
          })
          .filter((x): x is MosquePlace => x !== null)
          .sort((a, b) => a.distanceKm - b.distanceKm);

        onResults(mapped);
        if (mapped.length === 0) {
          onError('لم يُعثر على مساجد في هذا النطاق، جرّب توسيع المسافة إلى ٥ كم.');
        }
      } catch (err) {
        if (isQuotaError(err)) {
          try {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          } catch {
            // ignore
          }
          onError('وصلت خرائط Google للحد المؤقت للاستخدام الآن. يمكنك المحاولة بعد قليل.');
        } else {
          onError('تعذّر البحث عن المساجد القريبة الآن. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.');
        }
        onResults([]);
      } finally {
        inFlightRef.current = false;
        onLoading(false);
      }
    };

    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placesLib, latKey, lngKey, radiusMeters, refreshToken]);

  const selectedMosque = mosques.find((m) => m.id === selectedId) ?? null;

  return (
    <GoogleMap
      defaultCenter={{ lat: centerLat, lng: centerLng }}
      defaultZoom={14}
      mapId="DEMO_MAP_ID"
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      gestureHandling="greedy"
      disableDefaultUI={false}
      className="w-full h-full"
    >
      {/* User's current / selected city marker */}
      <AdvancedMarker position={{ lat: centerLat, lng: centerLng }} title={locationLabel}>
        <Pin background="#9A7B3E" borderColor="#FFFFFF" glyphColor="#FFFFFF" />
      </AdvancedMarker>

      {/* Nearby Mosque Markers */}
      {mosques.map((m) => (
        <AdvancedMarker
          key={m.id}
          position={{ lat: m.lat, lng: m.lng }}
          title={m.name}
          onClick={() => onSelect(m.id)}
        >
          <Pin background="#14533C" borderColor="#E2C27A" glyphColor="#FFFFFF" />
        </AdvancedMarker>
      ))}

      {selectedMosque && (
        <InfoWindow
          position={{ lat: selectedMosque.lat, lng: selectedMosque.lng }}
          onCloseClick={() => onSelect(null)}
        >
          <div dir="rtl" className="text-right p-1 max-w-[230px] text-[#181A18] space-y-1.5">
            <h3 className="font-semibold text-sm leading-snug">{selectedMosque.name}</h3>
            {selectedMosque.address && (
              <p className="text-[11px] text-[#575A55]">{selectedMosque.address}</p>
            )}
            <p className="text-[11px] font-medium text-[#14533C]">
              المسافة التقريبية: {selectedMosque.distanceKm.toFixed(1)} كم
            </p>
            <a
              href={selectedMosque.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#14533C] underline pt-0.5"
            >
              <span>الاتجاهات في خرائط Google</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </InfoWindow>
      )}
    </GoogleMap>
  );
}

interface NearbyMosquesViewProps {
  selectedCity: CityInfo;
}

export function NearbyMosquesView({ selectedCity }: NearbyMosquesViewProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  const [coords, setCoords] = useState<{ lat: number; lng: number; label: string }>({
    lat: selectedCity.lat,
    lng: selectedCity.lng,
    label: selectedCity.name,
  });
  const [radiusMeters, setRadiusMeters] = useState<number>(2500);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mosques, setMosques] = useState<MosquePlace[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setErrorMsg('متصفحك لا يدعم تحديد الموقع التلقائي، يتم عرض المساجد حول المدينة المختارة.');
      return;
    }
    setGpsLoading(true);
    setErrorMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
          label: 'موقعي الحالي',
        });
        setSelectedId(null);
        setGpsLoading(false);
      },
      () => {
        setGpsLoading(false);
        setErrorMsg('تعذّر الوصول لموقع الجهاز؛ يمكنك السماح بالموقع أو تصفح المساجد حول مدينتك المختارة.');
      },
      { timeout: 9000 }
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#181A18]/10 dark:border-white/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
            <MapPin className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3]" />
            <span>المساجد القريبة منك</span>
          </h1>
          <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            ابحث عن أقرب المساجد إلى موقعك الحالي أو مدينتك المختارة ({coords.label}) مع الاتجاهات المباشرة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={gpsLoading}
            onClick={handleUseMyLocation}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f] disabled:opacity-50"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>{gpsLoading ? 'جارٍ تحديد موقعك...' : 'استخدام موقعي الحالي'}</span>
          </button>

          <button
            type="button"
            onClick={() => setRefreshToken((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-[#181A18]/12 dark:border-white/12 text-xs font-medium hover:bg-[#F4F1EA] dark:hover:bg-white/10"
            title="تحديث النتائج"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </button>
        </div>
      </div>

      {/* Radius selector */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-[#6B6E68] dark:text-[#9CA5A0] ml-1">نطاق البحث:</span>
        {[
          { val: 1000, label: '١ كم' },
          { val: 2500, label: '٢٫٥ كم' },
          { val: 5000, label: '٥ كم' },
          { val: 10000, label: '١٠ كم' },
        ].map((r) => (
          <button
            key={r.val}
            type="button"
            onClick={() => {
              setRadiusMeters(r.val);
              setSelectedId(null);
            }}
            className={`px-3.5 py-1.5 rounded-lg font-medium border transition-colors ${
              radiusMeters === r.val
                ? 'bg-[#14533C] text-white border-[#14533C]'
                : 'bg-white dark:bg-[#121A17] border-[#181A18]/12 dark:border-white/12 hover:border-[#14533C]/40'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {!apiKey ? (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/60 p-6 text-sm text-amber-900 dark:text-amber-200">
          خدمة الخرائط غير مهيأة حالياً.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Interactive Map Canvas */}
          <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#181A18]/12 dark:border-white/12 bg-white dark:bg-[#121A17] h-[420px] sm:h-[480px]">
            <APIProvider apiKey={apiKey} language="ar" region="EG">
              <InnerMosqueMap
                centerLat={coords.lat}
                centerLng={coords.lng}
                radiusMeters={radiusMeters}
                locationLabel={coords.label}
                refreshToken={refreshToken}
                mosques={mosques}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onResults={setMosques}
                onLoading={setLoading}
                onError={setErrorMsg}
              />
            </APIProvider>
          </div>

          {/* Nearby Mosques List */}
          <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-4 sm:p-5 space-y-3 max-h-[480px] overflow-y-auto">
            <div className="flex items-center justify-between text-sm font-semibold pb-2 border-b border-[#181A18]/8 dark:border-white/8">
              <span>النتائج ({toArabicIndic(mosques.length)})</span>
              {loading && (
                <span className="text-xs font-normal text-[#14533C] dark:text-[#66C7A3]">
                  جارٍ البحث...
                </span>
              )}
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/60 dark:border-amber-700/60 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {mosques.length === 0 && !loading && !errorMsg ? (
              <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] py-8 text-center">
                اضغط «تحديث» أو اختر نطاقاً أكبر لعرض المساجد القريبة.
              </p>
            ) : (
              <div className="space-y-2.5">
                {mosques.map((m) => {
                  const isActive = selectedId === m.id;
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl p-3.5 border transition-colors ${
                        isActive
                          ? 'bg-[#14533C]/8 dark:bg-[#1E5C46]/30 border-[#14533C]'
                          : 'bg-[#F8F6F1]/70 dark:bg-[#0D1412]/70 border-[#181A18]/8 dark:border-white/8 hover:border-[#14533C]/40'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedId(m.id)}
                        className="w-full text-right space-y-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9] leading-snug">
                            {m.name}
                          </h3>
                          <span className="text-[11px] font-semibold text-[#14533C] dark:text-[#66C7A3] whitespace-nowrap shrink-0 tabular-nums">
                            {m.distanceKm.toFixed(1)} كم
                          </span>
                        </div>
                        {m.address && (
                          <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] line-clamp-2">
                            {m.address}
                          </p>
                        )}
                      </button>

                      <div className="mt-2 pt-2 border-t border-[#181A18]/6 dark:border-white/6 flex items-center justify-between text-[11px]">
                        <span className="text-[#9A7B3E] dark:text-[#E2C27A]">
                          {typeof m.rating === 'number' ? `التقييم: ${m.rating.toFixed(1)}` : 'مسجد'}
                        </span>
                        <a
                          href={m.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#14533C] dark:text-[#66C7A3] hover:underline"
                        >
                          <span>الاتجاهات</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
