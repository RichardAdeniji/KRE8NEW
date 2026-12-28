/** Shared commerce constants for KRE8 Drops (frontend). */

/** Delivery is calculated after address — do not use these for pre-checkout totals. */
export const ABUJA_DELIVERY_FEE_KOBO = 500000; // ₦5,000
export const NEAR_DELIVERY_FEE_KOBO = 700000; // ₦7,000
export const FAR_DELIVERY_FEE_KOBO = 800000; // ₦8,000

/** @deprecated Prefer not showing delivery until address; Abuja band only. */
export const FLAT_DELIVERY_FEE_KOBO = ABUJA_DELIVERY_FEE_KOBO;
export const FLAT_DELIVERY_FEE_NAIRA = 5000;

/** Terms version accepted at physical checkout (record with orders when available). */
export const ARTWORK_TERMS_VERSION = '2026-12-28';
