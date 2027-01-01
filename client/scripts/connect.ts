import { DbConnection } from "../src/module_bindings";

/** Only used on this computer. It is public, so no other database may use it. */
export const PASSWORD = "atria dev 2027";

export const isLocal = (host: string) =>
  /^ws:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(host);

/** Each connection is a new browser as far as the server knows, so it can be a new person. */
export function connect(host: string, database: string): Promise<DbConnection> {
  return new Promise((resolve, reject) => {
    DbConnection.builder()
      .withUri(host)
      .withDatabaseName(database)
      .onConnect((connection) => resolve(connection))
      .onConnectError((_context, error) => reject(error))
      .build();
  });
}
