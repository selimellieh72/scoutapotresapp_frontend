# Scout Apôtres app

Expo/React Native client for the Scout Apôtres public feed and seeded group accounts.

## Product model

- Anyone can browse one shared public feed containing posts from every group.
- Each group is its own account and logs in with seeded credentials.
- There are no nested administrator accounts and no signup flow.
- A group page shows the group's public profile followed by that group's posts, read from the shared feed filtered by group.
- A logged-in group can manage only its own profile and posts.
- A post supports text with zero or one image. Selecting an image replaces the composer placeholder.
- Images fill their frame everywhere (cover fit). Tapping a post image opens the full, uncropped picture.

## Development

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm start
```

Production builds use the permanent API URL in `src/config.ts`. In development, set `EXPO_PUBLIC_API_URL` to override it (including the `/api/v1` path). Secure native storage is used for session tokens; web storage is limited to the browser implementation.

## Main flows

- Home: the global chronological feed and public group directory.
- Search/Discover: posts across the global feed plus matching group profiles.
- Group profile: identity, description, logo, and cover, then the group's own posts (newest first).
- Group login: seeded username/password, recovery, session refresh, and logout.
- Composer: create or edit the current group's post with an optional single image.
- Manage posts: the authenticated group's own posts, even though all published results appear on Home.
- Edit profile: the authenticated group's own public identity.

The frontend does not include demo posts or hardcoded account data. It relies on the API for groups, posts, ownership, and authentication.
