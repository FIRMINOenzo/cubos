import { injectable } from 'tsyringe';
import { ApiToken } from '../database/entities/ApiToken';
import { AppDataSource } from '../database/data-source';
import { Repository } from 'typeorm';

@injectable()
export class ApiTokenService {
  private readonly repository: Repository<ApiToken>;

  constructor() {
    this.repository = AppDataSource.getRepository(ApiToken);
  }

  async getValidToken(
    provider: string,
    tokenType: string,
  ): Promise<string | null> {
    const token = await this.repository.findOne({
      where: {
        provider,
        tokenType,
        isActive: true,
      },
      order: {
        updatedAt: 'DESC',
      },
    });

    if (!token) {
      return null;
    }

    if (token.expiresAt && token.expiresAt <= new Date()) {
      await this.repository.update(token.id, { isActive: false });
      return null;
    }

    return token.token;
  }

  async saveToken(
    provider: string,
    tokenType: string,
    token: string,
    expiresAt?: Date | null,
    metadata?: Record<string, any>,
  ): Promise<ApiToken> {
    await this.repository.update(
      { provider, tokenType, isActive: true },
      { isActive: false },
    );

    const apiToken = this.repository.create({
      provider,
      tokenType,
      token,
      expiresAt: expiresAt || null,
      metadata: metadata || null,
      isActive: true,
    });

    return await this.repository.save(apiToken);
  }

  async getRefreshToken(provider: string): Promise<string | null> {
    return this.getValidToken(provider, 'refresh_token');
  }

  async getAccessToken(provider: string): Promise<string | null> {
    return this.getValidToken(provider, 'access_token');
  }
}
