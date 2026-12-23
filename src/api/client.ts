import { z } from 'zod';
import { ApiError, HttpClient, parseResponse, type RequestOptions } from './http';
import { dataSchema, discoverSchema, groupSchema, mediaSchema, postSchema, postsSchema, searchSchema, type Filters, type GroupInput, type Post, type PostInput } from './types';
import type { SessionManager } from '../auth/session';

export class ApiClient {
  constructor(readonly http: HttpClient, readonly session: SessionManager) {}
  private async public<T>(path: string, schema: z.ZodType<T>, options?: RequestOptions) {
    return parseResponse(schema, await this.http.request(path, options));
  }
  private async groupAccount<T>(path: string, schema: z.ZodType<T>, options?: RequestOptions) {
    const response = await this.session.authenticated(path, options);
    try { return parseResponse(schema, response); }
    catch (error) {
      if (error instanceof ApiError && error.code === 'INVALID_RESPONSE' && options?.method && options.method !== 'GET')
        throw new ApiError(error.status, error.code, error.message, error.fields, true);
      throw error;
    }
  }
  private query(filters: Filters, cursor?: string) {
    const params = new URLSearchParams({ limit: '20' });
    for (const [key, value] of Object.entries({ ...filters, cursor })) if (value) params.set(key, value);
    return params.toString();
  }
  private unsupportedGroupFilter(error: unknown) {
    return error instanceof ApiError && error.status === 400 && error.code === 'VALIDATION_ERROR'
      && error.fields?.body?.includes('groupId');
  }
  private async legacyGroupPosts(filters: Filters, cursor?: string, signal?: AbortSignal) {
    const groupId = filters.groupId!;
    const { groupId: _groupId, ...globalFilters } = filters;
    let scanCursor = cursor;
    const posts: Post[] = [];
    const seenCursors = new Set<string>();
    while (true) {
      const page = await this.public(`/posts?${this.query(globalFilters, scanCursor)}`, postsSchema, { signal });
      const matches = page.data.filter(post => post.group.id === groupId);
      // Do not consume part of a global page: its cursor can only resume after the whole page.
      if (posts.length > 0 && posts.length + matches.length > 20)
        return { data: posts, page: { nextCursor: scanCursor ?? null, hasMore: true } };
      posts.push(...matches);
      if (posts.length === 20 || !page.page.hasMore) return { data: posts, page: page.page };
      const next = page.page.nextCursor;
      if (!next || seenCursors.has(next)) throw new ApiError(502, 'INVALID_RESPONSE', 'We could not read the server response.');
      seenCursors.add(next);
      scanCursor = next;
    }
  }
  posts = async (filters: Filters = {}, cursor?: string, signal?: AbortSignal) => {
    try { return await this.public(`/posts?${this.query(filters, cursor)}`, postsSchema, { signal }); }
    catch (error) {
      if (!filters.groupId || !this.unsupportedGroupFilter(error)) throw error;
      return this.legacyGroupPosts(filters, cursor, signal);
    }
  };
  myPosts = (filters: Filters = {}, cursor?: string, signal?: AbortSignal) => this.groupAccount(`/me/posts?${this.query(filters, cursor)}`, postsSchema, { signal });
  post = (id: string, signal?: AbortSignal) => this.public(`/posts/${id}`, dataSchema(postSchema), { signal });
  groups = (signal?: AbortSignal) => this.public('/groups', dataSchema(z.array(groupSchema)), { signal });
  group = (id: string, signal?: AbortSignal) => this.public(`/groups/${id}`, dataSchema(groupSchema), { signal });
  discover = (filters: Filters = {}, cursor?: string, signal?: AbortSignal) => this.public(`/discover?${this.query(filters, cursor)}`, discoverSchema, { signal });
  search = (filters: Filters, cursor?: string, signal?: AbortSignal) => this.public(`/search?${this.query(filters, cursor)}`, searchSchema, { signal });
  createPost = (body: PostInput) => this.groupAccount('/posts', dataSchema(postSchema), { method: 'POST', body });
  editPost = (id: string, body: PostInput) => this.groupAccount(`/posts/${id}`, dataSchema(postSchema), { method: 'PATCH', body });
  deletePost = (id: string) => this.session.authenticated(`/posts/${id}`, { method: 'DELETE' });
  editGroup = (body: GroupInput) => this.groupAccount('/me/group', dataSchema(groupSchema), { method: 'PATCH', body });
  upload = (body: FormData) => this.groupAccount('/media', dataSchema(mediaSchema), { method: 'POST', body, timeout: 180_000 });
  media = (id: string) => this.public(`/media/${id}`, dataSchema(mediaSchema));
  deleteMedia = (id: string) => this.session.authenticated(`/media/${id}`, { method: 'DELETE' });
  forgotPassword = (identifier: string) => this.public('/auth/forgot-password', dataSchema(z.object({ message: z.string() })), { method: 'POST', body: { identifier } });
  resetPassword = (token: string, password: string) => this.public('/auth/reset-password', dataSchema(z.object({ message: z.string() })), { method: 'POST', body: { token, password } });
}
