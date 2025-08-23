import axios from 'axios';

jest.mock('axios');
export const mockedAxios = axios as jest.Mocked<typeof axios>;

export const mockGetRepository = jest.fn();

jest.mock('../config/environment', () => ({
  config: {
    compliance: {
      baseUrl: 'https://api.compliance.test',
      email: 'test@example.com',
      password: 'test-password',
    },
    jwt: {
      secret: 'test-secret',
      expiresIn: '1h',
    },
    database: {
      host: 'localhost',
      port: 5432,
      username: 'postgres',
      password: 'postgres',
      database: 'cubos_db',
    },
  },
}));

jest.mock('../database/data-source', () => ({
  AppDataSource: {
    getRepository: mockGetRepository,
    initialize: jest.fn(),
    destroy: jest.fn(),
    isInitialized: true,
  },
}));

jest.mock('../config/container', () => ({
  TOKENS: {
    AccountRepository: Symbol.for('AccountRepository'),
    ApiTokenService: Symbol.for('ApiTokenService'),
    ComplianceProvider: Symbol.for('ComplianceProvider'),
    CreateAccountUseCase: Symbol.for('CreateAccountUseCase'),
    LoginAccountUseCase: Symbol.for('LoginAccountUseCase'),
  },
}));

jest.mock('../services/jwt.service', () => ({
  JwtService: {
    generateToken: jest.fn().mockReturnValue('mock-jwt-token'),
    verifyToken: jest.fn(),
    decodeToken: jest.fn(),
  },
}));

export const clearAllMocksAndInstances = () => {
  jest.clearAllMocks();
  mockGetRepository.mockClear();
  mockedAxios.post.mockClear();
  mockedAxios.get.mockClear();
  mockedAxios.put.mockClear();
  mockedAxios.delete.mockClear();
};
