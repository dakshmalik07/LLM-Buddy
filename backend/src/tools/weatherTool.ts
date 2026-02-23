// Uses Open-Meteo — completely free, no API key required
// Docs: https://open-meteo.com/en/docs

export interface WeatherResult {
    city: string;
    temperature: number;
    feelsLike: number;
    humidity: number;
    windSpeed: number;
    condition: string;
    unit: string;
}

const WMO_CODES: Record<number, string> = {
    0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Foggy', 48: 'Icy fog', 51: 'Light drizzle', 53: 'Moderate drizzle',
    55: 'Dense drizzle', 61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
    71: 'Slight snow', 73: 'Moderate snow', 75: 'Heavy snow',
    80: 'Slight showers', 81: 'Moderate showers', 82: 'Violent showers',
    95: 'Thunderstorm', 99: 'Thunderstorm with hail',
};

export async function runWeather(args: { city: string }): Promise<WeatherResult> {
    const { city } = args;

    // Step 1: Geocode city name -> lat/lon
    const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
    );
    const geoData = await geoRes.json() as any;

    if (!geoData.results || geoData.results.length === 0) {
        throw new Error(`City "${city}" not found. Please try a different city name.`);
    }

    const { latitude, longitude, name } = geoData.results[0];

    // Step 2: Get current weather
    const weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
        `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code` +
        `&temperature_unit=celsius`
    );
    const weatherData = await weatherRes.json() as any;
    const current = weatherData.current;

    return {
        city: name,
        temperature: Math.round(current.temperature_2m),
        feelsLike: Math.round(current.apparent_temperature),
        humidity: current.relative_humidity_2m,
        windSpeed: Math.round(current.wind_speed_10m),
        condition: WMO_CODES[current.weather_code] ?? 'Unknown',
        unit: '°C',
    };
}
