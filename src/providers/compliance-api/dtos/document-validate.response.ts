export class DocumentValidateResponse {
  success: boolean;
  data: {
    document: string;
    status: number;
    reason: string | null;
  };
}
