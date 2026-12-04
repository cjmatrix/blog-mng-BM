import type { BlogImageDto, UploadSignatureDto } from '../dtos/blog.dto';

export interface IMediaStorageService {
  generateUploadSignature(userId: string): UploadSignatureDto;
  verifyUploadedImage(
    image: BlogImageDto,
    userId: string,
  ): Promise<BlogImageDto>;
  deleteImage(publicId: string): Promise<void>;
}
