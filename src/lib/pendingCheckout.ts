export interface PendingCheckoutAlert {
  id: string; // ex.: orderId ou tentativa única
  orderCode?: string;
  checkoutUrl?: string;
  createdAt: string;
  unread: boolean;
  message: string;
}

const STORAGE_KEY = "@mimozi_pending_checkout";

export function savePendingCheckout(alert: PendingCheckoutAlert) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(alert));
  window.dispatchEvent(new Event("mimozi:checkout-alert"));
}

export function getPendingCheckout(): PendingCheckoutAlert | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PendingCheckoutAlert) : null;
  } catch {
    return null;
  }
}

export function markCheckoutAlertRead() {
  const current = getPendingCheckout();
  if (!current) return;
  savePendingCheckout({ ...current, unread: false });
}

export function clearPendingCheckout() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event("mimozi:checkout-alert"));
}
