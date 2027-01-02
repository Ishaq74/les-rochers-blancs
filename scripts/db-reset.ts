import { runDbResetCommand } from '../src/database/commands/db-reset';

try {
  await runDbResetCommand(process.argv.slice(2));
} catch (error) {
  console.error(`\n❌ ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
