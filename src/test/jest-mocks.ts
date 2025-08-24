import axios from 'axios';

jest.mock('axios');
export const mockedAxios = axios as jest.Mocked<typeof axios>;

jest.mock('../config/environment', () => ({
  config: {
    env: 'test',
    compliance: {
      baseUrl: 'https://api.compliance.test',
      email: 'test@example.com',
      password: 'test-password',
    },
    jwt: {
      secret: 'test-secret',
      expiresIn: '3600000',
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

jest.mock('../services/jwt.service', () => ({
  JwtService: {
    generateToken: jest.fn().mockReturnValue('mock-jwt-token'),
    verifyToken: jest.fn(),
    decodeToken: jest.fn(),
  },
}));

export const clearAllMocksAndInstances = () => {
  jest.clearAllMocks();
  mockedAxios.post.mockClear();
  mockedAxios.get.mockClear();
  mockedAxios.put.mockClear();
  mockedAxios.delete.mockClear();
};
