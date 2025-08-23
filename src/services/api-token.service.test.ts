import { ApiToken } from '../database/entities/ApiToken';
import { testDataSource } from '../test/setup';
import { Repository } from 'typeorm';

const mockGetRepository = jest.fn();
jest.mock('../database/data-source', () => ({
  AppDataSource: {
    getRepository: mockGetRepository,
  },
}));

import { ApiTokenService } from './api-token.service';

describe('ApiTokenService - Testes Integrados', () => {
  let apiTokenService: ApiTokenService;
  let apiTokenRepository: Repository<ApiToken>;

  beforeEach(async () => {
    apiTokenRepository = testDataSource.getRepository(ApiToken);

    await apiTokenRepository.clear();

    jest.clearAllMocks();

    mockGetRepository.mockReturnValue(apiTokenRepository);

    apiTokenService = new ApiTokenService();
  });

  afterEach(async () => {
    jest.clearAllMocks();

    // Limpeza adicional após cada teste
    await apiTokenRepository.clear();
  });

  describe('saveToken', () => {
    it('should save a new token correctly', async () => {
      const provider = 'compliance';
      const tokenType = 'access_token';
      const token = 'test-token-123';
      const expiresAt = new Date(Date.now() + 3600000);
      const metadata = { userId: '123', scope: 'read' };

      const result = await apiTokenService.saveToken(
        provider,
        tokenType,
        token,
        expiresAt,
        metadata,
      );

      expect(result).toBeInstanceOf(ApiToken);
      expect(result.provider).toBe(provider);
      expect(result.tokenType).toBe(tokenType);
      expect(result.token).toBe(token);
      expect(result.expiresAt).toEqual(expiresAt);
      expect(result.metadata).toEqual(metadata);
      expect(result.isActive).toBe(true);
      expect(result.id).toBeDefined();
      expect(result.createdAt).toBeInstanceOf(Date);
      expect(result.updatedAt).toBeInstanceOf(Date);
    });

    it('should deactivate old tokens of the same provider and type before saving new one', async () => {
      const provider = 'compliance';
      const tokenType = 'access_token';

      const firstToken = await apiTokenService.saveToken(
        provider,
        tokenType,
        'first-token',
        new Date(Date.now() + 3600000),
      );

      const secondToken = await apiTokenService.saveToken(
        provider,
        tokenType,
        'second-token',
        new Date(Date.now() + 3600000),
      );

      const updatedFirstToken = await apiTokenRepository.findOne({
        where: { id: firstToken.id },
      });

      expect(updatedFirstToken).not.toBeNull();
      expect(updatedFirstToken!.isActive).toBe(false);
      expect(secondToken.isActive).toBe(true);
    });

    it('should save token without expiration when expiresAt is null', async () => {
      const result = await apiTokenService.saveToken(
        'compliance',
        'api_key',
        'permanent-token',
        null,
      );

      expect(result.expiresAt).toBeNull();
      expect(result.isActive).toBe(true);
    });

    it('should save token without metadata when not provided', async () => {
      const result = await apiTokenService.saveToken(
        'compliance',
        'access_token',
        'simple-token',
      );

      expect(result.metadata).toBeNull();
      expect(result.isActive).toBe(true);
    });
  });

  describe('getValidToken', () => {
    it('should return the most recent valid token', async () => {
      const provider = 'compliance';
      const tokenType = 'access_token';
      const tokenValue = 'valid-token-123';

      await apiTokenService.saveToken(
        provider,
        tokenType,
        tokenValue,
        new Date(Date.now() + 3600000),
      );

      const result = await apiTokenService.getValidToken(provider, tokenType);

      expect(result).toBe(tokenValue);
    });

    it('should return null when there are no tokens', async () => {
      const result = await apiTokenService.getValidToken(
        'compliance',
        'access_token',
      );

      expect(result).toBeNull();
    });

    it('should return null and deactivate expired token', async () => {
      const provider = 'compliance';
      const tokenType = 'access_token';
      const expiredDate = new Date(Date.now() - 3600000);

      const savedToken = await apiTokenService.saveToken(
        provider,
        tokenType,
        'expired-token',
        expiredDate,
      );

      const result = await apiTokenService.getValidToken(provider, tokenType);

      expect(result).toBeNull();

      const updatedToken = await apiTokenRepository.findOne({
        where: { id: savedToken.id },
      });
      expect(updatedToken?.isActive).toBe(false);
    });

    it('should return valid token even if there are expired tokens', async () => {
      const provider = 'compliance';
      const tokenType = 'access_token';

      await apiTokenService.saveToken(
        provider,
        tokenType,
        'expired-token',
        new Date(Date.now() - 3600000),
      );

      await new Promise((resolve) => setTimeout(resolve, 10));

      await apiTokenService.saveToken(
        provider,
        tokenType,
        'valid-token',
        new Date(Date.now() + 3600000),
      );

      const result = await apiTokenService.getValidToken(provider, tokenType);

      expect(result).toBe('valid-token');
    });

    it('should return token without expiration', async () => {
      const provider = 'compliance';
      const tokenType = 'api_key';
      const tokenValue = 'permanent-token';

      await apiTokenService.saveToken(provider, tokenType, tokenValue, null);

      const result = await apiTokenService.getValidToken(provider, tokenType);

      expect(result).toBe(tokenValue);
    });

    it('should return null when there are only inactive tokens', async () => {
      const provider = 'compliance';
      const tokenType = 'access_token';

      await apiTokenRepository.save({
        provider,
        tokenType,
        token: 'inactive-token',
        isActive: false,
        expiresAt: new Date(Date.now() + 3600000),
      });

      const result = await apiTokenService.getValidToken(provider, tokenType);

      expect(result).toBeNull();
    });
  });

  describe('getAccessToken', () => {
    it('should return valid access token', async () => {
      const provider = 'compliance';
      const tokenValue = 'access-token-123';

      await apiTokenService.saveToken(
        provider,
        'access_token',
        tokenValue,
        new Date(Date.now() + 3600000),
      );

      const result = await apiTokenService.getAccessToken(provider);

      expect(result).toBe(tokenValue);
    });

    it('should return null when there is no access token', async () => {
      const result = await apiTokenService.getAccessToken('compliance');

      expect(result).toBeNull();
    });
  });

  describe('getRefreshToken', () => {
    it('should return valid refresh token', async () => {
      const provider = 'compliance';
      const tokenValue = 'refresh-token-456';

      await apiTokenService.saveToken(
        provider,
        'refresh_token',
        tokenValue,
        new Date(Date.now() + 7200000),
      );

      const result = await apiTokenService.getRefreshToken(provider);

      expect(result).toBe(tokenValue);
    });

    it('should return null when there is no refresh token', async () => {
      const result = await apiTokenService.getRefreshToken('compliance');

      expect(result).toBeNull();
    });
  });

  describe('Complex scenarios', () => {
    it('should manage multiple providers independently', async () => {
      await apiTokenService.saveToken(
        'compliance',
        'access_token',
        'compliance-token',
        new Date(Date.now() + 3600000),
      );
      await apiTokenService.saveToken(
        'payment',
        'access_token',
        'payment-token',
        new Date(Date.now() + 3600000),
      );
      await apiTokenService.saveToken(
        'notification',
        'access_token',
        'notification-token',
        new Date(Date.now() + 3600000),
      );

      expect(await apiTokenService.getAccessToken('compliance')).toBe(
        'compliance-token',
      );
      expect(await apiTokenService.getAccessToken('payment')).toBe(
        'payment-token',
      );
      expect(await apiTokenService.getAccessToken('notification')).toBe(
        'notification-token',
      );
    });

    it('should manage multiple token types for the same provider', async () => {
      const provider = 'compliance';

      await apiTokenService.saveToken(
        provider,
        'access_token',
        'access-123',
        new Date(Date.now() + 3600000),
      );
      await apiTokenService.saveToken(
        provider,
        'refresh_token',
        'refresh-456',
        new Date(Date.now() + 7200000),
      );
      await apiTokenService.saveToken(provider, 'api_key', 'api-789', null);

      expect(await apiTokenService.getAccessToken(provider)).toBe('access-123');
      expect(await apiTokenService.getRefreshToken(provider)).toBe(
        'refresh-456',
      );
      expect(await apiTokenService.getValidToken(provider, 'api_key')).toBe(
        'api-789',
      );
    });

    it('should handle token expired at exactly the expiration time', async () => {
      const provider = 'compliance';
      const tokenType = 'access_token';
      const now = new Date();

      await apiTokenService.saveToken(
        provider,
        tokenType,
        'expiring-token',
        now,
      );

      await new Promise((resolve) => setTimeout(resolve, 1));

      const result = await apiTokenService.getValidToken(provider, tokenType);

      expect(result).toBeNull();
    });

    it('should maintain correct order when searching tokens by updatedAt DESC', async () => {
      const provider = 'compliance';
      const tokenType = 'access_token';

      await apiTokenService.saveToken(
        provider,
        tokenType,
        'token-1',
        new Date(Date.now() + 3600000),
      );

      await new Promise((resolve) => setTimeout(resolve, 50));

      await apiTokenService.saveToken(
        provider,
        tokenType,
        'token-2',
        new Date(Date.now() + 3600000),
      );

      const result = await apiTokenService.getValidToken(provider, tokenType);

      expect(result).toBe('token-2');
    });
  });
});
