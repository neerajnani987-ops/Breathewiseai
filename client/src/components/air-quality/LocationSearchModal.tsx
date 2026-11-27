import React, { useState, useEffect } from 'react';
import { Search, MapPin, Check, Navigation, Loader2, Globe, AlertCircle } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { aqiApiService } from '../../services/aqiService';
import { GeocodingResult } from '../../types/environmental';

export interface LocationSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectLocation: (loc: { name: string; country: string; lat: number; lon: number; admin1?: string }) => void;
  onRequestGeolocation: () => void;
  currentCityName: string;
}

const POPULAR_FOCUS_ZONES = [
  { name: 'New Delhi', admin1: 'Delhi', country: 'India', lat: 28.6139, lon: 77.2090, tag: 'High Winter Smog' },
  { name: 'Salt Lake City', admin1: 'Utah', country: 'United States', lat: 40.7608, lon: -111.8910, tag: 'Valley Inversion' },
  { name: 'Lahore', admin1: 'Punjab', country: 'Pakistan', lat: 31.5204, lon: 74.3587, tag: 'Severe Winter Stagnation' },
  { name: 'Beijing', admin1: 'Beijing', country: 'China', lat: 39.9042, lon: 116.4074, tag: 'Thermal Stagnation' },
  { name: 'London', admin1: 'England', country: 'United Kingdom', lat: 51.5074, lon: -0.1278, tag: 'Urban Traffic' },
  { name: 'Fresno', admin1: 'California', country: 'United States', lat: 36.7468, lon: -119.7726, tag: 'Central Valley Basin' },
];

export const LocationSearchModal: React.FC<LocationSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectLocation,
  onRequestGeolocation,
  currentCityName,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<GeocodingResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Debounced live geocoding query
  useEffect(() => {
    if (!searchTerm.trim() || searchTerm.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      setSearchError(null);
      try {
        const results = await aqiApiService.searchLocations(searchTerm.trim(), 8);
        setSearchResults(results);
      } catch (err: any) {
        console.warn('Geocoding error:', err);
        setSearchError('Live geocoding server unreachable. You can select from popular smog zones below.');
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const handleSelect = (loc: { name: string; country: string; lat: number; lon: number; admin1?: string }) => {
    onSelectLocation(loc);
    onClose();
  };

  const handleGeoClick = () => {
    onRequestGeolocation();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Location & Atmospheric Monitoring Station"
      description="Connect to live atmospheric grid stations worldwide via geocoding or GPS."
      maxWidth="lg"
    >
      <div className="space-y-5">
        {/* Browser Geolocation Quick Button */}
        <div className="p-3.5 rounded-2xl bg-forest-50/70 border border-forest-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-forest-800 text-emerald-400">
              <Navigation className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-forest-950">
                Use Current Device Geolocation (GPS)
              </h4>
              <p className="text-[11px] text-forest-700/80">
                Queries atmospheric reanalysis for your exact coordinates with browser permission.
              </p>
            </div>
          </div>

          <Button
            onClick={handleGeoClick}
            variant="secondary"
            size="sm"
            className="bg-emerald-500 hover:bg-emerald-400 text-forest-950 font-bold shrink-0"
          >
            Locate Me
          </Button>
        </div>

        {/* Search Input */}
        <div>
          <Input
            placeholder="Search any global city or neighborhood (e.g. Salt Lake City, Delhi, Paris)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={
              isSearching ? (
                <Loader2 className="w-4 h-4 animate-spin text-forest-600" />
              ) : (
                <Search className="w-4 h-4" />
              )
            }
            autoFocus
          />
          {searchError && (
            <p className="mt-1 text-xs text-amber-600 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{searchError}</span>
            </p>
          )}
        </div>

        {/* Live Search Results */}
        {searchResults.length > 0 && (
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-forest-800 flex items-center gap-1.5">
              <Globe className="w-3 h-3 text-emerald-600" />
              <span>Geocoded Matching Stations</span>
            </span>
            <div className="mt-2 space-y-2 max-h-56 overflow-y-auto pr-1">
              {searchResults.map((item) => (
                <button
                  key={`${item.id}-${item.latitude}`}
                  onClick={() =>
                    handleSelect({
                      name: item.name,
                      admin1: item.admin1,
                      country: item.country,
                      lat: item.latitude,
                      lon: item.longitude,
                    })
                  }
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-charcoal-100 bg-white hover:border-forest-300 hover:bg-canvas text-left transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-forest-50 text-forest-700">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 font-bold text-sm text-charcoal-900">
                        <span>{item.name}</span>
                        {item.admin1 && (
                          <span className="text-xs text-charcoal-500 font-normal">
                            ({item.admin1})
                          </span>
                        )}
                        <span className="text-xs text-charcoal-400 font-normal">
                          • {item.country}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-charcoal-400">
                        {item.latitude.toFixed(3)}°N, {item.longitude.toFixed(3)}°E
                      </span>
                    </div>
                  </div>

                  <span className="text-xs font-semibold text-emerald-700">Select →</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Curated Urban Smog Focus Zones */}
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-400">
            Winter Smog & Inversion Focus Areas
          </span>
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
            {POPULAR_FOCUS_ZONES.map((zone) => {
              const isSelected = currentCityName.includes(zone.name);

              return (
                <button
                  key={`${zone.name}-${zone.country}`}
                  onClick={() => handleSelect(zone)}
                  className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                    isSelected
                      ? 'bg-forest-50 border-forest-500 shadow-sm'
                      : 'bg-white border-charcoal-100 hover:border-charcoal-200 hover:bg-canvas'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`p-1.5 rounded-lg ${
                        isSelected
                          ? 'bg-forest-800 text-white'
                          : 'bg-charcoal-100 text-charcoal-600'
                      }`}
                    >
                      <MapPin className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-bold text-charcoal-900">
                          {zone.name}
                        </span>
                        <span className="text-[11px] text-charcoal-400">
                          ({zone.country})
                        </span>
                      </div>
                      <span className="text-[10px] text-charcoal-500">
                        {zone.tag}
                      </span>
                    </div>
                  </div>

                  {isSelected && <Check className="w-4 h-4 text-forest-800 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
};
