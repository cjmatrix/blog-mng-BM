import type { BlogPost } from '../types/blog.types';

export const DUMMY_BLOGS: BlogPost[] = [
  {
    id: 'blog-1',
    title: 'Designing Scalable Express APIs with the Repository Pattern',
    excerpt:
      'Learn how separating controllers, services, and repositories keeps Express + TypeScript backends testable and easy to evolve.',
    content:
      'Decoupling HTTP transport from business logic and MongoDB persistence gives teams clean boundaries. When services depend on interfaces rather than Mongoose models directly, swapping databases or writing fast unit tests becomes effortless.',
    category: 'Backend',
    status: 'published',
    coverAccent: 'from-indigo-500 to-violet-600',
    author: {
      name: 'Sarah Chen',
      email: 'sarah@blogmng.dev',
    },
    readTimeMinutes: 6,
    likesCount: 142,
    commentsCount: 18,
    publishedAt: '2026-11-28T09:30:00.000Z',
  },
  {
    id: 'blog-2',
    title: 'JWT Refresh Token Rotation with Redis for Multi-Device Sessions',
    excerpt:
      'How to prevent token replay attacks while letting users stay signed in seamlessly across laptop, phone, and tablet.',
    content:
      'Storing one rotating JTI per device session in Redis allows instant revocation on logout or reuse detection without breaking other active devices.',
    category: 'Security',
    status: 'published',
    coverAccent: 'from-emerald-500 to-teal-600',
    author: {
      name: 'Marcus Rivera',
      email: 'marcus@blogmng.dev',
    },
    readTimeMinutes: 8,
    likesCount: 215,
    commentsCount: 27,
    publishedAt: '2026-11-25T14:15:00.000Z',
  },
  {
    id: 'blog-3',
    title: 'Offloading Transactional Emails with BullMQ and Brevo',
    excerpt:
      'Keep registration endpoints snappy by delegating OTP and welcome emails to Redis-backed background workers.',
    content:
      'Instead of blocking HTTP responses on third-party SMTP or API calls, enqueue jobs into BullMQ with exponential backoff retries and dedicated worker concurrency.',
    category: 'Architecture',
    status: 'published',
    coverAccent: 'from-amber-500 to-orange-600',
    author: {
      name: 'Priya Nair',
      email: 'priya@blogmng.dev',
    },
    readTimeMinutes: 5,
    likesCount: 98,
    commentsCount: 11,
    publishedAt: '2026-11-20T11:00:00.000Z',
  },
  {
    id: 'blog-4',
    title: 'Feature-Based Folder Structure in Modern React Applications',
    excerpt:
      'Organize hooks, TanStack Query calls, types, and UI components around business capabilities rather than file types.',
    content:
      'Co-locating feature APIs, custom hooks, and components minimizes cross-folder coupling and makes onboarding new engineers dramatically faster.',
    category: 'Frontend',
    status: 'published',
    coverAccent: 'from-sky-500 to-blue-600',
    author: {
      name: 'Elena Rostova',
      email: 'elena@blogmng.dev',
    },
    readTimeMinutes: 7,
    likesCount: 164,
    commentsCount: 22,
    publishedAt: '2026-11-16T16:45:00.000Z',
  },
  {
    id: 'blog-5',
    title: 'Handling Image Uploads Safely in Express + MongoDB',
    excerpt:
      'Draft guide covering MIME validation, size limits, object storage keys, and linking assets to blog post documents.',
    content:
      'Never trust client-supplied filenames or extensions. Validate magic bytes, enforce strict file size quotas, and store immutable storage keys alongside post metadata.',
    category: 'Backend',
    status: 'draft',
    coverAccent: 'from-rose-500 to-pink-600',
    author: {
      name: 'Daniel Park',
      email: 'daniel@blogmng.dev',
    },
    readTimeMinutes: 4,
    likesCount: 0,
    commentsCount: 0,
    publishedAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'blog-6',
    title: 'Optimistic Updates and Cache Invalidation with TanStack Query',
    excerpt:
      'Working notes on keeping blog post lists responsive during create, edit, and delete mutations.',
    content:
      'Using structured query keys and targeted invalidation keeps UI state synchronized with the backend without manual Redux boilerplate.',
    category: 'Frontend',
    status: 'draft',
    coverAccent: 'from-purple-500 to-fuchsia-600',
    author: {
      name: 'Elena Rostova',
      email: 'elena@blogmng.dev',
    },
    readTimeMinutes: 6,
    likesCount: 0,
    commentsCount: 0,
    publishedAt: '2026-12-03T13:20:00.000Z',
  },
];
