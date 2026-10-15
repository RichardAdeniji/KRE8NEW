import { buildApiUrl } from './api';

function authHeaders() {
  const token = localStorage.getItem('kre8_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function parseJson(res) {
  try {
    return await res.json();
  } catch {
    return { success: false, message: 'Invalid response from server' };
  }
}

export async function fetchBanks() {
  const res = await fetch(buildApiUrl('/drops/wallet/banks'), { headers: authHeaders() });
  return parseJson(res);
}

export async function resolveBankAccount(accountNumber, bankCode) {
  const res = await fetch(buildApiUrl('/drops/wallet/resolve-account'), {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ accountNumber, bankCode }),
  });
  return parseJson(res);
}

export async function getSavedBank() {
  const res = await fetch(buildApiUrl('/drops/wallet/bank'), { headers: authHeaders() });
  return parseJson(res);
}

export async function saveBank(payload) {
  const res = await fetch(buildApiUrl('/drops/wallet/bank'), {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function withdraw(amountKobo) {
  const res = await fetch(buildApiUrl('/drops/wallet/withdraw'), {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(
      amountKobo === undefined ? {} : { amountKobo }
    ),
  });
  return parseJson(res);
}

export async function fetchPayouts({ page = 1, limit = 20 } = {}) {
  const params = new URLSearchParams({ page, limit });
  const res = await fetch(buildApiUrl(`/drops/wallet/payouts?${params}`), {
    headers: authHeaders(),
  });
  return parseJson(res);
}
