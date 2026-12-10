
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import axios from "axios";

const AuthContext = createContext();

const API = import.meta.env.VITE_API_URL;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Get logged-in user
  const fetchUser = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/user/me`, {
        withCredentials: true,
      });

      setUser(data.user || null);
      return data.user || null;
    } catch (error) {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Check authentication when app starts
  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  // Logout user
  const logout = async () => {
    try {
      await axios.post(
        `${API}/user/sign-out`,
        {},
        { withCredentials: true }
      );

      setUser(null);
    } catch (error) {
      console.error("Logout error:", error);
      throw error;
    }
  };

  const value = {
    user,
    setUser,
    loading,
    fetchUser,
    logout,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook
export const useAuth = () => {
  return useContext(AuthContext);
};
