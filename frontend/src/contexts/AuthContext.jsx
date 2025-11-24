import React, { createContext, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const AuthContext = createContext(null);

// Backend URL from Vite env, with a sensible dev default
const BACKEND_URL =
  import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';

/*
 * This provider should export a `user` context state that is
 * set (to non-null) when:
 *     1. a hard reload happens while a user is logged in.
 *     2. the user just logged in.
 * `user` should be set to null when:
 *     1. a hard reload happens when no users are logged in.
 *     2. the user just logged out.
 */

export const AuthProvider = ({ children }) => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setUser(null);
      return;
    }

    const fetchMe = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/user/me`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          localStorage.removeItem('token');
          setUser(null);
          return;
        }

        // Expected shape: { user: { ... } }
        setUser(data.user);
      } catch (err) {
        console.error('Failed loading /user/me', err);
        localStorage.removeItem('token');
        setUser(null);
      }
    };

    fetchMe();
  }, []);

  /*
   * Logout the currently authenticated user.
   *
   * @remarks This function will always navigate to "/".
   */
  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    navigate('/');
  };

  /**
   * Login a user with their credentials.
   *
   * @remarks Upon success, navigates to "/profile".
   * @param {string} username - The username of the user.
   * @param {string} password - The password of the user.
   * @returns {string} - Upon failure, returns an error message.
   */
  const login = async (username, password) => {
    try {
      const res = await fetch(`${BACKEND_URL}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        // Error format: { message: "the error message" }
        return data.message || 'Login failed';
      }

      const token = data.token;
      localStorage.setItem('token', token);

      // Get the user info after logging in
      const meRes = await fetch(`${BACKEND_URL}/user/me`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const meData = await meRes.json();
      setUser(meData.user);

      navigate('/profile');
      return ''; // no error
    } catch (err) {
      console.error('Network error during login', err);
      return 'Network error during login';
    }
  };

  /**
   * Registers a new user.
   *
   * @remarks Upon success, navigates to "/success".
   * @param {Object} userData - The data of the user to register.
   * @returns {string} - Upon failure, returns an error message.
   */
  const register = async ({ username, firstname, lastname, password }) => {
    try {
      const res = await fetch(`${BACKEND_URL}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          firstname,
          lastname,
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        // Error format: { message: "the error message" }
        return data.message || 'Registration failed';
      }

      navigate('/success');
      return '';
    } catch (err) {
      console.error('Network error during registration', err);
      return 'Network error during registration';
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, register }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};