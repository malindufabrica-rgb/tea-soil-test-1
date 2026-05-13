import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./index.css";
import { Toaster } from "react-hot-toast";
import { ThemeProvider } from "./contexts/ThemeContext";
import { AuthProvider } from "./contexts/AuthContext";
import { SensorProvider } from "./contexts/SensorContext";
import { SensorDataProvider } from "./contexts/SensorDataContext";
import { FieldSurveyProvider } from "./contexts/FieldSurveyContext";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <SensorProvider>
            <SensorDataProvider>
              <FieldSurveyProvider>
                <App />
              </FieldSurveyProvider>
            </SensorDataProvider>
          </SensorProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 4000,
        style: {
          background: "hsl(222 47% 9%)",
          color: "hsl(210 40% 98%)",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: "12px",
          backdropFilter: "blur(20px)",
          fontSize: "14px",
        },
        success: {
          iconTheme: { primary: "#10b981", secondary: "hsl(222 47% 9%)" },
        },
        error: {
          iconTheme: { primary: "#ef4444", secondary: "hsl(222 47% 9%)" },
        },
      }}
    />
  </React.StrictMode>
);
