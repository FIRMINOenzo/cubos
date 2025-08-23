import jwt from 'jsonwebtoken';
import { config } from '../config/environment';
import { AppError } from '../utils/errors';

export interface JwtPayload {
  accountId: string;
  document: string;
}

export class JwtService {
  static generateToken(payload: JwtPayload): string {
    return jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });
  }

  static verifyToken(token: string): JwtPayload {
    try {
      const decoded = jwt.verify(token, config.jwt.secret) as JwtPayload;
      return decoded;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Token inválido';
      throw new AppError(`Token inválido: ${errorMessage}`, 401);
    }
  }

  static decodeToken(token: string): JwtPayload | null {
    try {
      const decoded = jwt.decode(token) as JwtPayload;
      return decoded;
    } catch {
      return null;
    }
  }
}
