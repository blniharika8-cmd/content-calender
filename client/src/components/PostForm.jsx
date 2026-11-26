import { useEffect, useState } from 'react';
import { CHANNELS } from '../constants.js';

const emptyPost = { title: '', caption: '', channel: 'Instagram', plannedDate: '', assignee: '' };

export default function PostForm({ post, initialDate, serverError, busy, onClose, onSubmit }) {
  const [form, setForm] = useState(emptyPost);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setForm(post ? {
      title: post.title,
      caption: post.caption || '',
      channel: post.channel,
      plannedDate: post.plannedDate,
      assignee: post.assignee || '',
    } : { ...emptyPost, plannedDate: initialDate || '' });
    setErrors({});
  }, [post, initialDate]);

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setErrors((current) => ({ ...current, [event.target.name]: '' }));
  }

  function submit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = 'Add a title for this post.';
    if (!form.plannedDate) nextErrors.plannedDate = 'Choose a planned date.';
    if (form.title.length > 120) nextErrors.title = 'Title must be 120 characters or fewer.';
    if (form.caption.length > 2000) nextErrors.caption = 'Caption must be 2000 characters or fewer.';
    if (form.assignee.length > 60) nextErrors.assignee = 'Assignee must be 60 characters or fewer.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    onSubmit(form);
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="form-title">
        <header className="modal-header">
          <div>
            <p className="eyebrow">{post ? 'MAKE A CHANGE' : 'ADD TO YOUR PLAN'}</p>
            <h2 id="form-title">{post ? 'Edit post' : 'New post'}</h2>
          </div>
          <button className="icon-button close-button" onClick={onClose} aria-label="Close form">×</button>
        </header>
        <form onSubmit={submit} noValidate>
          <label className="field">
            <span>Post title <b>*</b></span>
            <input name="title" value={form.title} onChange={update} maxLength="120" placeholder="Give your post a clear title" autoFocus aria-invalid={Boolean(errors.title)} />
            <small className="character-count">{form.title.length}/120</small>
            {errors.title && <small className="field-error">{errors.title}</small>}
          </label>
          <label className="field">
            <span>Caption</span>
            <textarea name="caption" value={form.caption} onChange={update} maxLength="2000" rows="3" placeholder="Draft the key message or notes…" />
            <small className="character-count">{form.caption.length}/2000</small>
            {errors.caption && <small className="field-error">{errors.caption}</small>}
          </label>
          <div className="form-row">
            <label className="field">
              <span>Channel <b>*</b></span>
              <select name="channel" value={form.channel} onChange={update}>
                {CHANNELS.map((channel) => <option key={channel}>{channel}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Planned date <b>*</b></span>
              <input name="plannedDate" type="date" value={form.plannedDate} onChange={update} />
              {errors.plannedDate && <small className="field-error">{errors.plannedDate}</small>}
            </label>
          </div>
          <label className="field">
            <span>Assignee</span>
            <input name="assignee" value={form.assignee} onChange={update} maxLength="60" placeholder="Who is working on this?" />
            <small className="character-count">{form.assignee.length}/60</small>
            {errors.assignee && <small className="field-error">{errors.assignee}</small>}
          </label>
          {serverError && <div className="server-error" role="alert">{serverError}</div>}
          <footer className="form-footer">
            <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
            <button type="submit" className="button button-primary" disabled={busy}>{busy ? 'Saving…' : post ? 'Save changes' : 'Create draft'}</button>
          </footer>
        </form>
      </section>
    </div>
  );
}
