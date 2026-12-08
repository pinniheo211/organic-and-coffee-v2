/** Resolve a local destination shared by login and the already-signed-in guard. */
export function getSignInDestination(search: string): string {
  const params = new URLSearchParams(search);
  const requested = params.get("next") || params.get("callbackUrl");
  const fallback = "/account";
  if (!requested?.startsWith("/")) return fallback;

  try {
    const base = "https://organic-market.invalid";
    const destination = new URL(requested, base);
    if (destination.origin !== base || /^\/(login|register)(\/|$)/i.test(destination.pathname)) {
      return fallback;
    }
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return fallback;
  }
}
