import type { Model } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import type { IBlogDocument } from '../../src/modules/blogs/models/blog.model';
import { BlogRepository } from '../../src/modules/blogs/repositories/blog.repository';

describe('BlogRepository', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');
  const mockDoc = {
    _id: '507f1f77bcf86cd799439011',
    title: 'Repository Pattern in Express',
    content: 'Descriptive content for repository pattern blog post.',
    image: {
      url: 'https://res.cloudinary.com/demo/image/upload/v1/blog-mng/posts/img1.jpg',
      publicId: 'blog-mng/posts/img1',
    },
    author: {
      _id: '507f1f77bcf86cd799439099',
      name: 'Alice',
    },
    isDeleted: false,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  it('create stores blog and populates author name without email', async () => {
    const populate = vi.fn().mockResolvedValue(mockDoc);
    const create = vi.fn().mockResolvedValue({ populate });
    const mockModel = { create } as unknown as Model<IBlogDocument>;

    const repository = new BlogRepository(mockModel);
    const result = await repository.create({
      title: 'Repository Pattern in Express',
      content: 'Descriptive content for repository pattern blog post.',
      image: mockDoc.image,
      authorId: '507f1f77bcf86cd799439099',
    });

    expect(create).toHaveBeenCalledWith({
      title: 'Repository Pattern in Express',
      content: 'Descriptive content for repository pattern blog post.',
      image: mockDoc.image,
      author: '507f1f77bcf86cd799439099',
    });
    expect(populate).toHaveBeenCalledWith('author', 'name');
    expect(result).toEqual({
      id: '507f1f77bcf86cd799439011',
      title: mockDoc.title,
      content: mockDoc.content,
      image: mockDoc.image,
      author: {
        id: '507f1f77bcf86cd799439099',
        name: 'Alice',
      },
      isDeleted: false,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    });
    expect(result.author).not.toHaveProperty('email');
  });

  it('findById filters out soft-deleted documents', async () => {
    const exec = vi.fn().mockResolvedValue(mockDoc);
    const populate = vi.fn().mockReturnValue({ exec });
    const findOne = vi.fn().mockReturnValue({ populate });
    const mockModel = { findOne } as unknown as Model<IBlogDocument>;

    const repository = new BlogRepository(mockModel);
    const result = await repository.findById('507f1f77bcf86cd799439011');

    expect(findOne).toHaveBeenCalledWith({
      _id: '507f1f77bcf86cd799439011',
      isDeleted: false,
    });
    expect(result?.id).toBe('507f1f77bcf86cd799439011');
  });

  it('findAll filters isDeleted: false, applies search and pagination, and returns total count', async () => {
    const execFind = vi.fn().mockResolvedValue([mockDoc]);
    const populate = vi.fn().mockReturnValue({ exec: execFind });
    const limit = vi.fn().mockReturnValue({ populate });
    const skip = vi.fn().mockReturnValue({ limit });
    const sort = vi.fn().mockReturnValue({ skip });
    const find = vi.fn().mockReturnValue({ sort });

    const execCount = vi.fn().mockResolvedValue(1);
    const countDocuments = vi.fn().mockReturnValue({ exec: execCount });

    const mockModel = {
      find,
      countDocuments,
    } as unknown as Model<IBlogDocument>;
    const repository = new BlogRepository(mockModel);

    const result = await repository.findAll({
      page: 2,
      limit: 5,
      search: 'express',
    });

    expect(find).toHaveBeenCalledWith({
      isDeleted: false,
      $or: [{ title: /express/i }, { content: /express/i }],
    });
    expect(skip).toHaveBeenCalledWith(5);
    expect(limit).toHaveBeenCalledWith(5);
    expect(result.total).toBe(1);
    expect(result.blogs).toHaveLength(1);
  });

  it('updateById and softDeleteById only target non-deleted records', async () => {
    const execUpdate = vi.fn().mockResolvedValue(mockDoc);
    const populateUpdate = vi.fn().mockReturnValue({ exec: execUpdate });

    const softDeletedDoc = {
      ...mockDoc,
      isDeleted: true,
      deletedAt: now,
    };
    const execDelete = vi.fn().mockResolvedValue(softDeletedDoc);
    const populateDelete = vi.fn().mockReturnValue({ exec: execDelete });

    const findOneAndUpdate = vi
      .fn()
      .mockReturnValueOnce({ populate: populateUpdate })
      .mockReturnValueOnce({ populate: populateDelete });

    const mockModel = { findOneAndUpdate } as unknown as Model<IBlogDocument>;

    const repository = new BlogRepository(mockModel);

    const updated = await repository.updateById('507f1f77bcf86cd799439011', {
      title: 'Updated Title',
    });
    expect(updated?.id).toBe('507f1f77bcf86cd799439011');
    expect(findOneAndUpdate).toHaveBeenNthCalledWith(
      1,
      { _id: '507f1f77bcf86cd799439011', isDeleted: false },
      { $set: { title: 'Updated Title' } },
      { new: true, runValidators: true },
    );

    const deleted = await repository.softDeleteById('507f1f77bcf86cd799439011');
    expect(deleted?.isDeleted).toBe(true);
    expect(findOneAndUpdate).toHaveBeenNthCalledWith(
      2,
      { _id: '507f1f77bcf86cd799439011', isDeleted: false },
      { $set: { isDeleted: true, deletedAt: expect.any(Date) } },
      { new: true },
    );
  });
});
