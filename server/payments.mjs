/** Gateway adapters must keep all secrets server-side. No provider is connected.
 * An implementation supplies createCheckout(order), verifyWebhook(rawBody, headers),
 * and parseVerifiedEvent(event). Verify signatures with the official provider SDK,
 * match stored amount/currency/order, and persist unique event IDs transactionally.
 * Browser redirects are never payment evidence. See README before enabling.
 */
export const gatewayAdapters = new Map();
