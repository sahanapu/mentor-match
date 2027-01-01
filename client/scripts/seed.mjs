/**
 * Fills a database through the site's own reducers. Run it after publishing the module.
 *
 *   npm run seed        made-up people for local testing, only on this computer
 *   npm run seed:demo   the fictional mentors, challenges and discussions
 */
import { loadEnv, runnerImport } from 'vite';

const env = {
  ...loadEnv('development', import.meta.dirname + '/..', 'VITE_STDB_'),
  ...process.env,
};
const [host, database] = [env.VITE_STDB_HOST, env.VITE_STDB_DB];
const load = async (file) => (await runnerImport(import.meta.dirname + file)).module;
if (process.argv.includes('demo')) await (await load('/seedDemo.ts')).seedDemo(host, database);
else await (await load('/seed.ts')).seed(host, database);
process.exit(0);
