export class AuthTokenResponse {
  success: boolean;
  data: {
    idToken: string;
    accessToken: string;
    refreshToken: string;
  };
}
