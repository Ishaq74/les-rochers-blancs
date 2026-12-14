import {
  blogPosts,
  postReviewHelpfulVotes,
  postReviews,
} from '@/modules/reviews/schema';

export type ReviewTargetType = 'post';
export interface ReviewTarget {
  type: ReviewTargetType;
  id: string;
}

export function tablesFor(_type: ReviewTargetType) {
  return {
    target: blogPosts,
    reviews: postReviews,
    votes: postReviewHelpfulVotes,
    slug: blogPosts.slug,
    ref: postReviews.postId,
  };
}
