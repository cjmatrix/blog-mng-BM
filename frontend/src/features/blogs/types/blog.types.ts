export type BlogStatus = 'published' | 'draft';
export type BlogStatusFilter = 'all' | BlogStatus;

export interface BlogAuthor {
  name: string;
  email: string;
}

export interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  status: BlogStatus;
  coverAccent: string;
  author: BlogAuthor;
  readTimeMinutes: number;
  likesCount: number;
  commentsCount: number;
  publishedAt: string;
}

export interface BlogStats {
  totalPosts: number;
  publishedCount: number;
  draftCount: number;
  totalLikes: number;
}
