"use client";

const KEY = "client_access_token";

export function getClientToken(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setClientToken(token: string) {
  try {
    localStorage.setItem(KEY, token);
  } catch {
    // ignore
  }
}

export function clearClientToken() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

