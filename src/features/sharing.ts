import { Platform, Share } from 'react-native';
import { shareBase } from '../config';
import type { Post } from '../api/types';

export const postShareUrl = (postId: string) => `${shareBase}/posts/${encodeURIComponent(postId)}`;

export async function sharePost(post: Pick<Post, 'id' | 'title' | 'group'>): Promise<'shared' | 'copied'> {
  const title = post.title.trim() || post.group.name;
  const url = postShareUrl(post.id);

  if (Platform.OS === 'web') {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ title, url });
      return 'shared';
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      return 'copied';
    }
    throw new Error('Sharing is unavailable');
  }

  if (Platform.OS === 'ios') {
    await Share.share({ title, message: title, url });
  } else {
    await Share.share({ title, message: `${title}\n${url}` });
  }
  return 'shared';
}
