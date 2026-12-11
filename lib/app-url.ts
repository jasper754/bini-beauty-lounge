export function getPublicAppUrl() {
  const configuredUrl = process.env.APP_URL?.trim() || process.env.NEXT_PUBLIC_APP_URL?.trim();
  let appUrl: URL;
  try {
    appUrl = new URL(configuredUrl ?? "");
  } catch {
    throw new Error("APP_URL (or NEXT_PUBLIC_APP_URL) must be an absolute HTTP or HTTPS URL.");
  }
  if (!["http:", "https:"].includes(appUrl.protocol)) {
    throw new Error("APP_URL (or NEXT_PUBLIC_APP_URL) must use HTTP or HTTPS.");
  }
  return appUrl;
}
