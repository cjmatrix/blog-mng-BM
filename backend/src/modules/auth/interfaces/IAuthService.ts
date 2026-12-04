import { RegisterUserDto, UserResponseDto } from '../dtos/registerUser.dto';


export interface IAuthService {
  registerUser(dto: RegisterUserDto): Promise<UserResponseDto>;
}
