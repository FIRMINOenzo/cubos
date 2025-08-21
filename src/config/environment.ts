import dotenv from 'dotenv';

dotenv.config();

const getEnvVar = (name: string, defaultValue?: string): string => {
  const value = process.env[name] || defaultValue;
  if (!value) {
    throw new Error(`Variável de ambiente obrigatória não encontrada: ${name}`);
  }
  return value;
};

export const config = {
  port: parseInt(getEnvVar('PORT', '3000'), 10),
  env: getEnvVar('NODE_ENV', 'development'),

  database: {
    host: getEnvVar('DB_HOST', 'localhost'),
    port: parseInt(getEnvVar('DB_PORT', '5432'), 10),
    username: getEnvVar('DB_USERNAME', 'postgres'),
    password: getEnvVar('DB_PASSWORD', 'postgres'),
    database: getEnvVar('DB_DATABASE', 'cubos_db'),
  },

  jwt: {
    secret: getEnvVar('JWT_SECRET'),
    expiresIn: getEnvVar('JWT_EXPIRES_IN', '24h'),
  },

  cors: {
    origin: getEnvVar('CORS_ORIGIN', 'http://localhost:3000'),
  },
} as const;
