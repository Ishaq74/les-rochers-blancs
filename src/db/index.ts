import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import { getDeploymentConfig } from '@/core/deployment-config';

const connectionString = process.env.DATABASE_URL ?? import.meta.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL environment variable is required');

const deployment = getDeploymentConfig();

const client = postgres(connectionString, {
  ssl: deployment.ssl,
  max: 10,
  idle_timeout: 30,
  connect_timeout: 10,
});

export const db = drizzle(client, { schema });
