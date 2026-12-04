import { type ChangeEvent, type FormEvent, useEffect, useState } from 'react';
import { BLOG_VALIDATION_MESSAGES } from '../constants/blogMessages';
import type { BlogPost } from '../types/blog.types';
import { useCreateBlog } from './useCreateBlog';
import { useUpdateBlog } from './useUpdateBlog';

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

async function isDecodableImage(file: File): Promise<boolean> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      bitmap.close();
      return true;
    } catch {
      return false;
    }
  }
  return true;
}

export interface BlogFormErrors {
  title?: string;
  content?: string;
  image?: string;
}

export function useBlogFormModal(
  editingPost: BlogPost | null,
  onClose: () => void,
) {
  const [title, setTitle] = useState(editingPost?.title ?? '');
  const [content, setContent] = useState(editingPost?.content ?? '');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    editingPost?.image.url ?? null,
  );
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [clientErrors, setClientErrors] = useState<BlogFormErrors>({});

  const createMutation = useCreateBlog();
  const updateMutation = useUpdateBlog();

  const isEditMode = Boolean(editingPost);
  const activeMutation = isEditMode ? updateMutation : createMutation;

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleTitleChange = (value: string) => {
    setTitle(value);
    if (clientErrors.title) {
      setClientErrors((prev) => ({ ...prev, title: undefined }));
    }
    if (activeMutation.error) {
      activeMutation.reset();
    }
  };

  const handleContentChange = (value: string) => {
    setContent(value);
    if (clientErrors.content) {
      setClientErrors((prev) => ({ ...prev, content: undefined }));
    }
    if (activeMutation.error) {
      activeMutation.reset();
    }
  };

  const handleImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setClientErrors((prev) => ({
        ...prev,
        image: BLOG_VALIDATION_MESSAGES.IMAGE_TYPE_INVALID,
      }));
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setClientErrors((prev) => ({
        ...prev,
        image: BLOG_VALIDATION_MESSAGES.IMAGE_SIZE_MAX,
      }));
      return;
    }

    const validImage = await isDecodableImage(file);
    if (!validImage) {
      setClientErrors((prev) => ({
        ...prev,
        image: BLOG_VALIDATION_MESSAGES.IMAGE_DECODE_INVALID,
      }));
      return;
    }

    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }

    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setClientErrors((prev) => ({ ...prev, image: undefined }));
    if (activeMutation.error) {
      activeMutation.reset();
    }
  };

  const clearSelectedImage = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setImageFile(null);
    setPreviewUrl(isEditMode ? (editingPost?.image.url ?? null) : null);
  };

  const validate = (): BlogFormErrors => {
    const errors: BlogFormErrors = {};
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!trimmedTitle) {
      errors.title = BLOG_VALIDATION_MESSAGES.TITLE_REQUIRED;
    } else if (trimmedTitle.length < 3) {
      errors.title = BLOG_VALIDATION_MESSAGES.TITLE_MIN;
    } else if (trimmedTitle.length > 150) {
      errors.title = BLOG_VALIDATION_MESSAGES.TITLE_MAX;
    }

    if (!trimmedContent) {
      errors.content = BLOG_VALIDATION_MESSAGES.CONTENT_REQUIRED;
    } else if (trimmedContent.length < 10) {
      errors.content = BLOG_VALIDATION_MESSAGES.CONTENT_MIN;
    } else if (trimmedContent.length > 50000) {
      errors.content = BLOG_VALIDATION_MESSAGES.CONTENT_MAX;
    }

    if (!isEditMode && !imageFile) {
      errors.image = BLOG_VALIDATION_MESSAGES.IMAGE_REQUIRED;
    }

    return errors;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setClientErrors(errors);
      return;
    }

    setClientErrors({});
    setUploadProgress(0);

    if (isEditMode && editingPost) {
      updateMutation.mutate(
        {
          blogId: editingPost.id,
          title: title.trim(),
          content: content.trim(),
          imageFile,
          onUploadProgress: setUploadProgress,
        },
        {
          onSuccess: () => {
            onClose();
          },
        },
      );
      return;
    }

    if (!imageFile) {
      return;
    }

    createMutation.mutate(
      {
        title: title.trim(),
        content: content.trim(),
        imageFile,
        onUploadProgress: setUploadProgress,
      },
      {
        onSuccess: () => {
          onClose();
        },
      },
    );
  };

  const serverFieldErrors: BlogFormErrors = {};
  for (const item of activeMutation.error?.fieldErrors ?? []) {
    if (
      (item.field === 'title' ||
        item.field === 'content' ||
        item.field === 'image') &&
      !serverFieldErrors[item.field]
    ) {
      serverFieldErrors[item.field] = item.message;
    }
  }

  return {
    title,
    content,
    previewUrl,
    hasNewFile: Boolean(imageFile),
    uploadProgress,
    isEditMode,
    isPending: activeMutation.isPending,
    serverErrorMessage: activeMutation.error?.message ?? null,
    fieldErrors: { ...serverFieldErrors, ...clientErrors },
    handleTitleChange,
    handleContentChange,
    handleImageChange,
    clearSelectedImage,
    handleSubmit,
  };
}
