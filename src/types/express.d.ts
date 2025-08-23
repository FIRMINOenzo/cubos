import { JwtPayload } from '../services';

declare module 'express' {
  interface Request {
    user?: JwtPayload;
  }
}
