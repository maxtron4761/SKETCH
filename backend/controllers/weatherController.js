/**
 * Weather External API Controller
 * Fetches real-time campus weather for Sketch Cafe at BML Munjal University
 * Coordinates: Latitude 28.2464, Longitude 76.8153 (Sidhrawali / Gurugram)
 */

const weatherCodeMap = {
  0: { description: 'Clear sky', icon: '☀️' },
  1: { description: 'Mainly clear', icon: '🌤️' },
  2: { description: 'Partly cloudy', icon: '⛅' },
  3: { description: 'Overcast', icon: '☁️' },
  45: { description: 'Foggy', icon: '🌫️' },
  48: { description: 'Depositing rime fog', icon: '🌫️' },
  51: { description: 'Light drizzle', icon: '🌦️' },
  53: { description: 'Moderate drizzle', icon: '🌦️' },
  55: { description: 'Dense drizzle', icon: '🌧️' },
  61: { description: 'Slight rain', icon: '🌦️' },
  63: { description: 'Moderate rain', icon: '🌧️' },
  65: { description: 'Heavy rain', icon: '🌧️' },
  80: { description: 'Rain showers', icon: '🌦️' },
  95: { description: 'Thunderstorm', icon: '⛈️' },
};

let cachedWeather = null;
let lastFetchTime = 0;
const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes cache

const getCampusWeather = async (req, res) => {
  const now = Date.now();

  // Return cached result if fresh
  if (cachedWeather && now - lastFetchTime < CACHE_DURATION) {
    return res.status(200).json({
      success: true,
      source: 'Cache',
      data: cachedWeather,
    });
  }

  const apiKey = process.env.WEATHER_API_KEY ? process.env.WEATHER_API_KEY.trim() : '';
  const latitude = 28.2464;
  const longitude = 76.8153;

  // Option 1: If OpenWeatherMap API key is provided
  if (apiKey && apiKey !== 'your_openweathermap_api_key_here') {
    try {
      const owmUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=metric&appid=${apiKey}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const response = await fetch(owmUrl, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (response.ok) {
        const json = await response.json();
        const temp = Math.round(json.main.temp);
        const condition = json.weather[0]?.main || 'Pleasant';

        const weatherData = {
          location: 'BML Munjal University, Gurugram',
          temperature: temp,
          unit: '°C',
          condition,
          icon: temp > 28 ? '☀️' : '☕',
          humidity: json.main.humidity,
          windSpeed: json.wind.speed,
          cafeRecommendation:
            temp > 28
              ? 'Beat the heat with our Iced Caramel Latte & Artisanal Cold Brew!'
              : 'Perfect weather for a steaming hot Sketch Espresso or Mysore Dosa!',
          timestamp: new Date().toISOString(),
        };

        cachedWeather = weatherData;
        lastFetchTime = now;

        return res.status(200).json({
          success: true,
          source: 'OpenWeatherMap API',
          data: weatherData,
        });
      }
    } catch (e) {
      console.warn('OpenWeatherMap API fetch error, falling back to Open-Meteo:', e.message);
    }
  }

  // Option 2: Open-Meteo free live API (no API key required)
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Open-Meteo returned status ${response.status}`);
    }

    const json = await response.json();
    const current = json.current || {};
    const code = current.weather_code || 0;
    const weatherInfo = weatherCodeMap[code] || { description: 'Pleasant', icon: '☕' };

    const weatherData = {
      location: 'BML Munjal University, Gurugram',
      temperature: Math.round(current.temperature_2m || 24),
      unit: '°C',
      condition: weatherInfo.description,
      icon: weatherInfo.icon,
      humidity: current.relative_humidity_2m || 50,
      windSpeed: current.wind_speed_10m || 8,
      cafeRecommendation:
        (current.temperature_2m || 24) > 28
          ? 'Beat the heat with our Iced Caramel Latte & Artisanal Cold Brew!'
          : 'Perfect weather for a steaming hot Sketch Espresso or Mysore Dosa!',
      timestamp: new Date().toISOString(),
    };

    cachedWeather = weatherData;
    lastFetchTime = now;

    return res.status(200).json({
      success: true,
      source: 'Open-Meteo Weather API',
      data: weatherData,
    });
  } catch (err) {
    // Graceful fallback if offline or timeout
    const fallbackData = {
      location: 'BML Munjal University, Gurugram',
      temperature: 24,
      unit: '°C',
      condition: 'Sunny & Pleasant',
      icon: '☀️',
      humidity: 48,
      windSpeed: 7,
      cafeRecommendation: 'Fresh slow brews and artisanal parathas ready for you!',
      timestamp: new Date().toISOString(),
      note: 'Offline fallback mode',
    };

    return res.status(200).json({
      success: true,
      source: 'Fallback Cache',
      data: fallbackData,
    });
  }
};

module.exports = {
  getCampusWeather,
};
