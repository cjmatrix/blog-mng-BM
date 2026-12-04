import { NextFunction, Request, Response } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatus';
import { AUTH_MESSAGES } from '../../../constants/messages';
import { RegisterUserDto } from '../dtos/registerUser.dto';
import { IAuthService } from '../interfaces/IAuthService';


export class AuthController {
  constructor(private readonly authService: IAuthService) {}

  register = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const dto = req.body as RegisterUserDto;
      const user = await this.authService.registerUser(dto);

      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        message: AUTH_MESSAGES.USER_REGISTERED,
        data: { user },
      });
    } catch (error) {
      next(error);
    }
  };
}
