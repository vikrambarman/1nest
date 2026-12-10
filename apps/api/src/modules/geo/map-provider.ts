export type ReverseGeocodeResult = {
  formattedAddress: string;
  city: string | null;
  pincode: string | null;
  landmark: string | null;
  lat: number;
  lng: number;
  provider: string;
};

export interface MapProvider {
  name: string;
  getDirectionsUrl(params: {
    destinationLat?: number | null;
    destinationLng?: number | null;
    destinationAddress?: string | null;
    originLat?: number | null;
    originLng?: number | null;
  }): string | null;
  reverseGeocode(lat: number, lng: number): Promise<ReverseGeocodeResult>;
}

async function nominatimFallback(
  lat: number,
  lng: number
): Promise<ReverseGeocodeResult> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
    lat
  )}&lon=${encodeURIComponent(lng)}&addressdetails=1`;

  const response = await fetch(url, {
    headers: {
      "User-Agent": "1nest-platform/1.0 (ops@1nest.in)",
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    return {
      formattedAddress: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      city: "Ambikapur",
      pincode: null,
      landmark: null,
      lat,
      lng,
      provider: "coordinates",
    };
  }

  const data = (await response.json()) as {
    display_name?: string;
    address?: {
      city?: string;
      town?: string;
      village?: string;
      county?: string;
      postcode?: string;
      suburb?: string;
      neighbourhood?: string;
      road?: string;
    };
  };

  const addr = data.address ?? {};
  const city =
    addr.city || addr.town || addr.village || addr.county || "Ambikapur";
  const landmark = addr.neighbourhood || addr.suburb || addr.road || null;

  return {
    formattedAddress:
      data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
    city,
    pincode: addr.postcode ?? null,
    landmark,
    lat,
    lng,
    provider: "nominatim",
  };
}

class GoogleMapProvider implements MapProvider {
  name = "google";

  getDirectionsUrl(params: {
    destinationLat?: number | null;
    destinationLng?: number | null;
    destinationAddress?: string | null;
    originLat?: number | null;
    originLng?: number | null;
  }): string | null {
    const dest =
      typeof params.destinationLat === "number" &&
      typeof params.destinationLng === "number"
        ? `${params.destinationLat},${params.destinationLng}`
        : params.destinationAddress?.trim();

    if (!dest) return null;

    const url = new URL("https://www.google.com/maps/dir/");
    url.searchParams.set("api", "1");
    url.searchParams.set("destination", dest);
    url.searchParams.set("travelmode", "driving");

    if (
      typeof params.originLat === "number" &&
      typeof params.originLng === "number"
    ) {
      url.searchParams.set("origin", `${params.originLat},${params.originLng}`);
    }

    return url.toString();
  }

  async reverseGeocode(lat: number, lng: number): Promise<ReverseGeocodeResult> {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
    if (!apiKey) {
      return nominatimFallback(lat, lng);
    }

    const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
    url.searchParams.set("latlng", `${lat},${lng}`);
    url.searchParams.set("key", apiKey);

    const res = await fetch(url.toString(), { cache: "no-store" });
    if (!res.ok) {
      return nominatimFallback(lat, lng);
    }

    const json = (await res.json()) as {
      status?: string;
      results?: Array<{
        formatted_address?: string;
        address_components?: Array<{
          long_name: string;
          types: string[];
        }>;
      }>;
    };

    if (json.status !== "OK" || !json.results?.length) {
      return nominatimFallback(lat, lng);
    }

    const top = json.results[0];
    const components = top.address_components ?? [];
    const findComponent = (type: string) =>
      components.find((c) => c.types.includes(type))?.long_name ?? null;

    const city =
      findComponent("locality") ||
      findComponent("administrative_area_level_2") ||
      "Ambikapur";
    const pincode = findComponent("postal_code");
    const landmark =
      findComponent("sublocality_level_1") ||
      findComponent("neighborhood") ||
      findComponent("route");

    return {
      formattedAddress:
        top.formatted_address || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      city,
      pincode,
      landmark,
      lat,
      lng,
      provider: "google",
    };
  }
}

class MapplsProvider implements MapProvider {
  name = "mappls";

  getDirectionsUrl(params: {
    destinationLat?: number | null;
    destinationLng?: number | null;
    destinationAddress?: string | null;
  }): string | null {
    if (
      typeof params.destinationLat === "number" &&
      typeof params.destinationLng === "number"
    ) {
      return `https://maps.mappls.com/direction?destination=${params.destinationLat},${params.destinationLng}`;
    }
    if (params.destinationAddress?.trim()) {
      return `https://maps.mappls.com/search?query=${encodeURIComponent(
        params.destinationAddress.trim()
      )}`;
    }
    return null;
  }

  async reverseGeocode(lat: number, lng: number): Promise<ReverseGeocodeResult> {
    return nominatimFallback(lat, lng);
  }
}

export function getMapProvider(): MapProvider {
  const provider = (process.env.MAP_PROVIDER ?? "google").toLowerCase();
  if (provider === "mappls") {
    return new MapplsProvider();
  }
  return new GoogleMapProvider();
}