import type { Model, Types } from 'mongoose';
import type { BlogAuthorDto, ListBlogsQueryDto } from '../dtos/blog.dto';
import type {
  BlogEntity,
  CreateBlogInput,
  IBlogRepository,
  UpdateBlogInput,
} from '../interfaces/IBlogRepository';
import { BlogModel, type IBlogDocument } from '../models/blog.model';

interface PopulatedAuthor {
  _id: Types.ObjectId;
  name: string;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class BlogRepository implements IBlogRepository {
  constructor(private readonly blogModel: Model<IBlogDocument> = BlogModel) {}

  async create(data: CreateBlogInput): Promise<BlogEntity> {
    const created = await this.blogModel.create({
      title: data.title,
      content: data.content,
      image: data.image,
      author: data.authorId,
    });
    const populated = await created.populate('author', 'name');
    return this.toEntity(populated);
  }

  async findById(id: string): Promise<BlogEntity | null> {
    const doc = await this.blogModel
      .findOne({ _id: id, isDeleted: false })
      .populate('author', 'name')
      .exec();
    return doc ? this.toEntity(doc) : null;
  }

  async findAll(
    query: ListBlogsQueryDto,
  ): Promise<{ blogs: BlogEntity[]; total: number }> {
    const filter: Record<string, unknown> = {
      isDeleted: false,
    };

    if (query.authorId) {
      filter.author = query.authorId;
    }

    if (query.search) {
      const safePattern = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [{ title: safePattern }, { content: safePattern }];
    }

    const skip = (query.page - 1) * query.limit;

    const [docs, total] = await Promise.all([
      this.blogModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .populate('author', 'name')
        .exec(),
      this.blogModel.countDocuments(filter).exec(),
    ]);

    return {
      blogs: docs.map((doc) => this.toEntity(doc)),
      total,
    };
  }

  async updateById(
    id: string,
    data: UpdateBlogInput,
  ): Promise<BlogEntity | null> {
    const updated = await this.blogModel
      .findOneAndUpdate(
        { _id: id, isDeleted: false },
        { $set: data },
        { new: true, runValidators: true },
      )
      .populate('author', 'name')
      .exec();
    return updated ? this.toEntity(updated) : null;
  }

  async softDeleteById(id: string): Promise<BlogEntity | null> {
    const deleted = await this.blogModel
      .findOneAndUpdate(
        { _id: id, isDeleted: false },
        { $set: { isDeleted: true, deletedAt: new Date() } },
        { new: true },
      )
      .populate('author', 'name')
      .exec();
    return deleted ? this.toEntity(deleted) : null;
  }

  private toEntity(doc: IBlogDocument): BlogEntity {
    const authorValue = doc.author as unknown as
      | PopulatedAuthor
      | Types.ObjectId;

    let author: BlogAuthorDto;
    if (
      authorValue &&
      typeof authorValue === 'object' &&
      'name' in authorValue
    ) {
      author = {
        id: String(authorValue._id),
        name: authorValue.name,
      };
    } else {
      author = {
        id: String(authorValue),
        name: '',
      };
    }

    return {
      id: String(doc._id),
      title: doc.title,
      content: doc.content,
      image: {
        url: doc.image.url,
        publicId: doc.image.publicId,
      },
      author,
      isDeleted: doc.isDeleted,
      deletedAt: doc.deletedAt,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }
}
