/** Fills the local database with made-up people. Run `npm run seed` after publishing. */
import { loadEnv, runnerImport } from 'vite';

const env = loadEnv('development', import.meta.dirname + '/..', 'VITE_STDB_');
const { module } = await runnerImport(import.meta.dirname + '/seed.ts');
await module.seed(env.VITE_STDB_HOST, env.VITE_STDB_DB);
process.exit(0);
