import { createContext, useContext, useState } from "react";
import toast from "react-hot-toast";

const FieldSurveyContext = createContext();

export function FieldSurveyProvider({ children }) {
  const [location, setLocation] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loadingContext, setLoadingContext] = useState(false);

  const captureEnvironmentalData = async () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }
    
    setLoadingContext(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setLocation({ lat, lon, accuracy: pos.coords.accuracy });
        
        try {
          const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m&daily=precipitation_sum&past_days=14&forecast_days=1&timezone=auto`);
          if (!res.ok) throw new Error("Failed to fetch weather data");
          const data = await res.json();
          
          const rainfallArray = data.daily?.precipitation_sum || [];
          const rainfall14d = rainfallArray.slice(0, 14).reduce((sum, val) => sum + (val || 0), 0);
          
          setWeather({
            temperature: data.current?.temperature_2m || 25,
            humidity: data.current?.relative_humidity_2m || 70,
            rainfall14d
          });
          toast.success("Environmental Data Synced");
        } catch (error) {
          console.error(error);
          toast.error("Weather API failed");
        } finally {
          setLoadingContext(false);
        }
      },
      (err) => {
        setLoadingContext(false);
        toast.error("Failed to capture location.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <FieldSurveyContext.Provider value={{ location, weather, loadingContext, captureEnvironmentalData }}>
      {children}
    </FieldSurveyContext.Provider>
  );
}

export const useFieldSurvey = () => useContext(FieldSurveyContext);
