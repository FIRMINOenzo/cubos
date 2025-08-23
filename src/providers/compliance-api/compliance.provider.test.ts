import axios from 'axios';
import { ApiToken } from '../../database/entities/ApiToken';
import { testDataSource } from '../../test/setup';
import { Repository } from 'typeorm';
import { ApiTokenService } from '../../services/api-token.service';
import { ComplianceProvider } from './compliance.provider';
import { container } from 'tsyringe';
import { TOKENS } from '../../config/container';
import { AppError } from '../../utils/errors';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

jest.mock('../../config/environment', () => ({
  config: {
    compliance: {
      baseUrl: 'https://api.compliance.test',
      email: 'test@example.com',
      password: 'test-password',
    },
  },
}));

jest.mock('../../config/container', () => ({
  TOKENS: {
    AccountRepository: Symbol.for('AccountRepository'),
    ApiTokenService: Symbol.for('ApiTokenService'),
    ComplianceProvider: Symbol.for('ComplianceProvider'),
    CreateAccountUseCase: Symbol.for('CreateAccountUseCase'),
  },
}));

const mockGetRepository = jest.fn();
jest.mock('../../database/data-source', () => ({
  AppDataSource: {
    getRepository: () => mockGetRepository() as Repository<ApiToken>,
  },
}));

describe('Compliance Provider', () => {
  let complianceProvider: ComplianceProvider;
  let apiTokenService: ApiTokenService;
  let apiTokenRepository: Repository<ApiToken>;
  let mockPost: jest.MockedFunction<typeof axios.post>;

  beforeEach(async () => {
    apiTokenRepository = testDataSource.getRepository(ApiToken);

    await apiTokenRepository.clear();

    mockGetRepository.mockReturnValue(apiTokenRepository);

    container.clearInstances();

    container.register<ApiTokenService>(TOKENS.ApiTokenService, {
      useClass: ApiTokenService,
    });

    container.register<ComplianceProvider>(TOKENS.ComplianceProvider, {
      useClass: ComplianceProvider,
    });

    apiTokenService = container.resolve(ApiTokenService);
    complianceProvider = container.resolve(ComplianceProvider);

    // eslint-disable-next-line @typescript-eslint/unbound-method
    mockPost = mockedAxios.post;

    jest.clearAllMocks();
  });

  afterEach(async () => {
    jest.clearAllMocks();
    await apiTokenRepository.clear();
    container.clearInstances();
  });

  describe('validateDocument', () => {
    const mockValidateRequest = { document: '12345678901' };
    const documentType = 'cpf';

    describe('with valid token saved', () => {
      it('should validate document successfully with saved token', async () => {
        const accessToken = 'valid-access-token';
        const mockValidateResponse = {
          data: {
            success: true,
            data: {
              document: '12345678901',
              status: 1,
              reason: null,
            },
          },
        };

        await apiTokenService.saveToken(
          'compliance',
          'access_token',
          accessToken,
          new Date(Date.now() + 3600000),
        );

        mockPost.mockResolvedValueOnce(mockValidateResponse);

        const result = await complianceProvider.validateDocument({
          request: mockValidateRequest,
          documentType,
        });

        expect(result).toEqual(mockValidateResponse.data);
        expect(mockPost).toHaveBeenCalledWith(
          'https://api.compliance.test/cpf/validate',
          mockValidateRequest,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          },
        );
        expect(mockPost).toHaveBeenCalledTimes(1);
      });

      it('should validate CNPJ document successfully', async () => {
        const accessToken = 'valid-access-token';
        const cnpjRequest = { document: '12345678000195' };
        const mockValidateResponse = {
          data: {
            success: true,
            data: {
              document: '12345678000195',
              status: 1,
              reason: null,
            },
          },
        };

        await apiTokenService.saveToken(
          'compliance',
          'access_token',
          accessToken,
          new Date(Date.now() + 3600000),
        );

        mockPost.mockResolvedValueOnce(mockValidateResponse);

        const result = await complianceProvider.validateDocument({
          request: cnpjRequest,
          documentType: 'cnpj',
        });

        expect(result).toEqual(mockValidateResponse.data);
        expect(mockPost).toHaveBeenCalledWith(
          'https://api.compliance.test/cnpj/validate',
          cnpjRequest,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          },
        );
      });
    });

    describe('with refresh token', () => {
      it('should refresh token and validate document when access token is expired', async () => {
        const refreshToken = 'valid-refresh-token';
        const newAccessToken = 'new-access-token';
        await apiTokenService.saveToken(
          'compliance',
          'refresh_token',
          refreshToken,
          null,
        );

        const mockRefreshResponse = {
          data: {
            success: true,
            data: {
              accessToken: newAccessToken,
            },
          },
        };

        const mockValidateResponse = {
          data: {
            success: true,
            data: {
              document: '12345678901',
              status: 1,
              reason: null,
            },
          },
        };

        mockPost
          .mockResolvedValueOnce(mockRefreshResponse)
          .mockResolvedValueOnce(mockValidateResponse);

        const result = await complianceProvider.validateDocument({
          request: mockValidateRequest,
          documentType,
        });

        expect(result).toEqual(mockValidateResponse.data);

        expect(mockPost).toHaveBeenCalledWith(
          'https://api.compliance.test/auth/refresh',
          { refreshToken },
        );

        expect(mockPost).toHaveBeenCalledWith(
          'https://api.compliance.test/cpf/validate',
          mockValidateRequest,
          {
            headers: {
              Authorization: `Bearer ${newAccessToken}`,
            },
          },
        );

        expect(mockPost).toHaveBeenCalledTimes(2);

        const savedToken = await apiTokenService.getAccessToken('compliance');
        expect(savedToken).toBe(newAccessToken);
      });

      it('should authenticate from scratch when refresh token fails', async () => {
        const refreshToken = 'invalid-refresh-token';
        const authCode = 'auth-code-123';
        const finalAccessToken = 'final-access-token';
        const finalRefreshToken = 'final-refresh-token';

        await apiTokenService.saveToken(
          'compliance',
          'refresh_token',
          refreshToken,
          null,
        );

        const mockRefreshError = new Error('Invalid refresh token');
        const mockCodeResponse = {
          data: {
            success: true,
            data: {
              userId: 'user-123',
              authCode,
            },
          },
        };

        const mockTokenResponse = {
          data: {
            success: true,
            data: {
              idToken: 'id-token',
              accessToken: finalAccessToken,
              refreshToken: finalRefreshToken,
            },
          },
        };

        const mockValidateResponse = {
          data: {
            success: true,
            data: {
              document: '12345678901',
              status: 1,
              reason: null,
            },
          },
        };

        mockPost
          .mockRejectedValueOnce(mockRefreshError)
          .mockResolvedValueOnce(mockCodeResponse)
          .mockResolvedValueOnce(mockTokenResponse)
          .mockResolvedValueOnce(mockValidateResponse);

        const result = await complianceProvider.validateDocument({
          request: mockValidateRequest,
          documentType,
        });

        expect(result).toEqual(mockValidateResponse.data);

        expect(mockPost).toHaveBeenCalledWith(
          'https://api.compliance.test/auth/refresh',
          { refreshToken },
        );

        expect(mockPost).toHaveBeenCalledWith(
          'https://api.compliance.test/auth/code',
          {
            email: 'test@example.com',
            password: 'test-password',
          },
        );

        expect(mockPost).toHaveBeenCalledWith(
          'https://api.compliance.test/auth/token',
          { authCode },
        );

        expect(mockPost).toHaveBeenCalledWith(
          'https://api.compliance.test/cpf/validate',
          mockValidateRequest,
          {
            headers: {
              Authorization: `Bearer ${finalAccessToken}`,
            },
          },
        );

        expect(mockPost).toHaveBeenCalledTimes(4);

        const savedAccessToken =
          await apiTokenService.getAccessToken('compliance');
        const savedRefreshToken =
          await apiTokenService.getRefreshToken('compliance');
        expect(savedAccessToken).toBe(finalAccessToken);
        expect(savedRefreshToken).toBe(finalRefreshToken);
      });
    });

    describe('authentication from scratch', () => {
      it('should authenticate from scratch when no tokens exist', async () => {
        const authCode = 'auth-code-456';
        const accessToken = 'fresh-access-token';
        const refreshToken = 'fresh-refresh-token';

        const mockCodeResponse = {
          data: {
            success: true,
            data: {
              userId: 'user-456',
              authCode,
            },
          },
        };

        const mockTokenResponse = {
          data: {
            success: true,
            data: {
              idToken: 'id-token',
              accessToken,
              refreshToken,
            },
          },
        };

        const mockValidateResponse = {
          data: {
            success: true,
            data: {
              document: '12345678901',
              status: 1,
              reason: null,
            },
          },
        };

        mockPost
          .mockResolvedValueOnce(mockCodeResponse)
          .mockResolvedValueOnce(mockTokenResponse)
          .mockResolvedValueOnce(mockValidateResponse);

        const result = await complianceProvider.validateDocument({
          request: mockValidateRequest,
          documentType,
        });

        expect(result).toEqual(mockValidateResponse.data);
        expect(mockPost).toHaveBeenCalledTimes(3);

        const savedAccessToken =
          await apiTokenService.getAccessToken('compliance');
        const savedRefreshToken =
          await apiTokenService.getRefreshToken('compliance');
        expect(savedAccessToken).toBe(accessToken);
        expect(savedRefreshToken).toBe(refreshToken);
      });
    });

    describe('error scenarios', () => {
      it('should throw error when document validation API returns success: false', async () => {
        const accessToken = 'valid-access-token';
        await apiTokenService.saveToken(
          'compliance',
          'access_token',
          accessToken,
          new Date(Date.now() + 3600000),
        );

        const mockErrorResponse = {
          data: {
            success: false,
            data: {
              document: '12345678901',
              status: 0,
              reason: 'Invalid document',
            },
          },
        };

        mockPost.mockResolvedValueOnce(mockErrorResponse);

        await expect(
          complianceProvider.validateDocument({
            request: mockValidateRequest,
            documentType,
          }),
        ).rejects.toThrow(new AppError('Invalid document', 400));
      });

      it('should throw error when document status is not 1', async () => {
        const accessToken = 'valid-access-token';
        await apiTokenService.saveToken(
          'compliance',
          'access_token',
          accessToken,
          new Date(Date.now() + 3600000),
        );

        const mockInvalidDocumentResponse = {
          data: {
            success: true,
            data: {
              document: '12345678901',
              status: 2,
              reason: '',
            },
          },
        };

        mockPost.mockResolvedValueOnce(mockInvalidDocumentResponse);

        await expect(
          complianceProvider.validateDocument({
            request: mockValidateRequest,
            documentType,
          }),
        ).rejects.toThrow(new AppError('Invalid document', 400));
      });

      it('should throw error when auth code request fails', async () => {
        const mockCodeError = {
          data: {
            success: false,
            data: {
              userId: null,
              authCode: null,
            },
          },
        };

        mockPost.mockResolvedValueOnce(mockCodeError);

        await expect(
          complianceProvider.validateDocument({
            request: mockValidateRequest,
            documentType,
          }),
        ).rejects.toThrow(new AppError('Failed to get code', 500));
      });

      it('should throw error when token request fails', async () => {
        const authCode = 'valid-auth-code';
        const mockCodeResponse = {
          data: {
            success: true,
            data: {
              userId: 'user-123',
              authCode,
            },
          },
        };

        const mockTokenError = {
          data: {
            success: false,
            data: {
              idToken: null,
              accessToken: null,
              refreshToken: null,
            },
          },
        };

        mockPost
          .mockResolvedValueOnce(mockCodeResponse)
          .mockResolvedValueOnce(mockTokenError);

        await expect(
          complianceProvider.validateDocument({
            request: mockValidateRequest,
            documentType,
          }),
        ).rejects.toThrow(new AppError('Failed to get token', 500));
      });
    });

    describe('integration with ApiTokenService', () => {
      it('should correctly save and retrieve multiple token types', async () => {
        const authCode = 'test-auth-code';
        const accessToken = 'test-access-token';
        const refreshToken = 'test-refresh-token';

        const mockCodeResponse = {
          data: {
            success: true,
            data: {
              userId: 'user-integration',
              authCode,
            },
          },
        };

        const mockTokenResponse = {
          data: {
            success: true,
            data: {
              idToken: 'id-token',
              accessToken,
              refreshToken,
            },
          },
        };

        const mockValidateResponse = {
          data: {
            success: true,
            data: {
              document: '12345678901',
              status: 1,
              reason: null,
            },
          },
        };

        mockPost
          .mockResolvedValueOnce(mockCodeResponse)
          .mockResolvedValueOnce(mockTokenResponse)
          .mockResolvedValueOnce(mockValidateResponse);

        await complianceProvider.validateDocument({
          request: mockValidateRequest,
          documentType,
        });

        const savedAccessToken =
          await apiTokenService.getAccessToken('compliance');
        const savedRefreshToken =
          await apiTokenService.getRefreshToken('compliance');

        expect(savedAccessToken).toBe(accessToken);
        expect(savedRefreshToken).toBe(refreshToken);

        const allTokens = await apiTokenRepository.find({
          where: {
            provider: 'compliance',
            tokenType: 'access_token',
            isActive: true,
          },
        });

        expect(allTokens).toHaveLength(1);
        expect(allTokens[0].expiresAt).not.toBeNull();

        const refreshTokens = await apiTokenRepository.find({
          where: {
            provider: 'compliance',
            tokenType: 'refresh_token',
            isActive: true,
          },
        });

        expect(refreshTokens).toHaveLength(1);
        expect(refreshTokens[0].expiresAt).toBeNull();
      });

      it('should deactivate old tokens when saving new ones', async () => {
        const oldAccessToken = 'old-access-token';
        const oldRefreshToken = 'old-refresh-token';

        await apiTokenService.saveToken(
          'compliance',
          'access_token',
          oldAccessToken,
          new Date(Date.now() - 3600000),
        );

        await apiTokenService.saveToken(
          'compliance',
          'refresh_token',
          oldRefreshToken,
          null,
        );

        const authCode = 'new-auth-code';
        const newAccessToken = 'new-access-token';
        const newRefreshToken = 'new-refresh-token';

        const mockRefreshError = new Error('Invalid refresh token');
        const mockCodeResponse = {
          data: {
            success: true,
            data: {
              userId: 'user-deactivate',
              authCode,
            },
          },
        };

        const mockTokenResponse = {
          data: {
            success: true,
            data: {
              idToken: 'id-token',
              accessToken: newAccessToken,
              refreshToken: newRefreshToken,
            },
          },
        };

        const mockValidateResponse = {
          data: {
            success: true,
            data: {
              document: '12345678901',
              status: 1,
              reason: null,
            },
          },
        };

        mockPost
          .mockRejectedValueOnce(mockRefreshError)
          .mockResolvedValueOnce(mockCodeResponse)
          .mockResolvedValueOnce(mockTokenResponse)
          .mockResolvedValueOnce(mockValidateResponse);

        await complianceProvider.validateDocument({
          request: mockValidateRequest,
          documentType,
        });

        const allAccessTokens = await apiTokenRepository.find({
          where: {
            provider: 'compliance',
            tokenType: 'access_token',
          },
          order: { createdAt: 'ASC' },
        });

        const allRefreshTokens = await apiTokenRepository.find({
          where: {
            provider: 'compliance',
            tokenType: 'refresh_token',
          },
          order: { createdAt: 'ASC' },
        });

        expect(allAccessTokens).toHaveLength(2);
        expect(allAccessTokens[0].token).toBe(oldAccessToken);
        expect(allAccessTokens[0].isActive).toBe(false);
        expect(allAccessTokens[1].token).toBe(newAccessToken);
        expect(allAccessTokens[1].isActive).toBe(true);

        expect(allRefreshTokens).toHaveLength(2);
        expect(allRefreshTokens[0].token).toBe(oldRefreshToken);
        expect(allRefreshTokens[0].isActive).toBe(false);
        expect(allRefreshTokens[1].token).toBe(newRefreshToken);
        expect(allRefreshTokens[1].isActive).toBe(true);
      });
    });
  });
});
