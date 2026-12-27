import { createFileRoute, Link } from "@tanstack/react-router";
import { allPosts } from "content-collections";
import { SectionHeader } from "@/components/section";
import { formatCalendarDate } from "@/utils/date";
import {
	absoluteUrl,
	jsonLd,
	organizationSchema,
	PUBLIC_PAGES,
	seo,
} from "@/utils/seo";

export const Route = createFileRoute("/_public/blog/")({
	component: RouteComponent,
	head: () => ({
		...seo(PUBLIC_PAGES.blog),
		scripts: [
			jsonLd({
				"@type": "Blog",
				name: PUBLIC_PAGES.blog.title,
				description: PUBLIC_PAGES.blog.description,
				url: absoluteUrl(PUBLIC_PAGES.blog.path),
				publisher: organizationSchema,
				blogPost: allPosts.map((post) => ({
					"@type": "BlogPosting",
					headline: post.title,
					description: post.summary,
					datePublished: post.published,
					url: absoluteUrl(`/blog/${post.slug}`),
				})),
			}),
		],
	}),
});

function RouteComponent() {
	const sortedPosts = [...allPosts].sort(
		(a, b) => new Date(b.published).getTime() - new Date(a.published).getTime(),
	);

	return (
		<div className="container relative z-10 mx-auto max-w-6xl px-4 pt-14 pb-10 md:py-20">
			<SectionHeader
				as="h1"
				align="center"
				title="Blog"
				description="Stay up to date with the latest news and updates."
			/>
			<div className="grid grid-cols-1 gap-6 md:grid-cols-2">
				{sortedPosts.map((post) => (
					<Link
						to="/blog/$slug"
						params={{ slug: post.slug }}
						key={post.slug}
						className="rounded-3xl border border-border bg-card p-6 transition-colors hover:border-primary/40"
					>
						<div className="mb-3 flex items-center gap-3 text-muted-foreground text-sm">
							<time dateTime={post.published}>
								{formatCalendarDate(post.published, {
									month: "short",
									day: "numeric",
									year: "numeric",
								})}
							</time>
							<span>•</span>
							<span>{post.readingTime} min read</span>
						</div>
						<h2 className="title-block mb-3">{post.title}</h2>
						<p className="text-muted-foreground">{post.summary}</p>
					</Link>
				))}
			</div>
		</div>
	);
}
