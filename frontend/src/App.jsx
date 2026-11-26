import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider, useToast } from './context/ToastContext.jsx';
import { postsApi } from './api/client.js';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import PostFormModal from './components/PostFormModal.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import CalendarPage from './pages/CalendarPage.jsx';
import PostsPage from './pages/PostsPage.jsx';

function AppRoutes() {
  const toast = useToast();
  const [refreshKey, setRefreshKey] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [defaultDate, setDefaultDate] = useState(null);

  const [deletingPost, setDeletingPost] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const triggerRefresh = () => setRefreshKey((k) => k + 1);

  const openCreateModal = (date = null) => {
    setEditingPost(null);
    setDefaultDate(date);
    setFormOpen(true);
  };

  const openEditModal = (post) => {
    setEditingPost(post);
    setDefaultDate(null);
    setFormOpen(true);
  };

  const confirmDelete = async () => {
    if (!deletingPost) return;
    setDeleting(true);
    try {
      await postsApi.remove(deletingPost._id);
      toast.success('Post deleted successfully.');
      setDeletingPost(null);
      triggerRefresh();
    } catch (err) {
      toast.error(err.message || 'Failed to delete post.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Routes>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<Layout onOpenNewPost={() => openCreateModal()} />}>
            <Route
              path="/"
              element={
                <DashboardPage
                  refreshKey={refreshKey}
                  onCreatePost={openCreateModal}
                  onEditPost={openEditModal}
                />
              }
            />
            <Route
              path="/calendar"
              element={
                <CalendarPage
                  refreshKey={refreshKey}
                  onCreatePost={openCreateModal}
                  onEditPost={openEditModal}
                  onDeletePost={setDeletingPost}
                />
              }
            />
            <Route
              path="/posts"
              element={
                <PostsPage
                  refreshKey={refreshKey}
                  onCreatePost={openCreateModal}
                  onEditPost={openEditModal}
                  onDeletePost={setDeletingPost}
                />
              }
            />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <PostFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        post={editingPost}
        defaultDate={defaultDate}
        onSaved={triggerRefresh}
      />

      <ConfirmDialog
        open={Boolean(deletingPost)}
        onClose={() => setDeletingPost(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete Content Post"
        message={
          deletingPost
            ? `Are you sure you want to delete "${deletingPost.title}"? This action cannot be undone.`
            : ''
        }
      />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
