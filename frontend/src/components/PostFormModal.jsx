import { useEffect, useMemo, useState } from 'react';
import { Eye, Loader2, Trash2, UploadCloud } from 'lucide-react';
import Modal from './Modal.jsx';
import PostPreview from './PostPreview.jsx';
import { PLATFORMS, STATUSES } from '../constants/platforms.js';
import { postsApi, resolveMediaUrl } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

function toLocalDateTimeInput(dateValue) {
  const d = dateValue ? new Date(dateValue) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function PostFormModal({
  open,
  onClose,
  post,
  defaultDate,
  onSaved,
}) {
  const { user } = useAuth();
  const toast = useToast();
  const isEditing = Boolean(post?._id);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [platform, setPlatform] = useState('Instagram');
  const [status, setStatus] = useState('Scheduled');
  const [scheduledAt, setScheduledAt] = useState('');
  const [hashtagsInput, setHashtagsInput] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [existingImageUrl, setExistingImageUrl] = useState('');
  const [removeImage, setRemoveImage] = useState(false);
  const [mobileTab, setMobileTab] = useState('edit');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    if (post) {
      setTitle(post.title || '');
      setDescription(post.description || '');
      setPlatform(post.platform || 'Instagram');
      setStatus(post.status || 'Draft');
      setScheduledAt(toLocalDateTimeInput(post.scheduledAt));
      setHashtagsInput((post.hashtags || []).join(' '));
      setExistingImageUrl(post.imageUrl || '');
      setImageFile(null);
      setRemoveImage(false);
    } else {
      const initialDate = defaultDate ? new Date(defaultDate) : new Date();
      if (defaultDate) {
        initialDate.setHours(9, 0, 0, 0);
      } else {
        initialDate.setMinutes(0, 0, 0);
        initialDate.setHours(initialDate.getHours() + 1);
      }

      setTitle('');
      setDescription('');
      setPlatform('Instagram');
      setStatus('Scheduled');
      setScheduledAt(toLocalDateTimeInput(initialDate));
      setHashtagsInput('');
      setExistingImageUrl('');
      setImageFile(null);
      setRemoveImage(false);
    }
    setErrors({});
    setMobileTab('edit');
  }, [open, post, defaultDate]);

  const localPreviewUrl = useMemo(() => {
    if (!imageFile) return '';
    return URL.createObjectURL(imageFile);
  }, [imageFile]);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  const activePreviewImage = localPreviewUrl || (!removeImage ? existingImageUrl : '');

  const parsedHashtags = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const raw of hashtagsInput.split(/[\s,]+/)) {
      const clean = raw.trim().replace(/^#+/, '').toLowerCase();
      if (!clean) continue;
      const tag = `#${clean}`;
      if (!seen.has(tag)) {
        seen.add(tag);
        list.push(tag);
      }
    }
    return list;
  }, [hashtagsInput]);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({ ...prev, image: 'Please select a valid image file (JPG, PNG, WebP, GIF).' }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, image: 'Image must be smaller than 5 MB.' }));
      return;
    }

    setErrors((prev) => ({ ...prev, image: undefined }));
    setImageFile(file);
    setRemoveImage(false);
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setRemoveImage(true);
  };

  const validate = () => {
    const nextErrors = {};
    if (!title.trim()) nextErrors.title = 'Post title is required.';
    if (!description.trim()) nextErrors.description = 'Post description is required.';
    if (!scheduledAt) nextErrors.scheduledAt = 'Publishing date and time is required.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      setMobileTab('edit');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('platform', platform);
      formData.append('status', status);
      formData.append('scheduledAt', new Date(scheduledAt).toISOString());
      formData.append('hashtags', JSON.stringify(parsedHashtags));

      if (imageFile) {
        formData.append('image', imageFile);
      } else if (removeImage) {
        formData.append('removeImage', 'true');
      }

      const result = isEditing
        ? await postsApi.update(post._id, formData)
        : await postsApi.create(formData);

      toast.success(isEditing ? 'Post updated successfully.' : 'Post created successfully.');
      onSaved?.(result.post);
      onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to save post.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Content Post' : 'Create Content Post'}
      subtitle="Plan your post details, attach media, and preview before saving."
      maxWidth="max-w-5xl"
    >
      {/* Mobile Edit / Preview toggle */}
      <div className="mb-4 flex rounded-xl bg-slate-100 p-1 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab('edit')}
          className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
            mobileTab === 'edit' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          Post Editor
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('preview')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
            mobileTab === 'preview' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          <span>Live Preview</span>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className={`space-y-4 lg:col-span-7 ${mobileTab === 'preview' ? 'hidden lg:block' : ''}`}
        >
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Post Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={140}
              placeholder="e.g., Summer Product Launch Teaser"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Social Media Platform <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {PLATFORMS.map((item) => {
                const Icon = item.icon;
                const active = platform === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setPlatform(item.value)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                      active
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">
                Description / Caption <span className="text-red-500">*</span>
              </label>
              <span className="text-xs text-slate-400">{description.length}/3000</span>
            </div>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={3000}
              placeholder="Write your post copy, call to action, and key message..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.description && <p className="mt-1 text-xs text-red-600">{errors.description}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Publishing Date &amp; Time <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {errors.scheduledAt && <p className="mt-1 text-xs text-red-600">{errors.scheduledAt}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Post Status <span className="text-red-500">*</span>
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Hashtags
            </label>
            <input
              type="text"
              value={hashtagsInput}
              onChange={(e) => setHashtagsInput(e.target.value)}
              placeholder="#marketing #launch #contentcreator"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {parsedHashtags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {parsedHashtags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Media Image (optional)
            </label>
            {activePreviewImage ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center gap-3 overflow-hidden">
                  <img
                    src={resolveMediaUrl(activePreviewImage)}
                    alt="Selected upload"
                    className="h-12 w-12 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800">
                      {imageFile ? imageFile.name : 'Current attached image'}
                    </p>
                    <label className="mt-0.5 inline-block cursor-pointer text-xs font-medium text-indigo-600 hover:underline">
                      Replace image
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-5 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30">
                <UploadCloud className="h-6 w-6 text-slate-400" />
                <span className="mt-1.5 text-xs font-semibold text-slate-700">
                  Click to upload an image
                </span>
                <span className="mt-0.5 text-[11px] text-slate-500">
                  PNG, JPG, WebP, or GIF up to 5 MB
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>
            )}
            {errors.image && <p className="mt-1 text-xs text-red-600">{errors.image}</p>}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isEditing ? 'Save Changes' : 'Save Post'}</span>
            </button>
          </div>
        </form>

        {/* Live Content Preview */}
        <div
          className={`lg:col-span-5 ${mobileTab === 'edit' ? 'hidden lg:block' : ''}`}
        >
          <div className="sticky top-0 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Eye className="h-3.5 w-3.5" />
              <span>Content Preview</span>
            </div>
            <PostPreview
              title={title}
              description={description}
              platform={platform}
              status={status}
              scheduledAt={scheduledAt}
              hashtags={parsedHashtags}
              imagePreview={activePreviewImage}
              authorName={user?.name || 'Your Brand'}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}
