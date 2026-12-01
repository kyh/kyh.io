import { getFeedPosts } from "#/lib/admin-action.ts";

import { RedditFeedClient } from "./reddit-feed-client.tsx";

const RedditFeedPage = async () => {
  const { posts, existingUrls } = await getFeedPosts();

  return <RedditFeedClient posts={posts} existingUrls={existingUrls} />;
};

export default RedditFeedPage;
