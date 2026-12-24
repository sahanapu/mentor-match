/**
 * The one place that connects to SpacetimeDB.
 *
 * `SpacetimeDBProvider` (see main.tsx) uses this builder. The SDK retries with growing
 * delays when the connection drops. Read the status with `useSpacetimeDB().isActive`.
 */
import { DbConnection } from '../module_bindings';
import { clearToken, loadToken, saveToken } from './tokenStore';

function requiredEnv(name: 'VITE_STDB_HOST' | 'VITE_STDB_DB'): string {
  const value = import.meta.env[name];
  if (!value) throw new Error(`${name} is not set. Copy client/.env.example to client/.env.local.`);
  return value;
}

export const connectionBuilder = DbConnection.builder()
  .withUri(requiredEnv('VITE_STDB_HOST'))
  .withDatabaseName(requiredEnv('VITE_STDB_DB'))
  .withToken(loadToken())
  .onConnect((_conn, _identity, token) => saveToken(token));

/** Forget this browser's identity and start over with a new one. Call after `logout`. */
export function resetIdentity(): void {
  clearToken();
  window.location.assign('/');
}
