export const SITE = "https://flight-pass.app";
export const PLAY_ID = "com.flight.manager.scanner";

export const escape = (s) => String(s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
