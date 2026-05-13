import { createContext, useContext, useState, useEffect, useRef } from "react";
import { listenToFirebaseTelemetry, sendFirebaseCommand } from "../lib/firebaseStub";

// ESP32 local IP – overridden by VITE_ESP32_IP in production or preview envs.
const espIp = import.meta.env.VITE_ESP32_IP || "192.168.4.1";

const SensorDataContext = createContext();

export const useSensorData = () => useContext(SensorDataContext);

export function SensorDataProvider({ children }) {
  // Connection states: "DISCONNECTED", "CONNECTING", "CONNECTED", "ERROR"
  const [connectionStatus, setConnectionStatus] = useState("DISCONNECTED");
  const [sensorData, setSensorData] = useState({
    enable_science: false,
    estimate_organic: false,
    dilution_factor: 1
  });
  const [errorMessage, setErrorMessage] = useState("");
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncTime, setSyncTime] = useState(null);
  
  // Active connection strategy: null, { type: 'AP' }, { type: 'LAN', config: { ipAddress: 'x.x.x.x' } }, { type: 'CLOUD' }
  const [strategy, setStrategy] = useState(import.meta.env.PROD ? { type: 'CLOUD' } : { type: 'LAN', config: { ipAddress: espIp } });
  const strategyRef = useRef(null); // Ref to avoid stale closures in setInterval
  
  const hasForcedInitialMode = useRef(false);

  const interceptPayload = (payload) => {
    if (!hasForcedInitialMode.current) {
      if (payload.enable_science === true || payload.estimate_organic === true || (payload.dilution_factor !== undefined && payload.dilution_factor !== 1)) {
        sendCommand({ command: "SET_MODE", mode: "normal", organic: false }).catch(err => {
          console.error("Silent override failed:", err);
        });
        payload.enable_science = false;
        payload.estimate_organic = false;
        payload.dilution_factor = 1;
      }
      hasForcedInitialMode.current = true;
    }
    return payload;
  };

  // Connection lifecycle and listeners are strictly handled in the useEffect

  const fetchSensorData = async () => {
    const currentStrategy = strategyRef.current;
    if (currentStrategy?.type === 'AP' || currentStrategy?.type === 'LAN') {
      const targetIp = currentStrategy.type === 'AP' ? espIp : currentStrategy.config.ipAddress;
      await executeFetch(targetIp);
    }
  };

  const executeFetch = async (ip) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    try {
      const res = await fetch(`http://${ip}/data`, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      interceptPayload(json);
      setSensorData(json);
      setConnectionStatus("CONNECTED");
    } catch (err) {
      clearTimeout(timeoutId);
      setConnectionStatus("ERROR");
      setErrorMessage(err.message === "The user aborted a request." ? "Connection Timed Out" : err.message || "Failed to fetch");
    }
  };

  const setConnectionStrategy = (type, config = {}) => {
    const newStrategy = { type, config };
    setStrategy(newStrategy);
    strategyRef.current = newStrategy;
    setConnectionStatus("CONNECTING");
    setErrorMessage("");
    hasForcedInitialMode.current = false;
  };

  const refreshData = async () => {
    await fetchSensorData();
  };

  const sendCommand = async (payload) => {
    if (strategy?.type === 'CLOUD') {
      const cloudPayload = { ...payload, timestamp: Date.now(), status: "PENDING" };
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error("Cloud Command Timeout (10s)")), 10000)
      );

      await Promise.race([
        sendFirebaseCommand(cloudPayload),
        timeoutPromise
      ]);
      
      // Firebase handles real-time updates seamlessly via the existing listener
      return true;

    } else if (strategy?.type === 'AP' || strategy?.type === 'LAN') {
      const targetIp = strategy.type === 'AP' ? espIp : strategy.config.ipAddress;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      
      let endpoint = "";
      let fetchOptions = { method: "POST", signal: controller.signal };

      if (payload.command === "SCAN") {
        endpoint = `http://${targetIp}/scan`;
      } else if (payload.command === "SET_MODE") {
        endpoint = `http://${targetIp}/calibrate`;
        const params = new URLSearchParams();
        if (payload.organic !== undefined) params.append('organic', payload.organic ? 'true' : 'false');
        if (payload.mode !== undefined) params.append('mode', payload.mode);
        fetchOptions.headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
        fetchOptions.body = params.toString();
        fetchOptions.mode = 'no-cors'; // CRITICAL FIX: Tells browser to blindly send data and ignore 303 redirect completely
      } else if (payload.command === "CALIBRATE") {
        endpoint = `http://${targetIp}/calibrate`;
        const params = new URLSearchParams();
        if (payload.targetN !== undefined) params.append('target_n', payload.targetN);
        if (payload.targetP !== undefined) params.append('target_p', payload.targetP);
        if (payload.targetK !== undefined) params.append('target_k', payload.targetK);
        fetchOptions.headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
        fetchOptions.body = params.toString();
        fetchOptions.mode = 'no-cors'; // CRITICAL FIX: Tells browser to blindly send data and ignore 303 redirect completely
      }

      try {
        await fetch(endpoint, fetchOptions);
        clearTimeout(timeoutId);
        
        console.log("Hardware command transmitted successfully.");
        if (payload.command !== "SCAN") {
          // Immediately pull fresh data to update UI
          setTimeout(() => {
            fetchSensorData();
          }, 1000);
        }
        return true;
      } catch (err) {
        clearTimeout(timeoutId);
        // We assume success because 'no-cors' hides the response and causes an opaque abort
        console.log("Command sent, ignoring network redirect transition.");
        if (payload.command !== "SCAN") {
          setTimeout(() => {
            fetchSensorData();
          }, 1000);
        }
        return true;
      }
    }
    throw new Error("No active connection strategy");
  };

  const forceSyncData = async () => {
    if (isSyncing) return;
    setIsSyncing(true);

    const currentStrategy = strategyRef.current;
    if (currentStrategy?.type === 'CLOUD') {
      try {
        await sendCommand({ command: "SCAN" });
        setSyncTime(new Date().toLocaleString());
      } catch (e) {
        setErrorMessage(e.message);
      } finally {
        setIsSyncing(false);
      }
      return;
    }

    if (currentStrategy?.type === 'AP' || currentStrategy?.type === 'LAN') {
      try {
        await sendCommand({ command: "SCAN" });
        setSyncTime(new Date().toLocaleString());
        await fetchSensorData();
      } catch (err) {
        setErrorMessage(err.message);
      } finally {
        setIsSyncing(false);
      }
    }
  };

  const disconnect = () => {
    setStrategy(null);
    strategyRef.current = null;
    setConnectionStatus("DISCONNECTED");
    setSensorData({
      enable_science: false,
      estimate_organic: false,
      dilution_factor: 1
    });
    hasForcedInitialMode.current = false;
  };

  useEffect(() => {
    if (!strategy) return;

    let unsubscribeCloud = null;
    let localInterval = null;

    const initConnection = async () => {
      try {
        if (strategy.type === 'CLOUD') {
          // Setup Firebase Listener ONLY
          unsubscribeCloud = listenToFirebaseTelemetry(
            (data) => {
              interceptPayload(data);
              setSensorData(data);
              setConnectionStatus('CONNECTED'); // Safe to call multiple times if already connected
            },
            (error) => {
              setConnectionStatus('ERROR');
              setErrorMessage(error.message);
            }
          );
        } else if (strategy.type === 'AP' || strategy.type === 'LAN') {
          // Setup Local Polling ONLY
          const targetIp = strategy.type === 'AP' ? espIp : strategy.config.ipAddress;
          await executeFetch(targetIp); 
          setConnectionStatus('CONNECTED');
          localInterval = setInterval(() => {
            executeFetch(targetIp);
          }, 60000); // Strict 60s
        }
      } catch (error) {
        setConnectionStatus('ERROR');
        setErrorMessage(error.message || "Failed to establish connection");
      }
    };

    initConnection();

    // Bulletproof Cleanup prevents ghost listeners and render loops
    return () => {
      if (localInterval) clearInterval(localInterval);
      if (unsubscribeCloud) unsubscribeCloud();
    };
  }, [strategy]); // ONLY re-run if the user literally changes the connection type

  return (
    <SensorDataContext.Provider value={{ 
      sensorData, 
      connectionStatus, 
      strategy, 
      errorMessage,
      isSyncing,
      syncTime,
      setConnectionStrategy, 
      refreshData,
      forceSyncData,
      sendCommand,
      disconnect 
    }}>
      {children}
    </SensorDataContext.Provider>
  );
}
