import axios from 'axios';
import {
  AuthCodeRequest,
  AuthCodeResponse,
  AuthTokenRequest,
  AuthTokenResponse,
  DocumentValidateRequest,
  DocumentValidateResponse,
  RefreshTokenRequest,
  RefreshTokenResponse,
} from './dtos';
import { ApiTokenService } from '../../services/api-token.service';
import { config } from '../../config/environment';

export class ComplianceProvider {
  private readonly BASE_URL = config.compliance.baseUrl;
  private readonly EMAIL = config.compliance.email;
  private readonly PASSWORD = config.compliance.password;
  private readonly PROVIDER_NAME = 'compliance';

  private readonly tokenService: ApiTokenService;

  constructor(tokenService: ApiTokenService) {
    this.tokenService = tokenService;
  }

  private async getCode(request: AuthCodeRequest): Promise<AuthCodeResponse> {
    const response = await axios.post<AuthCodeResponse>(
      `${this.BASE_URL}/auth/code`,
      request,
    );

    if (!response.data.success) {
      throw new Error('Failed to get code');
    }

    return response.data;
  }

  private async getToken(
    request: AuthTokenRequest,
  ): Promise<AuthTokenResponse> {
    const response = await axios.post<AuthTokenResponse>(
      `${this.BASE_URL}/auth/token`,
      request,
    );

    if (!response.data.success) {
      throw new Error('Failed to get token');
    }

    await this.saveTokens({
      accessToken: response.data.data.accessToken,
      refreshToken: response.data.data.refreshToken,
    });

    return response.data;
  }

  private async refreshToken(
    request: RefreshTokenRequest,
  ): Promise<RefreshTokenResponse> {
    const response = await axios.post<RefreshTokenResponse>(
      `${this.BASE_URL}/auth/refresh`,
      request,
    );

    if (!response.data.success) {
      throw new Error('Failed to refresh token');
    }

    await this.tokenService.saveToken(
      this.PROVIDER_NAME,
      'access_token',
      response.data.data.accessToken,
      this.calculateTokenExpiration(),
    );

    return response.data;
  }

  private async saveTokens({
    accessToken,
    refreshToken,
  }: {
    accessToken: string;
    refreshToken: string;
  }): Promise<void> {
    const tokenExpiration = this.calculateTokenExpiration();

    await Promise.all([
      this.tokenService.saveToken(
        this.PROVIDER_NAME,
        'access_token',
        accessToken,
        tokenExpiration,
      ),
      this.tokenService.saveToken(
        this.PROVIDER_NAME,
        'refresh_token',
        refreshToken,
        null,
      ),
    ]);
  }

  private calculateTokenExpiration(): Date {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 1);
    return now;
  }

  private async getValidAccessToken(): Promise<string> {
    const cachedToken = await this.tokenService.getAccessToken(
      this.PROVIDER_NAME,
    );

    if (cachedToken) {
      return cachedToken;
    }

    const refreshToken = await this.tokenService.getRefreshToken(
      this.PROVIDER_NAME,
    );

    if (refreshToken) {
      try {
        const refreshResponse = await this.refreshToken({ refreshToken });
        return refreshResponse.data.accessToken;
      } catch {
        console.warn('Failed to refresh token, will authenticate from scratch');
      }
    }

    return this.authenticateFromScratch();
  }

  private async authenticateFromScratch(): Promise<string> {
    const codeResponse = await this.getCode({
      email: this.EMAIL,
      password: this.PASSWORD,
    });

    const tokenResponse = await this.getToken({
      authCode: codeResponse.data.authCode,
    });

    return tokenResponse.data.accessToken;
  }

  public async validateDocument({
    request,
    documentType,
  }: {
    request: DocumentValidateRequest;
    documentType: 'cpf' | 'cnpj';
  }): Promise<DocumentValidateResponse> {
    const token = await this.getValidAccessToken();

    const response = await axios.post<DocumentValidateResponse>(
      `${this.BASE_URL}/${documentType}/validate`,
      request,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (!response.data.success) {
      throw new Error('Failed to validate document');
    }

    if (response.data.data.status !== 1) {
      throw new Error('Document is not valid');
    }

    return response.data;
  }
}
