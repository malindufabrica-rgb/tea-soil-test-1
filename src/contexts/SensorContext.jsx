import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { ref, onValue, off } from "firebase/database";
import { db } from "../lib/firebase";
import { useAuth } from "./AuthContext";

const SensorContext = createContext(null);

// Demo/fallback data
const DEMO_SENSORS = {
  moisture: 52.4, // Optimal: 45-60
  temperature: 21.5, // Ambient/soil
  humidity: 82.1, // High humidity for blister blight test
  nitrogen: 68, // Primary for tea
  phosphorus: 25,
  potassium: 42,
  ph: 5.2, // Optimal: 4.5-5.5
  ec: 1.8,
  waterLevel: 45, // Drainage/reservoir
  battery: 87,
  status: "online",
  lastUpdated: Date.now(),
};

export function SensorProvider({ children }) {
  const { user } = useAuth();
  const [sensors, setSensors] = useState(DEMO_SENSORS);
  const [devices, setDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  // Subscribe to real-time sensor data
  useEffect(() => {
    if (!user) { setLoading(false); return; }

    const setDemoDevice = () => {
      setDevices([{
        id: "device_001",
        name: "Field Sensor Alpha",
        location: "North Field",
        firmware: "v2.4.1",
        model: "ESP32-SOIL-PRO",
        wifiSSID: "FarmNet_5G",
        status: "online",
        battery: 87,
        lastSeen: Date.now(),
        ota: { available: true, version: "v2.5.0" },
      }]);
      setSelectedDevice("device_001");
      setLoading(false);
    };

    if (user.uid === "mock-admin") {
      setDemoDevice();
      return;
    }

    // Listen for devices list
    const devicesRef = ref(db, `devices`);
    onValue(devicesRef, (snap) => {
      if (snap.exists()) {
        const data = snap.val();
        const list = Object.entries(data).map(([id, val]) => ({ id, ...val }));
        setDevices(list);
        if (!selectedDevice && list.length > 0) setSelectedDevice(list[0].id);
      } else {
        setDemoDevice();
      }
      setLoading(false);
    }, (error) => {
      console.error("Firebase devices error:", error);
      setDemoDevice();
    });

    return () => off(devicesRef);
  }, [user]);

  // Subscribe to selected device sensor data
  useEffect(() => {
    if (!selectedDevice) return;

    if (user?.uid !== "mock-admin") {
      const sensorRef = ref(db, `sensor_data/${selectedDevice}/current`);
      onValue(sensorRef, (snap) => {
        if (snap.exists()) {
          setSensors({ ...DEMO_SENSORS, ...snap.val(), lastUpdated: Date.now() });
        }
      }, (error) => {
        console.error("Firebase sensor error:", error);
      });
    }

    // Simulate fluctuation every 5s when no real device
    const interval = setInterval(() => {
      setSensors((prev) => ({
        ...prev,
        moisture: Math.min(100, Math.max(0, prev.moisture + (Math.random() - 0.5) * 3)),
        temperature: Math.min(60, Math.max(0, prev.temperature + (Math.random() - 0.5) * 1)),
        humidity: Math.min(100, Math.max(0, prev.humidity + (Math.random() - 0.5) * 2)),
        ec: +(Math.min(10, Math.max(0, prev.ec + (Math.random() - 0.5) * 0.1)).toFixed(2)),
        lastUpdated: Date.now(),
      }));
    }, 5000);

    return () => { 
      if (user?.uid !== "mock-admin") {
        off(ref(db, `sensor_data/${selectedDevice}/current`));
      }
      clearInterval(interval); 
    };
  }, [selectedDevice, user]);

  // Listen to alerts
  useEffect(() => {
    if (!user) return;

    const setDemoAlerts = () => {
      setAlerts([
        { id: "a1", type: "warning", title: "Low Moisture", message: "Field Alpha moisture dropped to 28%", timestamp: Date.now() - 300000, acknowledged: false, severity: "warning" },
        { id: "a2", type: "info", title: "pH Optimal", message: "Soil pH is in optimal range (6.8)", timestamp: Date.now() - 600000, acknowledged: true, severity: "info" },
        { id: "a3", type: "critical", title: "Battery Low", message: "Device battery at 12%", timestamp: Date.now() - 900000, acknowledged: false, severity: "critical" },
      ]);
    };

    if (user.uid === "mock-admin") {
      setDemoAlerts();
      return;
    }

    const alertRef = ref(db, `alerts/${user.uid}`);
    onValue(alertRef, (snap) => {
      if (snap.exists()) {
        const list = Object.entries(snap.val()).map(([id, v]) => ({ id, ...v }));
        setAlerts(list.sort((a, b) => b.timestamp - a.timestamp));
      } else {
        setDemoAlerts();
      }
    }, (error) => {
      console.error("Firebase alerts error:", error);
      setDemoAlerts();
    });

    return () => off(alertRef);
  }, [user]);

  const unacknowledgedCount = alerts.filter((a) => !a.acknowledged).length;

  return (
    <SensorContext.Provider value={{
      sensors, devices, selectedDevice, setSelectedDevice,
      alerts, history, loading, unacknowledgedCount,
    }}>
      {children}
    </SensorContext.Provider>
  );
}

export const useSensor = () => {
  const ctx = useContext(SensorContext);
  if (!ctx) throw new Error("useSensor must be used within SensorProvider");
  return ctx;
};
