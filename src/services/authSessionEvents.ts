type AuthExpiredListener = () => void;

const listeners = new Set<AuthExpiredListener>();
let expirationNotified = false;

export const subscribeToAuthExpired = (listener: AuthExpiredListener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const notifyAuthExpired = () => {
  if (expirationNotified) return;
  expirationNotified = true;
  listeners.forEach(listener => listener());
};

export const resetAuthExpiration = () => {
  expirationNotified = false;
};
