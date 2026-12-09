import React, { createContext, useContext, useState, useEffect } from 'react';

const AdminAuthContext = createContext(null);

const STORAGE_KEY = 'riha_admin_session';

export function AdminAuthProvider({ children }) {
  const [adminUser, setAdminUser] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch (e) {
      return null;
    }
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Sync to localStorage
  useEffect(() => {
    try {
      if (adminUser) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(adminUser));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {
      console.error('Failed to sync admin auth to storage:', e);
    }
  }, [adminUser]);

  const login = async (username, password) => {
    setLoading(true);
    setError(null);

    const cleanUser = String(username || '').trim().toLowerCase();
    const cleanPwd = String(password || '');

    try {
      // 1. Try server backend if available
      let backendReached = false;
      try {
        const response = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: cleanUser, password: cleanPwd })
        });
        if (response.status < 500) {
          backendReached = true;
        }
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.admin) {
            const userObj = {
              id: data.admin.id || 'usr_01',
              name: data.admin.name || (data.admin.role === 'owner' ? 'Salon Owner' : 'Staff Member'),
              username: data.admin.username || cleanUser,
              email: data.admin.email || (cleanUser.includes('@') ? cleanUser : `${cleanUser}@rihamirrormagic.com`),
              role: data.admin.role || 'owner',
              permissions: data.admin.permissions || null,
              token: data.adminToken
            };
            setAdminUser(userObj);
            setLoading(false);
            return { success: true, user: userObj };
          }
        } else if (response.status < 500) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error || 'Invalid credentials.');
        }
      } catch (err) {
        if (backendReached) {
          throw err;
        }
        // Backend offline -> fallback to client-side credential checks
      }

      // 2. Fallback to client-side credential verification
      // Owner account
      if (
        (cleanUser === 'admin' || cleanUser === 'admin@rihamirrormagic.com' || cleanUser === 'owner') &&
        (cleanPwd === 'Admin@Riha2026' || cleanPwd === 'admin123')
      ) {
        const ownerUser = {
          id: 'usr_owner_01',
          name: 'Salon Owner',
          username: 'admin',
          email: 'admin@rihamirrormagic.com',
          role: 'owner',
          token: 'adm_token_' + Date.now()
        };
        setAdminUser(ownerUser);
        setLoading(false);
        return { success: true, user: ownerUser };
      }

      // Staff account
      if (
        (cleanUser === 'staff' || cleanUser === 'staff@rihamirrormagic.com') &&
        (cleanPwd === 'Staff@Riha2026' || cleanPwd === 'staff123')
      ) {
        const staffUser = {
          id: 'usr_staff_01',
          name: 'Front Desk Staff',
          username: 'staff',
          email: 'staff@rihamirrormagic.com',
          role: 'staff',
          token: 'stf_token_' + Date.now()
        };
        setAdminUser(staffUser);
        setLoading(false);
        return { success: true, user: staffUser };
      }

      throw new Error('Invalid credentials. Please enter valid admin or staff credentials.');
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return { success: false, error: err.message };
    }
  };

  const logout = () => {
    const token = adminUser?.token;
    if (token) {
      fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => {});
    }
    setAdminUser(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  const updateAdminUser = (updates) => {
    setAdminUser((prev) => {
      if (!prev) return prev;
      return { ...prev, ...updates };
    });
  };

  // Keep session valid and Staff permissions synced live from backend
  useEffect(() => {
    if (!adminUser?.token) return;
    let active = true;
    const syncMe = async () => {
      try {
        const resp = await fetch('/api/admin/me', {
          headers: { Authorization: `Bearer ${adminUser.token}` }
        });
        if (resp.status === 401 && active) {
          // Stale or invalid token (e.g., old client fallback token) -> require clean login
          setAdminUser(null);
          localStorage.removeItem(STORAGE_KEY);
          return;
        }
        if (resp.ok && active) {
          const data = await resp.json();
          if (data.admin) {
            setAdminUser((prev) =>
              prev
                ? {
                    ...prev,
                    name: data.admin.name || prev.name,
                    username: data.admin.username || prev.username,
                    email: data.admin.email || prev.email,
                    role: data.admin.role || prev.role,
                    permissions: data.admin.permissions || null
                  }
                : prev
            );
          }
        }
      } catch {
        // Ignore transient network errors
      }
    };
    syncMe();
    const id = setInterval(syncMe, 10000);
    window.addEventListener('focus', syncMe);
    return () => {
      active = false;
      clearInterval(id);
      window.removeEventListener('focus', syncMe);
    };
  }, [adminUser?.token]);

  const isOwner = adminUser?.role === 'owner' || adminUser?.role === 'admin';
  const isStaff = adminUser?.role === 'staff';
  const canManageAttendance = isOwner;

  const hasPermission = (permKey) => {
    if (isOwner) return true;
    if (!permKey) return true;
    const perms = adminUser?.permissions;
    if (!perms || typeof perms !== 'object') return true;
    return perms[permKey] !== false;
  };

  return (
    <AdminAuthContext.Provider
      value={{
        adminUser,
        role: adminUser?.role || null,
        isOwner,
        isStaff,
        canManageAttendance,
        hasPermission,
        isAuthenticated: !!adminUser,
        loading,
        error,
        login,
        logout,
        updateAdminUser
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
}
