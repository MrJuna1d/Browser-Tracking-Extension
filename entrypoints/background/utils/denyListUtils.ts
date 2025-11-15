/**
 * Check if a URL is in the deny list
 * @param url - The URL to check
 * @param denyList - Array of denied domains
 * @returns true if URL should be blocked, false otherwise
 */
export function isUrlInDenyList(url: string, denyList: string[]): boolean {
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.replace(/^www\./, ''); // Remove www. prefix
    
    return denyList.some(deniedDomain => {
      // Check exact match or if hostname ends with denied domain (for subdomains)
      return hostname === deniedDomain || hostname.endsWith('.' + deniedDomain);
    });
  } catch (error) {
    return false;
  }
}

/**
 * Normalize a domain by removing www prefix and converting to lowercase
 * @param domain - Domain to normalize
 * @returns Normalized domain
 */
export function normalizeDomain(domain: string): string {
  return domain.replace(/^www\./, '').toLowerCase();
}
