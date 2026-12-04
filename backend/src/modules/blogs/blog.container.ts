import { BlogController } from './controllers/blog.controller';
import type { IBlogRepository } from './interfaces/IBlogRepository';
import type { IMediaStorageService } from './interfaces/IMediaStorageService';
import { BlogRepository } from './repositories/blog.repository';
import { BlogService } from './services/blog.service';
import { CloudinaryStorageService } from './services/cloudinaryStorage.service';

export interface BlogModuleDependencies {
  blogRepository?: IBlogRepository;
  mediaStorageService?: IMediaStorageService;
}

export interface BlogModule {
  blogRepository: IBlogRepository;
  mediaStorageService: IMediaStorageService;
  blogService: BlogService;
  blogController: BlogController;
}

export function createBlogModule(
  deps: BlogModuleDependencies = {},
): BlogModule {
  const blogRepository = deps.blogRepository ?? new BlogRepository();
  const mediaStorageService =
    deps.mediaStorageService ?? new CloudinaryStorageService();
  const blogService = new BlogService(blogRepository, mediaStorageService);
  const blogController = new BlogController(blogService);

  return {
    blogRepository,
    mediaStorageService,
    blogService,
    blogController,
  };
}
