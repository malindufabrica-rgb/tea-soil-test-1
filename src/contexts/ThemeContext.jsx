/**
 * ThemeContext — Always dark for industrial telemetry platform.
 * Dark mode is non-negotiable for professional SCADA-style interfaces.
 */
import { createContext, useContext, useEffect } from "react";

const ThemeContext = createContext({ theme: "dark" });

export function ThemeProvider({ children }) {
  // Force dark mode permanently — enforced once on mount
  useEffect(() => {
    document.documentElement.classList.remove("light");
    document.documentElement.classList.add("dark");
    document.documentElement.style.colorScheme = "dark";
  }, []);

  return (
    <ThemeContext.Provider value={{ theme: "dark" }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
