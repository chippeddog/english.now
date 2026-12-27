import { useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import "./conversation-photo.css";

export function ConversationPhoto() {
	const photo = useRef<HTMLImageElement>(null);
	const chat = useRef<HTMLDivElement>(null);
	const inView = useInView(chat, { once: true, amount: 0.5 });
	const [photoReady, setPhotoReady] = useState(false);

	useEffect(() => {
		if (!photo.current) return;
		// This also covers cached images and lets the chat play if the photo fails.
		const finish = () => setPhotoReady(true);
		photo.current.decode().then(finish, finish);
	}, []);

	return (
		<div
			aria-hidden="true"
			className="relative mx-auto mt-8 aspect-square max-w-5xl overflow-hidden rounded-3xl bg-mist sm:mt-12 sm:aspect-2/1 md:aspect-5/2"
		>
			<img
				ref={photo}
				src="/images/about-kyiv.webp"
				alt=""
				width={1983}
				height={793}
				fetchPriority="high"
				className="size-full object-cover object-[88%_center] sm:object-center"
			/>
			<div
				ref={chat}
				data-ready={inView && photoReady}
				lang="en"
				className="about-chat absolute bottom-5 left-4 flex w-[calc(100%-2rem)] max-w-72 flex-col gap-2.5 text-sm leading-snug sm:inset-y-0 sm:left-[5%] sm:w-[45%] sm:max-w-md sm:justify-center sm:gap-4 md:text-base lg:gap-6 lg:text-xl"
			>
				<div className="flex items-end gap-2.5 self-start">
					<img
						src="/images/home/tutor-emma.jpg"
						alt=""
						width={56}
						height={56}
						className="size-9 rounded-full object-cover object-[50%_18%] ring-2 ring-white md:size-11 lg:size-14"
					/>
					<p className="about-question relative origin-bottom-left rounded-[18px] rounded-es-md px-3.5 py-2 text-ink sm:px-4 sm:py-3 lg:px-5 rtl:origin-bottom-right">
						<span className="about-typing absolute inset-y-0 start-0 flex w-[3.5em] items-center justify-center gap-1">
							{[0, 1, 2].map((dot) => (
								<span
									key={dot}
									className="size-[0.35em] rounded-full bg-slate-ink opacity-50"
									style={{ animationDelay: `${170 + dot * 90}ms` }}
								/>
							))}
						</span>
						<span className="about-prompt relative block" dir="ltr">
							What can I get you?
						</span>
					</p>
				</div>
				<p className="about-reply relative origin-bottom-right self-end overflow-hidden rounded-[18px] rounded-ee-md bg-cobalt px-3.5 py-2 text-white sm:px-4 sm:py-3 lg:px-5 rtl:origin-bottom-left">
					<span dir="ltr">A latte, please.</span>
				</p>
			</div>
		</div>
	);
}
