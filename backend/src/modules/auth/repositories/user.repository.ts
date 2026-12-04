import { Model } from 'mongoose';
import {
  CreateUserInput,
  IUserRepository,
  UserEntity,
} from '../interfaces/IUserRepository';
import { IUserDocument, UserModel } from '../models/user.model';


export class UserRepository implements IUserRepository {
  constructor(private readonly userModel: Model<IUserDocument> = UserModel) {}

  async findByEmail(email: string): Promise<UserEntity | null> {
    const user = await this.userModel
      .findOne({ email: email.trim().toLowerCase() })
      .exec();
    return user ? this.toEntity(user) : null;
  }

  async findById(id: string): Promise<UserEntity | null> {
    const user = await this.userModel.findById(id).exec();
    return user ? this.toEntity(user) : null;
  }

  async create(data: CreateUserInput): Promise<UserEntity> {
    const created = await this.userModel.create({
      name: data.name,
      email: data.email.trim().toLowerCase(),
      passwordHash: data.passwordHash,
      role: data.role ?? 'user',
    });
    return this.toEntity(created);
  }

  private toEntity(doc: IUserDocument): UserEntity {
    return {
      id: String(doc._id),
      name: doc.name,
      email: doc.email,
      role: doc.role,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }
}
