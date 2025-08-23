import 'reflect-metadata';
import { setupContainer } from './config/container';
import { createApp } from './app';
import { initializeDatabase, closeDatabase } from './database/data-source';
import { config } from './config/environment';
import { Logger } from './utils/logs/logger';

setupContainer();

async function startServer(): Promise<void> {
  try {
    await initializeDatabase();

    const app = createApp();

    const server = app.listen(config.port, () => {
      console.log(`🚀 Servidor rodando na porta ${config.port}`);
    });

    const gracefulShutdown = (signal: string) => {
      console.log(
        `\n🛑 Recebido sinal ${signal}. Iniciando shutdown graceful...`,
      );

      server.close(() => {
        console.log('✅ Servidor HTTP fechado');

        void closeDatabase();

        console.log('✅ Shutdown completo. Até mais! 👋');
        process.exit(0);
      });

      setTimeout(() => {
        console.error('❌ Forçando shutdown após timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  } catch (error: unknown) {
    Logger.error('Erro ao inicializar o servidor:', { error });
    process.exit(1);
  }
}

void startServer();
