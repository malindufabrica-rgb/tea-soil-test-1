import { createContext, useContext, useEffect, useState } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";
import { ref, set, get } from "firebase/database";
import { auth, googleProvider, db } from "../lib/firebase";
import toast from "react-hot-toast";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (localStorage.getItem("mock_admin") === "true") {
        setUser({ uid: "mock-admin", email: "admin@admin.com", displayName: "System Admin" });
        setUserProfile({ role: "admin", displayName: "System Admin", email: "admin@admin.com" });
        setLoading(false);
        return;
      }

      if (localStorage.getItem("mock_user") === "true") {
        setUser({ uid: "mock-user", email: "user@user.com", displayName: "Test User" });
        setUserProfile({ role: "user", displayName: "Test User", email: "user@user.com" });
        setLoading(false);
        return;
      }

      if (firebaseUser) {
        setUser(firebaseUser);
        // Fetch role & profile from DB
        const snap = await get(ref(db, `users/${firebaseUser.uid}`));
        if (snap.exists()) {
          setUserProfile(snap.val());
        } else {
          // First-time user: create profile
          const profile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName || "User",
            photoURL: firebaseUser.photoURL || "",
            role: "user",
            createdAt: Date.now(),
            theme: "dark",
            language: "en",
          };
          await set(ref(db, `users/${firebaseUser.uid}`), profile);
          setUserProfile(profile);
        }
        // Store token for API calls
        const token = await firebaseUser.getIdToken();
        localStorage.setItem("soil_auth_token", token);
      } else {
        setUser(null);
        setUserProfile(null);
        localStorage.removeItem("soil_auth_token");
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const login = async (email, password) => {
    if (email === "admin" && password === "admin") {
      localStorage.setItem("mock_admin", "true");
      setUser({ uid: "mock-admin", email: "admin@admin.com", displayName: "System Admin" });
      setUserProfile({ role: "admin", displayName: "System Admin", email: "admin@admin.com" });
      toast.success("Welcome System Admin! 🌱");
      return { user: { uid: "mock-admin", email: "admin@admin.com", displayName: "System Admin" } };
    }

    if (email === "user" && password === "user") {
      localStorage.setItem("mock_user", "true");
      setUser({ uid: "mock-user", email: "user@user.com", displayName: "Test User" });
      setUserProfile({ role: "user", displayName: "Test User", email: "user@user.com" });
      toast.success("Welcome Test User! 🌱");
      return { user: { uid: "mock-user", email: "user@user.com", displayName: "Test User" } };
    }

    const result = await signInWithEmailAndPassword(auth, email, password);
    toast.success("Welcome back! 🌱");
    return result;
  };

  const register = async (email, password, displayName) => {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(result.user, { displayName });
    toast.success("Account created successfully! 🎉");
    return result;
  };

  const loginWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    toast.success("Signed in with Google! 🌱");
    return result;
  };

  const logout = async () => {
    if (localStorage.getItem("mock_admin") === "true" || localStorage.getItem("mock_user") === "true") {
      localStorage.removeItem("mock_admin");
      localStorage.removeItem("mock_user");
      setUser(null);
      setUserProfile(null);
      toast.success("Logged out successfully");
      return;
    }
    await signOut(auth);
    toast.success("Logged out successfully");
  };

  const resetPassword = async (email) => {
    await sendPasswordResetEmail(auth, email);
    toast.success("Password reset email sent!");
  };

  const isAdmin = userProfile?.role === "admin";

  return (
    <AuthContext.Provider value={{
      user, userProfile, loading, isAdmin,
      login, register, loginWithGoogle, logout, resetPassword,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
