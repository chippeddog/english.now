/**
 * The sounds of General American English, keyed by the phoneme names Azure
 * returns. Schwa is left out: it is an unstressed vowel, not a sound to drill.
 */
export type EnglishSound = {
	ipa: string;
	kind: "consonant" | "vowel";
	/** A common word with the sound, and the letters in it that spell it. */
	word: string;
	letters: string;
	/** How to make the sound. */
	tip: string;
	/**
	 * Sounds learners really use instead. Azure ranks every nearby sound, so
	 * anything outside this list is overlap from the neighboring letters.
	 */
	confusedWith: string[];
	/** Letters that can spell the sound inside one syllable. */
	spelling: RegExp;
};

const VOWEL_LETTERS = /[aeiouy]+w?/gi;

export const ENGLISH_SOUNDS: Record<string, EnglishSound> = {
	p: {
		ipa: "p",
		kind: "consonant",
		word: "pen",
		letters: "p",
		tip: "Press your lips together, then let them pop open with a small puff of air.",
		confusedWith: ["b", "f"],
		spelling: /pp?/gi,
	},
	b: {
		ipa: "b",
		kind: "consonant",
		word: "book",
		letters: "b",
		tip: "Press your lips together and use your voice as they open.",
		confusedWith: ["p", "v"],
		spelling: /bb?/gi,
	},
	t: {
		ipa: "t",
		kind: "consonant",
		word: "ten",
		letters: "t",
		tip: "Tap the tip of your tongue just behind your top teeth and release a puff of air.",
		confusedWith: ["d", "ch"],
		spelling: /tt?|ed$/gi,
	},
	d: {
		ipa: "d",
		kind: "consonant",
		word: "day",
		letters: "d",
		tip: "Tap the tip of your tongue just behind your top teeth with your voice on.",
		confusedWith: ["t", "jh"],
		spelling: /dd?/gi,
	},
	k: {
		ipa: "k",
		kind: "consonant",
		word: "cat",
		letters: "c",
		tip: "Lift the back of your tongue to stop the air, then release it with a puff.",
		confusedWith: ["g"],
		spelling: /ck|cch?|ch|qu?|k|c|x/gi,
	},
	g: {
		ipa: "g",
		kind: "consonant",
		word: "go",
		letters: "g",
		tip: "Lift the back of your tongue to stop the air, then release it with your voice on.",
		confusedWith: ["k", "h"],
		spelling: /gg|gh|g|x/gi,
	},
	f: {
		ipa: "f",
		kind: "consonant",
		word: "five",
		letters: "f",
		tip: "Rest your top teeth on your lower lip and blow. Keep your voice off.",
		confusedWith: ["p", "v", "h"],
		spelling: /ff?|ph|gh/gi,
	},
	v: {
		ipa: "v",
		kind: "consonant",
		word: "very",
		letters: "v",
		tip: "Rest your top teeth on your lower lip and let your voice buzz.",
		confusedWith: ["w", "f", "b"],
		spelling: /v|f$/gi,
	},
	th: {
		ipa: "θ",
		kind: "consonant",
		word: "think",
		letters: "th",
		tip: "Put the tip of your tongue lightly between your teeth and blow. Keep your voice off.",
		confusedWith: ["t", "s", "f", "d"],
		spelling: /th/gi,
	},
	dh: {
		ipa: "ð",
		kind: "consonant",
		word: "this",
		letters: "th",
		tip: "Put the tip of your tongue lightly between your teeth and let your voice buzz.",
		confusedWith: ["d", "z", "v", "t"],
		spelling: /th/gi,
	},
	s: {
		ipa: "s",
		kind: "consonant",
		word: "see",
		letters: "s",
		tip: "Keep your tongue behind your teeth and push out a thin stream of air. Keep your voice off.",
		confusedWith: ["sh", "z", "th"],
		spelling: /ss|sc|s|c|x|z/gi,
	},
	z: {
		ipa: "z",
		kind: "consonant",
		word: "zoo",
		letters: "z",
		tip: "Make a long “sss”, then switch your voice on so it buzzes.",
		confusedWith: ["s", "jh"],
		spelling: /zz|z|ss|s|x/gi,
	},
	sh: {
		ipa: "ʃ",
		kind: "consonant",
		word: "she",
		letters: "sh",
		tip: "Push your lips forward a little and let the air rush out, as if asking for quiet.",
		confusedWith: ["s", "ch"],
		spelling: /sh|ssi|ti|ci|ch|s/gi,
	},
	zh: {
		ipa: "ʒ",
		kind: "consonant",
		word: "vision",
		letters: "si",
		tip: "Start with the “sh” in “she”, then switch your voice on so it buzzes.",
		confusedWith: ["sh", "jh", "z"],
		spelling: /si|s|ge?|z/gi,
	},
	ch: {
		ipa: "tʃ",
		kind: "consonant",
		word: "chair",
		letters: "ch",
		tip: "Start with your tongue in place for “t” and release it straight into “sh”.",
		confusedWith: ["sh", "t", "jh", "s"],
		spelling: /tch|ch|t/gi,
	},
	jh: {
		ipa: "dʒ",
		kind: "consonant",
		word: "job",
		letters: "j",
		tip: "Start with your tongue in place for “d” and release it with a buzz.",
		confusedWith: ["zh", "ch", "y", "d", "z"],
		spelling: /dg|j|g|d/gi,
	},
	h: {
		ipa: "h",
		kind: "consonant",
		word: "home",
		letters: "h",
		tip: "Open your mouth and breathe out gently, as if warming your hands. Your tongue stays relaxed.",
		confusedWith: ["k"],
		spelling: /wh|h/gi,
	},
	m: {
		ipa: "m",
		kind: "consonant",
		word: "man",
		letters: "m",
		tip: "Close your lips and hum through your nose.",
		confusedWith: ["n"],
		spelling: /mm?/gi,
	},
	n: {
		ipa: "n",
		kind: "consonant",
		word: "no",
		letters: "n",
		tip: "Press your tongue behind your top teeth and hum through your nose.",
		confusedWith: ["ng", "m", "l"],
		spelling: /nn|kn|n/gi,
	},
	ng: {
		ipa: "ŋ",
		kind: "consonant",
		word: "sing",
		letters: "ng",
		tip: "Lift the back of your tongue and hum through your nose. Don’t let go into a hard “g”.",
		confusedWith: ["n", "g"],
		spelling: /ng|n/gi,
	},
	l: {
		ipa: "l",
		kind: "consonant",
		word: "light",
		letters: "l",
		tip: "Touch the tip of your tongue behind your top teeth and let the air flow around it.",
		confusedWith: ["r", "n", "w"],
		spelling: /ll?/gi,
	},
	r: {
		ipa: "r",
		kind: "consonant",
		word: "red",
		letters: "r",
		tip: "Pull your tongue back without touching the roof of your mouth, and round your lips a little.",
		confusedWith: ["l", "w"],
		spelling: /rr|wr|r/gi,
	},
	w: {
		ipa: "w",
		kind: "consonant",
		word: "we",
		letters: "w",
		tip: "Round your lips tightly, then open them quickly. Your teeth never touch your lip.",
		confusedWith: ["v"],
		spelling: /wh|w|u|o/gi,
	},
	y: {
		ipa: "j",
		kind: "consonant",
		word: "yes",
		letters: "y",
		tip: "Raise your tongue close to the roof of your mouth and glide into the next vowel.",
		confusedWith: ["jh"],
		spelling: /y|i|u|e/gi,
	},
	iy: {
		ipa: "iː",
		kind: "vowel",
		word: "see",
		letters: "ee",
		tip: "Smile slightly, keep your tongue high and hold the sound.",
		confusedWith: ["ih", "ey"],
		spelling: VOWEL_LETTERS,
	},
	ih: {
		ipa: "ɪ",
		kind: "vowel",
		word: "sit",
		letters: "i",
		tip: "Relax your lips and keep it short. It sits between “seat” and “set”.",
		confusedWith: ["iy", "eh"],
		spelling: VOWEL_LETTERS,
	},
	ey: {
		ipa: "eɪ",
		kind: "vowel",
		word: "day",
		letters: "ay",
		tip: "Start with the vowel in “bed” and glide up toward “see”.",
		confusedWith: ["eh", "ay", "iy"],
		spelling: VOWEL_LETTERS,
	},
	eh: {
		ipa: "e",
		kind: "vowel",
		word: "bed",
		letters: "e",
		tip: "Open your mouth a little, relax your lips and keep it short.",
		confusedWith: ["ae", "ih", "ey"],
		spelling: VOWEL_LETTERS,
	},
	ae: {
		ipa: "æ",
		kind: "vowel",
		word: "cat",
		letters: "a",
		tip: "Open your mouth wide and spread your lips, with your tongue low and forward.",
		confusedWith: ["eh", "aa", "ah"],
		spelling: VOWEL_LETTERS,
	},
	aa: {
		ipa: "ɑː",
		kind: "vowel",
		word: "hot",
		letters: "o",
		tip: "Drop your jaw and keep your tongue low and flat.",
		confusedWith: ["ow", "ah", "ae"],
		spelling: VOWEL_LETTERS,
	},
	ao: {
		ipa: "ɔː",
		kind: "vowel",
		word: "talk",
		letters: "al",
		tip: "Drop your jaw and round your lips a little.",
		confusedWith: ["ow", "ah", "uh"],
		spelling: /al(?=k)|[aeiouy]+w?/gi,
	},
	ow: {
		ipa: "oʊ",
		kind: "vowel",
		word: "go",
		letters: "o",
		tip: "Start with rounded lips and make them smaller as you glide toward “too”.",
		confusedWith: ["ao", "aa", "uw"],
		spelling: VOWEL_LETTERS,
	},
	uh: {
		ipa: "ʊ",
		kind: "vowel",
		word: "book",
		letters: "oo",
		tip: "Relax your lips and keep it short. Don’t stretch it into “too”.",
		confusedWith: ["uw", "ah", "ow"],
		spelling: VOWEL_LETTERS,
	},
	uw: {
		ipa: "uː",
		kind: "vowel",
		word: "too",
		letters: "oo",
		tip: "Push your lips forward into a small circle and hold the sound.",
		confusedWith: ["uh", "ow"],
		spelling: VOWEL_LETTERS,
	},
	ah: {
		ipa: "ʌ",
		kind: "vowel",
		word: "cup",
		letters: "u",
		tip: "Keep your mouth relaxed and half open. It’s a short sound from the middle of your mouth.",
		confusedWith: ["aa", "ae", "uh", "eh", "ow"],
		spelling: VOWEL_LETTERS,
	},
	er: {
		ipa: "ɜːr",
		kind: "vowel",
		word: "bird",
		letters: "ir",
		tip: "Pull your tongue back and hold one steady sound. Your mouth stays almost closed.",
		confusedWith: ["eh", "ao", "ah", "aa", "ow"],
		spelling: /[aeiouy]+rr?/gi,
	},
	ay: {
		ipa: "aɪ",
		kind: "vowel",
		word: "my",
		letters: "y",
		tip: "Open your mouth wide, then glide up toward “see”.",
		confusedWith: ["ey", "aa", "ae", "oy"],
		spelling: /igh|[aeiouy]+/gi,
	},
	aw: {
		ipa: "aʊ",
		kind: "vowel",
		word: "now",
		letters: "ow",
		tip: "Open your mouth wide, then round your lips as you glide toward “too”.",
		confusedWith: ["ow", "aa", "ao"],
		spelling: VOWEL_LETTERS,
	},
	oy: {
		ipa: "ɔɪ",
		kind: "vowel",
		word: "boy",
		letters: "oy",
		tip: "Start with rounded lips, then glide up toward “see”.",
		confusedWith: ["ay", "ao", "ow"],
		spelling: VOWEL_LETTERS,
	},
};

export function getSound(phoneme: string | null | undefined) {
	return phoneme && Object.hasOwn(ENGLISH_SOUNDS, phoneme)
		? ENGLISH_SOUNDS[phoneme]
		: undefined;
}

/** What went wrong with a sound, and how to make it. */
export function soundAdvice(phoneme: string, heardAs?: string) {
	const sound = getSound(phoneme);
	if (!sound) return "";
	const heard = getSound(heardAs);
	return heard
		? `It came out closer to /${heard.ipa}/, as in “${heard.word}”. ${sound.tip}`
		: sound.tip;
}
