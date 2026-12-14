/**
 * Auth Provider
 *
 * Manages administrator authentication,
 * access tokens, and logout functionality.
 */

import { useState } from "react";
import AuthContext from "./AuthContext";
import { loginAdmin } from "../services/adminService";

export default function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [token, setToken] = useState(null);

  const isAuthenticated = Boolean(admin && token);

  /**
   * Authenticates an administrator.
   *
   * @param {string} username - Administrator username.
   * @param {string} password - Administrator password.
   * @returns {Promise<Object>} Authentication result.
   */
  async function login(username, password) {
    const result = await loginAdmin(username, password);

    setAdmin(result.admin);
    setToken(result.token);

    return result;
  }

  /**
   * Clears the current authentication state.
   */
  function logout() {
    setAdmin(null);
    setToken(null);
  }

  return (
    <AuthContext.Provider
      value={{
        admin,
        token,
        isAuthenticated,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
