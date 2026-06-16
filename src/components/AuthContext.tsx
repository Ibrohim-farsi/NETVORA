import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Transaction, WithdrawalRequest } from '../types';
import { useToast } from './ToastContext';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  register: (name: string, email: string, pass: string, confirm: string, refCode?: string) => Promise<{ success: boolean; email?: string; error?: string }>;
  verifyCode: (email: string, code: string) => Promise<{ success: boolean; error?: string }>;
  resendCode: (email: string) => Promise<boolean>;
  logout: () => void;
  becomeDeveloper: () => Promise<boolean>;
  topupWallet: (amount: number, method: string, receiptBase64?: string) => Promise<boolean>;
  purchaseProduct: (productId: string, method: 'wallet' | 'card') => Promise<{ success: boolean; invoiceNumber?: string; error?: string }>;
  requestWithdrawal: (amount: number, details: string) => Promise<{ success: boolean; error?: string }>;
  refreshUser: () => Promise<void>;
  devCodes: Record<string, { code: string; expires: string }>;
  fetchDevCodes: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [devCodes, setDevCodes] = useState<Record<string, { code: string; expires: string }>>({});
  const { showToast } = useToast();

  const fetchDevCodes = async () => {
    try {
      const res = await fetch('/api/dev/get-codes');
      if (res.ok) {
        const data = await res.json();
        setDevCodes(data);
      }
    } catch (e) {
      // Ignored in production
    }
  };

  useEffect(() => {
    const cached = localStorage.getItem('apphub_session_user');
    if (cached) {
      try {
        setUser(JSON.parse(cached));
      } catch (e) {
        localStorage.removeItem('apphub_session_user');
      }
    }
    // Fetch dev codes initially for testing convenience
    fetchDevCodes();
  }, []);

  const refreshUser = async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/admin/users');
      if (res.ok) {
        const users: User[] = await res.json();
        const fresh = users.find(u => u.id === user.id);
        if (fresh) {
          if (fresh.isBanned) {
            showToast(`Account suspended: ${fresh.banReason || 'Policy Violation'}`, 'error');
            logout();
          } else {
            setUser(fresh);
            localStorage.setItem('apphub_session_user', JSON.stringify(fresh));
          }
        }
      }
    } catch (e) {
      console.error('Refresh sessions failed:', e);
    }
  };

  const login = async (email: string, pass: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: pass })
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error };
      }
      setUser(data.user);
      localStorage.setItem('apphub_session_user', JSON.stringify(data.user));
      showToast(`Welcome back, ${data.user.name}!`, 'success');
      return { success: true };
    } catch (e) {
      return { success: false, error: 'Connection failure. Please retry.' };
    }
  };

  const register = async (name: string, email: string, pass: string, confirm: string, refCode?: string) => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password: pass, confirmPassword: confirm, referredBy: refCode })
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error };
      }
      showToast('Account registered! Code dispatched.', 'info');
      fetchDevCodes(); // refresh sandbox code instantly
      return { success: true, email: data.email };
    } catch (e) {
      return { success: false, error: 'Server unavailable. Try again.' };
    }
  };

  const verifyCode = async (email: string, code: string) => {
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code })
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error };
      }
      showToast('Validation successful! Proceed with Login.', 'success');
      fetchDevCodes(); // clear verified code
      return { success: true };
    } catch (e) {
      return { success: false, error: 'Authorization error.' };
    }
  };

  const resendCode = async (email: string) => {
    try {
      const res = await fetch('/api/auth/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      if (res.ok) {
        showToast('A new 6-digit clearance code was dispatched.', 'info');
        fetchDevCodes();
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('apphub_session_user');
    showToast('Signed out of AppHub Market.', 'info');
  };

  const becomeDeveloper = async () => {
    if (!user) return false;
    try {
      const res = await fetch('/api/auth/become-developer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id })
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        localStorage.setItem('apphub_session_user', JSON.stringify(data.user));
        showToast('Your developer license is active.', 'success');
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  };

  const topupWallet = async (amount: number, method: string, receiptBase64?: string) => {
    if (!user) return false;
    try {
      const res = await fetch('/api/wallet/topup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, amount, method, receiptBase64 })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.transaction.status === 'completed') {
          showToast(`Deposited $${amount.toFixed(2)} to your balance.`, 'success');
        } else {
          showToast('Payment receipt uploaded successfully! Pending confirmation.', 'success');
        }
        await refreshUser();
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  };

  const purchaseProduct = async (productId: string, method: 'wallet' | 'card') => {
    if (!user) return { success: false, error: 'Sign in to download or install.' };
    try {
      const res = await fetch('/api/payments/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, productId, paymentMethod: method })
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error };
      }

      await refreshUser();
      showToast('Item purchased! Download unlocked.', 'success');
      return { success: true, invoiceNumber: data.invoiceNumber };
    } catch (e) {
      return { success: false, error: 'Checkout request timed out.' };
    }
  };

  const requestWithdrawal = async (amount: number, details: string) => {
    if (!user) return { success: false, error: 'Unauthorized.' };
    try {
      const res = await fetch('/api/wallet/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ developerId: user.id, amount, paymentDetails: details })
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error };
      }
      await refreshUser();
      showToast('Withdrawal order recorded successfully.', 'success');
      return { success: true };
    } catch (e) {
      return { success: false, error: 'Communication error.' };
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: !!user,
      login,
      register,
      verifyCode,
      resendCode,
      logout,
      becomeDeveloper,
      topupWallet,
      purchaseProduct,
      requestWithdrawal,
      refreshUser,
      devCodes,
      fetchDevCodes
    }}>
      {children}
    </AuthContext.Provider>
  );
}
