import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { config } from '../config/environment';
import { Logger } from '../utils/logs/logger';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: config.database.host,
  port: config.database.port,
  username: config.database.username,
  password: config.database.password,
  database: config.database.database,
  synchronize: false,
  logging: config.env === 'development',
  entities: [__dirname + '/entities/**/*.ts'],
  migrations: [__dirname + '/migrations/**/*.ts'],
});

export const initializeDatabase = async (): Promise<void> => {
  try {
    await AppDataSource.initialize();
    console.log('✅ Conexão com o banco de dados estabelecida com sucesso!');
  } catch (error) {
    console.log(error);
    Logger.error('Erro ao conectar com o banco de dados:', { error });
    process.exit(1);
  }
};

export const closeDatabase = async (): Promise<void> => {
  try {
    await AppDataSource.destroy();
    console.log('✅ Conexão com o banco de dados fechada com sucesso!');
  } catch (error) {
    console.error('❌ Erro ao fechar conexão com o banco de dados:', error);
  }
};
