import {
  blogPosts,
  postReviewHelpfulVotes,
  postReviews,
  serviceReviewHelpfulVotes,
  serviceReviews,
  services,
} from '@/modules/reviews/schema';

export type ReviewTargetType = 'post' | 'service';
export interface ReviewTarget {
  type: ReviewTargetType;
  id: string;
}

export function tablesFor(type: ReviewTargetType) {
  return type === 'post'
    ? { target: blogPosts, reviews: postReviews, votes: postReviewHelpfulVotes, slug: blogPosts.slug, ref: postReviews.postId }
    : { target: services, reviews: serviceReviews, votes: serviceReviewHelpfulVotes, slug: services.slug, ref: serviceReviews.serviceId };
}
