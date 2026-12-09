import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  ColorScheme,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { LocateFixed, MapPin } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AttractionItem, HotelOption } from '../../shared/types';

interface DestinationMapProps {
  center: { lat: number; lng: number };
  destinationName: string;
  attractions: AttractionItem[];
  hotels: HotelOption[];
  theme?: 'light' | 'dark';
}

interface PinDescriptor {
  id: string;
  kind: 'attraction' | 'hotel';
  title: string;
  subtitle: string;
  detail: string;
  lat: number;
  lng: number;
  selected?: boolean;
  zIndex: number;
}

interface MarkerWithPopupProps {
  pin: PinDescriptor;
  isActive: boolean;
  onSelect: (
    pin: PinDescriptor,
    marker: google.maps.marker.AdvancedMarkerElement
  ) => void;
}

function MarkerWithPopup({ pin, isActive, onSelect }: MarkerWithPopupProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  const handleClick = useCallback(() => {
    if (marker) {
      onSelect(pin, marker);
    }
  }, [marker, onSelect, pin]);

  const pinColors =
    pin.kind === 'hotel'
      ? pin.selected
        ? { background: '#101C2C', borderColor: '#42D6C3', glyphColor: '#42D6C3' }
        : { background: '#84919C', borderColor: '#101C2C', glyphColor: '#FFFFFF' }
      : { background: '#42D6C3', borderColor: '#101C2C', glyphColor: '#101C2C' };

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat: pin.lat, lng: pin.lng }}
      title={pin.title}
      zIndex={isActive ? 1000 : pin.zIndex}
      onClick={handleClick}
    >
      <Pin
        background={pinColors.background}
        borderColor={pinColors.borderColor}
        glyphColor={pinColors.glyphColor}
        scale={pin.kind === 'hotel' && pin.selected ? 1.2 : 1.0}
      />
    </AdvancedMarker>
  );
}

interface MapViewportControllerProps {
  centerLat: number;
  centerLng: number;
  pointsKey: string;
  points: Array<{ lat: number; lng: number }>;
  fitTrigger: number;
}

function MapViewportController({
  centerLat,
  centerLng,
  pointsKey,
  points,
  fitTrigger,
}: MapViewportControllerProps) {
  const map = useMap();
  const pointsRef = useRef(points);
  pointsRef.current = points;

  useEffect(() => {
    if (!map || typeof google === 'undefined' || !google.maps?.LatLngBounds) {
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    bounds.extend({ lat: centerLat, lng: centerLng });
    for (const pt of pointsRef.current) {
      if (Number.isFinite(pt.lat) && Number.isFinite(pt.lng)) {
        bounds.extend({ lat: pt.lat, lng: pt.lng });
      }
    }
    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, 48);
    }
  }, [map, centerLat, centerLng, pointsKey, fitTrigger]);

  return null;
}

interface InnerMapCanvasProps {
  center: { lat: number; lng: number };
  destinationName: string;
  pins: PinDescriptor[];
  theme: 'light' | 'dark';
  fitTrigger: number;
}

function InnerMapCanvas({
  center,
  destinationName,
  pins,
  theme,
  fitTrigger,
}: InnerMapCanvasProps) {
  const apiStatus = useApiLoadingStatus();
  const [selectedPin, setSelectedPin] = useState<PinDescriptor | null>(null);
  const [selectedMarker, setSelectedMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);

  const handleSelectPin = useCallback(
    (pin: PinDescriptor, marker: google.maps.marker.AdvancedMarkerElement) => {
      setSelectedPin(pin);
      setSelectedMarker(marker);
    },
    []
  );

  const handleCloseInfo = useCallback(() => {
    setSelectedPin(null);
    setSelectedMarker(null);
  }, []);

  const points = useMemo(
    () => pins.map((p) => ({ lat: p.lat, lng: p.lng })),
    [pins]
  );

  const pointsKey = useMemo(
    () => points.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join('|'),
    [points]
  );

  if (
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div
        data-testid="destination-map"
        className="flex h-[380px] w-full flex-col items-center justify-center bg-[#F5F7F6] px-6 text-center dark:bg-[#0A131F]"
      >
        <MapPin className="h-6 w-6 text-[#101C2C] dark:text-[#42D6C3]" />
        <p className="mt-2 text-sm font-semibold text-[#101C2C] dark:text-white">
          Google Maps could not be loaded for {destinationName}
        </p>
        <p className="mt-1 max-w-md text-xs text-[#4E5B66] dark:text-white/70">
          Coordinates: {center.lat.toFixed(4)}, {center.lng.toFixed(4)} ·{' '}
          {pins.length} mapped attractions and accommodations remain available in your itinerary.
        </p>
      </div>
    );
  }

  return (
    <div data-testid="destination-map" className="relative h-[380px] w-full">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={{ lat: center.lat, lng: center.lng }}
        defaultZoom={13}
        gestureHandling="cooperative"
        colorScheme={theme === 'dark' ? ColorScheme.DARK : ColorScheme.LIGHT}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        className="h-full w-full"
      >
        <MapViewportController
          centerLat={center.lat}
          centerLng={center.lng}
          pointsKey={pointsKey}
          points={points}
          fitTrigger={fitTrigger}
        />

        {pins.map((pin) => (
          <MarkerWithPopup
            key={pin.id}
            pin={pin}
            isActive={selectedPin?.id === pin.id}
            onSelect={handleSelectPin}
          />
        ))}

        {selectedPin && selectedMarker && (
          <InfoWindow
            anchor={selectedMarker}
            pixelOffset={[0, -4]}
            onCloseClick={handleCloseInfo}
          >
            <div className="min-w-[175px] max-w-[235px] p-1 text-[#101C2C]">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#4E5B66]">
                {selectedPin.kind === 'hotel'
                  ? selectedPin.selected
                    ? 'Selected Stay'
                    : 'Accommodation Option'
                  : 'Curated Attraction'}
              </div>
              <div className="mt-0.5 text-xs font-semibold text-[#101C2C]">
                {selectedPin.title}
              </div>
              <div className="mt-0.5 text-[11px] text-[#4E5B66]">
                {selectedPin.subtitle}
              </div>
              {selectedPin.detail && (
                <div className="mt-1 text-[11px] text-[#84919C]">
                  {selectedPin.detail}
                </div>
              )}
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
}

export function DestinationMap({
  center,
  destinationName,
  attractions,
  hotels,
  theme = 'light',
}: DestinationMapProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const [fitTrigger, setFitTrigger] = useState(0);

  const pins = useMemo<PinDescriptor[]>(() => {
    const attrPins: PinDescriptor[] = attractions
      .filter((a) => Number.isFinite(a.lat) && Number.isFinite(a.lng))
      .map((attr, idx) => ({
        id: `attr-${idx}-${attr.name}`,
        kind: 'attraction',
        title: attr.name,
        subtitle: `${attr.category} · ${
          attr.estimatedCost === 0 ? 'Free entry' : `Est. $${attr.estimatedCost}`
        }`,
        detail: attr.reason,
        lat: attr.lat,
        lng: attr.lng,
        zIndex: 10 + idx,
      }));

    const hotelPins: PinDescriptor[] = hotels
      .filter((h) => Number.isFinite(h.lat) && Number.isFinite(h.lng))
      .map((hotel, idx) => ({
        id: `hotel-${hotel.id}`,
        kind: 'hotel',
        title: hotel.name,
        subtitle: `$${hotel.pricePerNight}/night · ${hotel.distanceFromAttractionsKm} km from center`,
        detail: hotel.location,
        lat: hotel.lat,
        lng: hotel.lng,
        selected: hotel.selected,
        zIndex: hotel.selected ? 500 : 100 + idx,
      }));

    return [...attrPins, ...hotelPins];
  }, [attractions, hotels]);

  return (
    <div className="overflow-hidden rounded-[22px] border border-[#101C2C]/10 bg-white shadow-[0_14px_40px_rgba(16,28,44,0.06)] dark:border-white/12 dark:bg-[#101C2C]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#101C2C]/10 px-6 py-4 dark:border-white/10">
        <div>
          <h3 className="font-display text-base font-semibold text-[#101C2C] dark:text-white">
            Interactive Map — {destinationName}
          </h3>
          <p className="mt-0.5 text-xs text-[#84919C] dark:text-white/60">
            Teal pins mark curated attractions · Midnight Navy pin marks selected stay
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFitTrigger((n) => n + 1)}
          className="inline-flex items-center gap-1.5 rounded-[14px] border border-[#101C2C]/15 px-3.5 py-2 text-xs font-semibold text-[#101C2C] transition-colors hover:bg-[#F5F7F6] dark:border-white/15 dark:text-white dark:hover:bg-white/10"
        >
          <LocateFixed className="h-3.5 w-3.5 text-[#42D6C3]" />
          <span>Fit All Pins</span>
        </button>
      </div>

      {!apiKey || apiKey === 'MY_GOOGLE_MAPS_API_KEY' ? (
        <div
          data-testid="destination-map"
          className="flex h-[380px] w-full flex-col items-center justify-center bg-[#F5F7F6] px-6 text-center dark:bg-[#0A131F]"
        >
          <MapPin className="h-6 w-6 text-[#101C2C] dark:text-[#42D6C3]" />
          <p className="mt-2 text-sm font-semibold text-[#101C2C] dark:text-white">
            Google Maps API key not configured
          </p>
          <p className="mt-1 max-w-md text-xs text-[#4E5B66] dark:text-white/70">
            Add <span className="font-mono">VITE_GOOGLE_MAPS_API_KEY</span> in Settings &gt; Secrets to display interactive pins for {destinationName} ({center.lat.toFixed(4)}, {center.lng.toFixed(4)}).
          </p>
        </div>
      ) : (
        <APIProvider apiKey={apiKey} libraries={['marker']} language="en">
          <InnerMapCanvas
            center={center}
            destinationName={destinationName}
            pins={pins}
            theme={theme}
            fitTrigger={fitTrigger}
          />
        </APIProvider>
      )}
    </div>
  );
}
