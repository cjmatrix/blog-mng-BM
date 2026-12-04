export const BLOG_UI_MESSAGES = {
  CREATE_BLOG_BUTTON: 'Create Blog',
  CREATE_MODAL_TITLE: 'Create New Blog',
  CREATE_MODAL_SUBTITLE:
    'Add a title, upload a cover image, and write your descriptive content.',
  EDIT_MODAL_TITLE: 'Edit Blog Post',
  EDIT_MODAL_SUBTITLE: 'Update your blog title, cover image, or content.',
  PUBLISH_BUTTON: 'Publish Blog',
  SAVE_CHANGES_BUTTON: 'Save Changes',
  UPLOADING_IMAGE: 'Uploading image...',
  SAVING_BLOG: 'Saving blog...',
  DELETE_CONFIRM: 'Delete this blog post?',
  EMPTY_TITLE: 'No blog posts yet',
  EMPTY_SUBTITLE: 'Create your first blog post or adjust your search filters.',
} as const;

export const BLOG_VALIDATION_MESSAGES = {
  TITLE_REQUIRED: 'Title is required',
  TITLE_MIN: 'Title must be at least 3 characters long',
  TITLE_MAX: 'Title must not exceed 150 characters',
  CONTENT_REQUIRED: 'Content is required',
  CONTENT_MIN: 'Content must be at least 10 characters long',
  CONTENT_MAX: 'Content must not exceed 50000 characters',
  IMAGE_REQUIRED: 'Please select a cover image to upload',
  IMAGE_TYPE_INVALID: 'Image must be JPG, PNG, WebP, or GIF',
  IMAGE_DECODE_INVALID: 'Selected file is not a valid image',
  IMAGE_SIZE_MAX: 'Image size must be 5 MB or less',
  UPLOAD_FAILED: 'Image upload to Cloudinary failed. Please try again.',
} as const;
