import { v2 as cloudinary } from 'cloudinary';
import { AppError } from '../../../common/errors/AppError';
import { env } from '../../../config/env';
import { HTTP_STATUS } from '../../../constants/httpStatus';
import { BLOG_MESSAGES } from '../../../constants/messages';
import type { BlogImageDto, UploadSignatureDto } from '../dtos/blog.dto';
import type { IMediaStorageService } from '../interfaces/IMediaStorageService';

export interface CloudinaryConfig {
  cloudName?: string;
  apiKey?: string;
  apiSecret?: string;
  folder?: string;
  uploadPreset?: string;
  allowedFormats?: string;
  maxFileBytes?: number;
}

interface CloudinaryResourceResult {
  public_id: string;
  secure_url: string;
  resource_type: string;
  format: string;
  bytes: number;
  asset_folder?: string;
}

export class CloudinaryStorageService implements IMediaStorageService {
  private readonly cloudName: string;
  private readonly apiKey: string;
  private readonly apiSecret: string;
  private readonly folder: string;
  private readonly uploadPreset: string;
  private readonly allowedFormats: string;
  private readonly allowedFormatsList: string[];
  private readonly maxFileBytes: number;

  constructor(config: CloudinaryConfig = {}) {
    this.cloudName = config.cloudName ?? env.CLOUDINARY_CLOUD_NAME;
    this.apiKey = config.apiKey ?? env.CLOUDINARY_API_KEY;
    this.apiSecret = config.apiSecret ?? env.CLOUDINARY_API_SECRET;
    this.folder = config.folder ?? env.CLOUDINARY_FOLDER;
    this.uploadPreset = config.uploadPreset ?? env.CLOUDINARY_UPLOAD_PRESET;
    this.allowedFormats =
      config.allowedFormats ?? env.CLOUDINARY_ALLOWED_FORMATS;
    this.allowedFormatsList = this.allowedFormats
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
    this.maxFileBytes = config.maxFileBytes ?? env.CLOUDINARY_MAX_FILE_BYTES;
  }

  generateUploadSignature(userId: string): UploadSignatureDto {
    if (!this.cloudName || !this.apiKey || !this.apiSecret) {
      throw new AppError(
        BLOG_MESSAGES.CLOUDINARY_NOT_CONFIGURED,
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
      );
    }

    const userFolder = this.buildUserFolder(userId);
    const timestamp = Math.round(Date.now() / 1000);
    const paramsToSign: Record<string, string | number> = {
      allowed_formats: this.allowedFormats,
      folder: userFolder,
      timestamp,
      ...(this.uploadPreset ? { upload_preset: this.uploadPreset } : {}),
    };

    const signature = cloudinary.utils.api_sign_request(
      paramsToSign,
      this.apiSecret,
    );

    return {
      uploadUrl: `https://api.cloudinary.com/v1_1/${this.cloudName}/image/upload`,
      cloudName: this.cloudName,
      apiKey: this.apiKey,
      timestamp,
      signature,
      folder: userFolder,
      allowedFormats: this.allowedFormats,
      maxFileBytes: this.maxFileBytes,
      ...(this.uploadPreset ? { uploadPreset: this.uploadPreset } : {}),
    };
  }

  async verifyUploadedImage(
    image: BlogImageDto,
    userId: string,
  ): Promise<BlogImageDto> {
    if (!this.cloudName || !this.apiKey || !this.apiSecret) {
      throw new AppError(
        BLOG_MESSAGES.CLOUDINARY_NOT_CONFIGURED,
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
      );
    }

    const expectedUserFolder = this.buildUserFolder(userId);
    if (!this.hasValidUrlPrefix(image.url)) {
      throw new AppError(
        BLOG_MESSAGES.INVALID_IMAGE_SOURCE,
        HTTP_STATUS.BAD_REQUEST,
        [{ field: 'image', message: BLOG_MESSAGES.INVALID_IMAGE_SOURCE }],
      );
    }

    this.configureClient();

    let resource: CloudinaryResourceResult;
    try {
      resource = (await cloudinary.api.resource(image.publicId, {
        resource_type: 'image',
      })) as CloudinaryResourceResult;
    } catch {
      throw new AppError(
        BLOG_MESSAGES.IMAGE_VERIFICATION_FAILED,
        HTTP_STATUS.BAD_REQUEST,
        [{ field: 'image', message: BLOG_MESSAGES.IMAGE_VERIFICATION_FAILED }],
      );
    }

    const belongsToUser =
      String(resource.public_id).startsWith(`${expectedUserFolder}/`) ||
      resource.asset_folder === expectedUserFolder;

    if (!belongsToUser) {
      throw new AppError(
        BLOG_MESSAGES.INVALID_IMAGE_SOURCE,
        HTTP_STATUS.BAD_REQUEST,
        [{ field: 'image', message: BLOG_MESSAGES.INVALID_IMAGE_SOURCE }],
      );
    }

    const format = String(resource.format ?? '').toLowerCase();
    if (
      resource.resource_type !== 'image' ||
      !this.allowedFormatsList.includes(format)
    ) {
      await this.deleteImageSafely(resource.public_id);
      throw new AppError(
        BLOG_MESSAGES.IMAGE_FORMAT_NOT_ALLOWED,
        HTTP_STATUS.BAD_REQUEST,
        [{ field: 'image', message: BLOG_MESSAGES.IMAGE_FORMAT_NOT_ALLOWED }],
      );
    }

    if (Number(resource.bytes) > this.maxFileBytes) {
      await this.deleteImageSafely(resource.public_id);
      throw new AppError(
        BLOG_MESSAGES.IMAGE_SIZE_EXCEEDED,
        HTTP_STATUS.BAD_REQUEST,
        [{ field: 'image', message: BLOG_MESSAGES.IMAGE_SIZE_EXCEEDED }],
      );
    }

    return {
      url: String(resource.secure_url),
      publicId: String(resource.public_id),
    };
  }

  async deleteImage(publicId: string): Promise<void> {
    if (!this.cloudName || !this.apiKey || !this.apiSecret || !publicId) {
      return;
    }

    this.configureClient();
    await cloudinary.uploader.destroy(publicId);
  }

  private buildUserFolder(userId: string): string {
    return this.folder ? `${this.folder}/${userId}` : userId;
  }

  private hasValidUrlPrefix(url: string): boolean {
    const expectedUrlPrefix = `https://res.cloudinary.com/${this.cloudName}/`;
    return url.startsWith(expectedUrlPrefix);
  }

  private configureClient(): void {
    cloudinary.config({
      cloud_name: this.cloudName,
      api_key: this.apiKey,
      api_secret: this.apiSecret,
    });
  }

  private async deleteImageSafely(publicId: string): Promise<void> {
    try {
      await this.deleteImage(publicId);
    } catch (error) {
      console.error('Failed to clean up rejected Cloudinary image:', error);
    }
  }
}
