/**
 * PRECISION TEA INTELLIGENCE PLATFORM
 * Core Intelligence Module: AI Agronomist & Soil Health Engine
 * 
 * This engine transforms raw ESP32 telemetry into actionable, enterprise-grade intelligence.
 * It features dynamic physiological scoring specifically tuned for Camellia sinensis (Tea).
 */

export class SoilHealthEngine {
  /**
   * Generates a comprehensive AI Soil Health Score (0-100)
   * 90-100 = Excellent, 70-89 = Stable, 50-69 = Warning, <50 = Critical
   */
  static calculateHealthIndex(telemetry) {
    if (!telemetry) return { score: 0, status: 'Critical', explanations: ['No telemetry available.'] };
    
    const { moisture, ph, nitrogen, phosphorus, potassium, ec, temperature } = telemetry;
    let score = 0;
    let weight = 0;
    const explanations = [];

    // 1. Moisture Priority (Tea requires well-drained, consistent moisture)
    if (moisture !== undefined) {
      if (moisture >= 45 && moisture <= 60) { score += 100; explanations.push('Optimal moisture levels detected.'); }
      else if (moisture >= 40 && moisture <= 75) { score += 60; explanations.push('Moisture is within acceptable variance.'); }
      else { score += 20; explanations.push(moisture < 40 ? 'Severe moisture deficit. Irrigation recommended.' : 'Waterlogging detected. Root rot risk elevated.'); }
      weight += 1.5; // High weight for tea
    }

    // 2. pH Priority (Tea requires acidic soil: 4.5 - 5.5 is optimal)
    if (ph !== undefined) {
      if (ph >= 4.5 && ph <= 5.5) { score += 100; explanations.push('pH is in optimal acidic range for tea cultivation.'); }
      else if (ph >= 4.0 && ph <= 5.8) { score += 60; explanations.push('pH is drifting but stable.'); }
      else { score += 10; explanations.push('Critical pH imbalance. Nutrient lockout imminent.'); }
      weight += 2.0; // Highest weight
    }

    // 3. Nitrogen (Crucial for leaf growth)
    if (nitrogen !== undefined) {
      if (nitrogen >= 35 && nitrogen <= 80) { score += 100; }
      else if (nitrogen >= 25) { score += 60; explanations.push('Nitrogen levels sub-optimal. Monitor vegetative growth.'); }
      else { score += 20; explanations.push('Critical Nitrogen depletion detected.'); }
      weight += 1.5;
    }

    // 4. EC (Salinity & Nutrient availability)
    if (ec !== undefined) {
      if (ec >= 1.0 && ec <= 2.5) { score += 100; }
      else if (ec >= 0.5 && ec <= 3.0) { score += 60; }
      else { score += 20; explanations.push('Abnormal conductivity detected. Verify fertilizer concentrations.'); }
      weight += 1.0;
    }

    const finalScore = weight > 0 ? Math.round(score / weight) : 0;
    
    let status = 'Critical';
    if (finalScore >= 90) status = 'Excellent';
    else if (finalScore >= 70) status = 'Stable';
    else if (finalScore >= 50) status = 'Warning';

    return { score: finalScore, status, explanations };
  }
}

/**
 * Disease Intelligence System
 * Specialized for forecasting Blister Blight (Exobasidium vexans)
 */
export class DiseaseForecaster {
  static assessBlisterBlightRisk(telemetry, history = []) {
    if (!telemetry.temperature || !telemetry.moisture) return { risk: 'Unknown', probability: 0 };
    
    let probability = 0;
    const { temperature, moisture } = telemetry;

    // Blister blight thrives in cool, humid/wet conditions
    // Temp: 15°C - 25°C is high risk
    if (temperature >= 15 && temperature <= 25) {
      probability += 40;
    } else if (temperature > 25 && temperature <= 28) {
      probability += 10;
    }

    // High soil moisture implies high humidity/recent rain
    if (moisture >= 65) {
      probability += 40;
    } else if (moisture >= 55) {
      probability += 20;
    }

    // Time-series trend (mock logic for demonstration)
    if (history.length > 3) {
      const sustainedMoisture = history.every(h => h.moisture > 60);
      if (sustainedMoisture) probability += 20;
    }

    let risk = 'Low';
    if (probability >= 75) risk = 'Critical';
    else if (probability >= 50) risk = 'High';
    else if (probability >= 30) risk = 'Moderate';

    return { 
      risk, 
      probability: Math.min(100, probability),
      recommendation: risk === 'Critical' 
        ? "IMMEDIATE ACTION: Initiate preventive fungicide protocol. High likelihood of spore germination." 
        : risk === 'High' 
          ? "WARNING: Environmental triggers met. Increase monitoring of lower canopy."
          : "Conditions currently unfavorable for outbreak."
    };
  }
}
