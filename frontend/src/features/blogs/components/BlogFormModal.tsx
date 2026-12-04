import { AlertCircle, ImagePlus, Loader2, Trash2, X } from 'lucide-react';
import { BLOG_UI_MESSAGES } from '../constants/blogMessages';
import { useBlogFormModal } from '../hooks/useBlogFormModal';
import type { BlogPost } from '../types/blog.types';

interface BlogFormModalProps {
  editingPost: BlogPost | null;
  onClose: () => void;
}

export function BlogFormModal({ editingPost, onClose }: BlogFormModalProps) {
  const {
    title,
    content,
    previewUrl,
    hasNewFile,
    uploadProgress,
    isEditMode,
    isPending,
    serverErrorMessage,
    fieldErrors,
    handleTitleChange,
    handleContentChange,
    handleImageChange,
    clearSelectedImage,
    handleSubmit,
  } = useBlogFormModal(editingPost, onClose);

  const modalTitle = isEditMode
    ? BLOG_UI_MESSAGES.EDIT_MODAL_TITLE
    : BLOG_UI_MESSAGES.CREATE_MODAL_TITLE;
  const modalSubtitle = isEditMode
    ? BLOG_UI_MESSAGES.EDIT_MODAL_SUBTITLE
    : BLOG_UI_MESSAGES.CREATE_MODAL_SUBTITLE;

  const submitLabel = isPending
    ? hasNewFile && uploadProgress < 100
      ? `${BLOG_UI_MESSAGES.UPLOADING_IMAGE} ${uploadProgress}%`
      : BLOG_UI_MESSAGES.SAVING_BLOG
    : isEditMode
      ? BLOG_UI_MESSAGES.SAVE_CHANGES_BUTTON
      : BLOG_UI_MESSAGES.PUBLISH_BUTTON;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="blog-form-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <h2
              id="blog-form-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              {modalTitle}
            </h2>
            <p className="mt-1 text-xs text-slate-500">{modalSubtitle}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-5 p-6">
          {serverErrorMessage && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{serverErrorMessage}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="blog-title"
              className="block text-sm font-medium text-slate-700"
            >
              Title
            </label>
            <input
              id="blog-title"
              name="title"
              type="text"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              disabled={isPending}
              placeholder="Enter an engaging blog title..."
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={
                fieldErrors.title ? 'blog-title-error' : undefined
              }
              className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
                fieldErrors.title
                  ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
                  : 'border-slate-300 focus:border-indigo-600 focus:ring-indigo-100'
              }`}
            />
            {fieldErrors.title && (
              <p id="blog-title-error" className="mt-1.5 text-xs text-red-600">
                {fieldErrors.title}
              </p>
            )}
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700">
              Cover image
            </span>

            {previewUrl ? (
              <div className="relative mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                <img
                  src={previewUrl}
                  alt="Blog cover preview"
                  className="h-48 w-full object-cover"
                />
                <div className="flex items-center justify-between border-t border-slate-200 bg-white px-3 py-2 text-xs">
                  <label className="cursor-pointer font-semibold text-indigo-600 hover:text-indigo-500">
                    Replace image
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleImageChange}
                      disabled={isPending}
                      className="sr-only"
                    />
                  </label>
                  {(!isEditMode || hasNewFile) && (
                    <button
                      type="button"
                      onClick={clearSelectedImage}
                      disabled={isPending}
                      className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-red-600 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{isEditMode ? 'Revert' : 'Remove'}</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <label
                htmlFor="blog-image-upload"
                className={`mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition ${
                  fieldErrors.image
                    ? 'border-red-300 bg-red-50/40 hover:border-red-400'
                    : 'border-slate-300 bg-slate-50/50 hover:border-indigo-400 hover:bg-indigo-50/30'
                }`}
              >
                <ImagePlus className="h-7 w-7 text-indigo-500" />
                <span className="mt-2 text-sm font-medium text-slate-700">
                  Click to select a cover image
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  PNG, JPG, WebP, or GIF up to 5 MB
                </span>
                <input
                  id="blog-image-upload"
                  name="image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleImageChange}
                  disabled={isPending}
                  className="sr-only"
                />
              </label>
            )}

            {fieldErrors.image && (
              <p className="mt-1.5 text-xs text-red-600">{fieldErrors.image}</p>
            )}

            {isPending && hasNewFile && (
              <div className="mt-2.5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full bg-indigo-600 transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="blog-content"
              className="block text-sm font-medium text-slate-700"
            >
              Descriptive content
            </label>
            <textarea
              id="blog-content"
              name="content"
              rows={6}
              value={content}
              onChange={(e) => handleContentChange(e.target.value)}
              disabled={isPending}
              placeholder="Write your blog content here..."
              aria-invalid={Boolean(fieldErrors.content)}
              aria-describedby={
                fieldErrors.content ? 'blog-content-error' : undefined
              }
              className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
                fieldErrors.content
                  ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
                  : 'border-slate-300 focus:border-indigo-600 focus:ring-indigo-100'
              }`}
            />
            {fieldErrors.content && (
              <p
                id="blog-content-error"
                className="mt-1.5 text-xs text-red-600"
              >
                {fieldErrors.content}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{submitLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
