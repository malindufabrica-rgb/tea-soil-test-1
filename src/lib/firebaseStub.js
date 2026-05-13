/**
 * Stub for Firebase Realtime Database / Firestore listener.
 * Replace this implementation with your actual Firebase config later.
 */
export const listenToFirebaseTelemetry = (onData, onError) => {
  console.log("Initializing Cloud DB Listener (Stub)...");

  // Simulate network delay
  const timer = setTimeout(() => {
    // Simulated initial data payload from cloud
    onData({
      valid: true,
      moisture: 45.2,
      temperature: 24.5,
      ph: 5.2,
      ec: 1.2,
      tds: 600,
      nitrogen: 120,
      phosphorus: 40,
      potassium: 150,
      npk_saturated: false,
      scanning: false,
      countdown: 0,
      message: "Cloud Sync Active",
      uptime: 3600,
      timestamp: new Date().toISOString(),
      calib_n: 1.0,
      calib_p: 1.0,
      calib_k: 1.0,
      dilution_factor: 1,
      estimate_organic: false,
      enable_science: true,
      mineralized_n: 18.0,
      corrected_nitrogen: 138.0,
      nitrogen_confidence: 2,
      temp_factor: 1.0,
      moisture_factor: 1.0,
      mineralization_rate: 0.15,
      mode: "scientific"
    });
  }, 1500);

  // Return unsubscribe function
  return () => {
    console.log("Unsubscribing from Cloud DB...");
    clearTimeout(timer);
  };
};

/**
 * Stub for sending a command to the Cloud Database queue.
 * This simulates a 2-4 second round trip to the ESP32 via Firebase.
 */
export const sendFirebaseCommand = (payload) => {
  console.log("Writing to /device_commands:", payload);
  return new Promise((resolve, reject) => {
    // Simulate network delay and ESP32 processing time
    setTimeout(() => {
      console.log(`Command ${payload.command} EXECUTED by ESP32.`);
      resolve({ ...payload, status: "EXECUTED" });
    }, 2500);
  });
};
