export function isWebUrl(value: string) {
  if (!URL.canParse(value)) return false;
  const { protocol, hostname, username, password } = new URL(value);
  return /^https?:$/.test(protocol) && hostname.includes(".") && !username && !password;
}

/** People paste "youtube.com/…" without the scheme. */
export function normalizeWebUrl(value: string) {
  const url = value.trim();
  return !url || url.includes("://") ? url : `https://${url}`;
}

export function siteName(url: string) {
  return new URL(url).hostname.replace(/^www\./, "");
}
