/**
 * YieldCalculator.js
 * 
 * Advanced Yield Prediction Model for Camellia sinensis (Tea).
 * Combines real-time ESP32 soil data, manual survey inputs, and weather API data
 * to estimate "Made Tea (kg) per Hectare per Month".
 */

/**
 * Fetches recent rainfall (last 14 days) and current humidity from Open-Meteo API.
 * 
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @returns {Promise<{rainfall14d: number, humidity: number}>}
 */
export async function fetchWeatherData(lat, lon) {
  try {
    // Open-Meteo provides a free, no-key-required API for weather data.
    // Fetching current humidity and daily precipitation for the past 14 days.
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=relative_humidity_2m&daily=precipitation_sum&past_days=14&forecast_days=1&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Failed to fetch weather data");
    
    const data = await res.json();
    
    // Sum the rainfall from the past 14 days
    const rainfallArray = data.daily?.precipitation_sum || [];
    const rainfall14d = rainfallArray.slice(0, 14).reduce((sum, val) => sum + (val || 0), 0);
    const humidity = data.current?.relative_humidity_2m || 70;

    return { rainfall14d, humidity };
  } catch (error) {
    console.error("Weather API Error:", error);
    // Return fallback realistic default values if API fails
    return { rainfall14d: 45, humidity: 75 };
  }
}

/**
 * Calculates the estimated yield of Made Tea (kg) and generates an analysis report.
 * 
 * @param {Object} params
 * @param {number} params.areaHectares - Total field area in Hectares
 * @param {number} params.bushCount - Total number of active tea bushes
 * @param {Object} params.sensors - ESP32 soil sensor data (N, pH, moisture, etc.)
 * @param {Object} params.weather - Weather data (rainfall14d, humidity)
 * @returns {{ yieldKg: number, potentialKg: number, limitingFactors: string[], recommendation: string }}
 */
export function calculateYieldPrediction({ areaHectares, bushCount, sensors, weather }) {
  // 1. Base Calculation
  // Theoretical maximum: (Bush Count * 0.030 kg) / Area in Hectares
  const BASE_YIELD_PER_BUSH_KG = 0.030;
  const theoreticalMaxYield = (bushCount * BASE_YIELD_PER_BUSH_KG) / (areaHectares || 1); // Avoid division by zero
  
  let nitrogenMultiplier = 1.0;
  let moistureMultiplier = 1.0;
  let phMultiplier = 1.0;
  let limitingFactors = [];
  
  // 2. Nitrogen Multiplier
  // If Total N > 150 mg/kg = 1.0. If < 50 mg/kg = 0.6. Scale linearly in between.
  const nLevel = sensors.nitrogen || 0;
  if (nLevel >= 150) {
    nitrogenMultiplier = 1.0;
  } else if (nLevel <= 50) {
    nitrogenMultiplier = 0.6;
    limitingFactors.push(`severe nitrogen deficiency (${nLevel.toFixed(1)} mg/kg)`);
  } else {
    nitrogenMultiplier = 0.6 + ((nLevel - 50) / 100) * 0.4;
    limitingFactors.push(`sub-optimal nitrogen (${nLevel.toFixed(1)} mg/kg)`);
  }

  // 3. Moisture & Rainfall Multiplier
  // If soil moisture is 45-60% AND 14-day rainfall > 50mm = 1.0. 
  // If soil is < 30% or rainfall < 10mm = 0.5.
  const moisture = sensors.moisture || 0;
  const rainfall = weather.rainfall14d || 0;
  
  if (moisture >= 45 && moisture <= 60 && rainfall > 50) {
    moistureMultiplier = 1.0;
  } else if (moisture < 30 || rainfall < 10) {
    moistureMultiplier = 0.5;
    limitingFactors.push(`severe water stress (moisture: ${moisture.toFixed(1)}%, rain: ${rainfall.toFixed(1)}mm)`);
  } else {
    moistureMultiplier = 0.8; // Intermediate
    limitingFactors.push(`moderate water stress`);
  }

  // 4. pH Multiplier
  // If pH 4.5-5.5 = 1.0. If pH > 6.0 = 0.75 (nutrient lockout).
  const ph = sensors.ph || 5.0;
  if (ph >= 4.5 && ph <= 5.5) {
    phMultiplier = 1.0;
  } else if (ph > 6.0) {
    phMultiplier = 0.75;
    limitingFactors.push(`high soil pH (${ph.toFixed(1)}) causing nutrient lockout`);
  } else {
    phMultiplier = 0.9;
    limitingFactors.push(`non-optimal pH (${ph.toFixed(1)})`);
  }

  // Final predicted yield combining all environmental penalties
  const predictedYield = theoreticalMaxYield * nitrogenMultiplier * moistureMultiplier * phMultiplier;
  
  // Generate intelligent recommendations
  let recommendation = "Maintain current agronomic practices. Conditions are near optimal.";
  
  if (limitingFactors.length > 0) {
    const factorText = limitingFactors.join(" and ");
    let action = [];
    if (ph > 6.0) action.push("applying agricultural sulfur to lower pH");
    if (nLevel < 150) action.push("scheduling a nitrogen-rich NPK top-dressing");
    if (moisture < 45 || rainfall < 50) action.push("initiating supplementary irrigation");
    
    recommendation = `Yield is currently limited by ${factorText}. Consider ${action.join(" and ")} to achieve the maximum potential of ${Math.round(theoreticalMaxYield)} kg.`;
  }

  return {
    yieldKg: Math.round(predictedYield),
    potentialKg: Math.round(theoreticalMaxYield),
    limitingFactors,
    recommendation
  };
}
