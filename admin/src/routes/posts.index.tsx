import { createFileRoute } from '@tanstack/react-router';
import PostsManagement from '../pages/PostsManagement';

export const Route = createFileRoute('/posts/')({
  component: PostsManagement,
});
