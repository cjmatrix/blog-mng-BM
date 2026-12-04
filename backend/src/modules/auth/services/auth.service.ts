import { AppError } from '../../../common/errors/AppError';
import { HTTP_STATUS } from '../../../constants/httpStatus';
import { AUTH_MESSAGES } from '../../../constants/messages';
import { RegisterUserDto, UserResponseDto } from '../dtos/registerUser.dto';
import { IAuthService } from '../interfaces/IAuthService';
import { IPasswordHasher } from '../interfaces/IPasswordHasher';
import { IUserRepository, UserEntity } from '../interfaces/IUserRepository';


export class AuthService implements IAuthService {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
  ) {}

  async registerUser(dto: RegisterUserDto): Promise<UserResponseDto> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const existingUser = await this.userRepository.findByEmail(normalizedEmail);
    if (existingUser) {
      throw new AppError(
        AUTH_MESSAGES.EMAIL_ALREADY_REGISTERED,
        HTTP_STATUS.CONFLICT,
        [{ field: 'email', message: AUTH_MESSAGES.EMAIL_ALREADY_IN_USE }],
      );
    }

    const passwordHash = await this.passwordHasher.hash(dto.password);

    const createdUser = await this.userRepository.create({
      name: dto.name.trim(),
      email: normalizedEmail,
      passwordHash,
    });

    return this.toResponseDto(createdUser);
  }

  private toResponseDto(user: UserEntity): UserResponseDto {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
