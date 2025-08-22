export class AuthCodeResponse {
  success: boolean;
  data: {
    userId: string;
    authCode: string;
  };
}
