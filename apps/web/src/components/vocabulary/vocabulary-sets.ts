import type { CefrLevel } from "@/types/lesson";

export const SET_LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export type VocabularySet = {
	words: Record<string, string>;
	phrases: Record<string, string>;
};

// The first word and phrase are the preview for this level. Meanings describe
// the sense used in this topic, even when the word has other common uses.
export const vocabularyLists = {
	travel: {
		emoji: "🧳",
		sets: {
			A1: {
				words: {
					ticket: "A pass for a bus, train or plane",
					hotel: "A place where you pay to stay overnight",
					station: "A place where trains or buses stop",
					passport: "A travel document with your photo",
					map: "A picture that shows where places are",
				},
				phrases: {
					"by train": "On a train",
					"one ticket, please": "Ask to buy a ticket",
					"where is the bus stop?": "Ask where to catch a bus",
					"turn left": "Go to the left",
					"have a good trip": "Wish someone a nice journey",
				},
			},
			A2: {
				words: {
					luggage: "The bags you take on a trip",
					flight: "A journey by plane",
					delayed: "Later than planned",
					platform: "Where you wait beside a train",
					journey: "The time you spend going from one place to another",
				},
				phrases: {
					"check in": "Tell a hotel or airline you have arrived",
					"get off": "Leave a bus or train",
					"book a room": "Arrange to stay at a hotel",
					"on the way": "While going somewhere",
					"round trip": "A journey there and back",
				},
			},
			B1: {
				words: {
					departure: "The time a plane or train leaves",
					destination: "The place you are travelling to",
					abroad: "In or to another country",
					reservation: "A seat or room booked in advance",
					passenger: "Someone travelling in a vehicle without driving it",
				},
				phrases: {
					"get around": "Travel from place to place",
					"miss a connection": "Arrive too late for the next part of a journey",
					"pick someone up": "Collect someone in a vehicle",
					"set off": "Begin a journey",
					"travel light": "Take very little luggage",
				},
			},
			B2: {
				words: {
					itinerary: "A plan of where to go and when",
					detour: "A longer route that avoids an obstacle",
					layover: "A wait between connecting flights",
					overbooked: "With more tickets sold than seats available",
					remote: "Far from towns or other people",
				},
				phrases: {
					"hit the road": "Start a journey by car",
					"off the beaten track": "Far from the places most tourists visit",
					"get your bearings": "Work out where you are and which way to go",
					"break the journey": "Stop to rest before travelling on",
					"at short notice": "With very little time to prepare",
				},
			},
			C1: {
				words: {
					stranded: "Unable to leave a place or continue a trip",
					disruption: "An interruption to normal travel",
					reimbursement: "Money paid back to cover expenses",
					secluded: "Private and sheltered from other people",
					downgrade: "Move to a lower class of service",
				},
				phrases: {
					"in transit": "On the way between two places",
					"at the mercy of the weather":
						"Dependent on weather you cannot control",
					"make up for lost time": "Move faster after a delay",
					"within striking distance":
						"Near enough to reach without much effort",
					"bear the brunt of": "Suffer the worst effects of something",
				},
			},
			C2: {
				words: {
					sojourn: "A temporary stay away from home",
					circuitous: "Following a long, indirect route",
					impassable: "Impossible to travel through or along",
					circumnavigate: "Travel all the way around something",
					intrepid: "Willing to face danger in unfamiliar places",
				},
				phrases: {
					"as the crow flies": "Measured in a straight line between two places",
					"at the crack of dawn": "Just as daylight begins",
					"give somewhere a wide berth":
						"Deliberately stay well away from a place",
					"strike out on your own": "Set off independently",
					"take the road less travelled": "Choose a less conventional path",
				},
			},
		},
	},
	food: {
		emoji: "☕",
		sets: {
			A1: {
				words: {
					breakfast: "The first meal of the day",
					bread: "Food made from flour and baked",
					water: "A clear drink with no taste",
					hungry: "Wanting to eat",
					cup: "A small container for tea or coffee",
				},
				phrases: {
					"a cup of tea": "Tea for one person",
					"yes, please": "Accept an offer politely",
					"no sugar": "Without sugar",
					"can I have some water?": "Ask for a drink of water",
					"the bill, please": "Ask how much to pay after a meal",
				},
			},
			A2: {
				words: {
					menu: "A list of food and drinks you can order",
					dessert: "Something sweet after a meal",
					spicy: "With a strong, hot taste",
					fresh: "Recently made or picked",
					slice: "A thin, flat piece of food",
				},
				phrases: {
					"eat out": "Have a meal at a restaurant",
					"to go": "To take away and eat somewhere else",
					"a table for two": "A place for two people to sit and eat",
					"anything else?": "Ask if someone wants more",
					"help yourself": "Take what you want",
				},
			},
			B1: {
				words: {
					recipe: "Instructions for making a dish",
					ingredient: "One of the foods used to make a dish",
					portion: "The amount of food served to one person",
					bitter: "With a sharp taste like strong black coffee",
					leftovers: "Food still there after a meal",
				},
				phrases: {
					"grab a bite": "Have something quick to eat",
					"split the bill": "Share the cost of a meal",
					"run out of": "Use the last of something",
					"cut down on": "Eat or drink less of something",
					"bring to a boil": "Heat a liquid until it starts bubbling",
				},
			},
			B2: {
				words: {
					savoury: "Salty or spicy rather than sweet",
					tender: "Soft and easy to cut or chew",
					stale: "No longer fresh, especially bread",
					appetite: "The desire to eat",
					simmer: "Cook in liquid just below boiling",
				},
				phrases: {
					"whip up a meal": "Prepare something to eat quickly",
					"on the house": "Provided free by the restaurant",
					"season to taste": "Add as much salt or spice as you like",
					"have a sweet tooth": "Enjoy sweet foods very much",
					"send a dish back": "Return unsatisfactory food to the kitchen",
				},
			},
			C1: {
				words: {
					bland: "Lacking a strong or interesting flavour",
					aftertaste: "A flavour that remains after swallowing",
					rich: "Containing a lot of fat, cream or sugar",
					garnish: "Decorate a dish with a small edible detail",
					substitute: "An ingredient used in place of another",
				},
				phrases: {
					"an acquired taste": "Something you learn to enjoy over time",
					"work up an appetite": "Become hungry through activity",
					"bring out the flavour": "Make a taste more noticeable",
					"go down a treat": "Be received with great pleasure",
					"leave room for dessert":
						"Eat less now to enjoy something sweet later",
				},
			},
			C2: {
				words: {
					pungent: "Having a strong, sharp smell or taste",
					cloying: "Unpleasantly rich or sweet",
					succulent: "Pleasantly juicy and tender",
					astringent: "Making the mouth feel dry and tight",
					connoisseur: "Someone with expert judgement in matters of taste",
				},
				phrases: {
					"whet your appetite":
						"Increase your desire for food or an experience",
					"cleanse the palate": "Clear the last flavour before trying another",
					"cut through the richness":
						"Balance heavy food with a sharp, fresh taste",
					"melt in your mouth": "Be wonderfully soft and tender",
					"a feast for the senses":
						"An experience rich in sights, smells and tastes",
				},
			},
		},
	},
	conversation: {
		emoji: "💬",
		sets: {
			A1: {
				words: {
					hello: "A word to greet someone",
					friend: "Someone you like and know well",
					name: "What people call you",
					today: "This day",
					fine: "Feeling well",
				},
				phrases: {
					"nice to meet you": "Say this when you first meet someone",
					"how are you?": "Ask how someone feels",
					"my name is": "Use this before you say your name",
					"where are you from?": "Ask about someone's home town or country",
					"see you later": "Say goodbye until next time",
				},
			},
			A2: {
				words: {
					weekend: "Saturday and Sunday",
					hobby: "Something you enjoy doing in your free time",
					neighbour: "Someone who lives near you",
					busy: "Having a lot to do",
					lovely: "Very nice or pleasant",
				},
				phrases: {
					"how about you?": "Ask the same question back",
					"not bad": "Quite good",
					"same here": "I feel the same way",
					"sounds good": "I like that idea",
					"take care": "A friendly way to say goodbye",
				},
			},
			B1: {
				words: {
					actually: "Used to correct or clarify something",
					recently: "A short time ago",
					curious: "Wanting to find out more",
					anyway: "Used to return to a topic or move on",
					coincidence: "Things happening together by chance",
				},
				phrases: {
					"catch up": "Share news after time apart",
					"by the way": "Introduce a new thought or topic",
					"what have you been up to?": "Ask about someone's recent activities",
					"keep in touch": "Continue to contact each other",
					"good to hear": "Show you are pleased by some news",
				},
			},
			B2: {
				words: {
					awkward: "Socially uncomfortable",
					genuine: "Honest and sincere",
					acquaintance: "Someone you know a little",
					thoughtful: "Showing care for other people's feelings",
					relieved: "Happy that a worry is over",
				},
				phrases: {
					"break the ice": "Help people feel comfortable together",
					"fancy seeing you here": "Express surprise at meeting someone",
					"that reminds me": "Link the conversation to a new thought",
					"lose touch": "Stop communicating over time",
					"we should get together": "Suggest meeting socially",
				},
			},
			C1: {
				words: {
					rapport: "An easy, friendly connection",
					tactful: "Careful to avoid upsetting someone",
					anecdote: "A short story about a real experience",
					reserved: "Reluctant to share personal thoughts",
					steer: "Guide a conversation towards a subject",
				},
				phrases: {
					"strike up a conversation": "Begin talking to someone informally",
					"get a word in": "Find a chance to speak",
					"come to think of it": "Introduce something you have just realised",
					"touch on a subject": "Discuss something briefly",
					"read the room": "Notice the group's mood and respond to it",
				},
			},
			C2: {
				words: {
					banter: "Playful, good-natured teasing",
					affable: "Friendly and easy to talk to",
					reticent: "Unwilling to reveal your thoughts",
					pleasantries: "Polite remarks exchanged on meeting",
					disarming: "Making others feel at ease unexpectedly",
				},
				phrases: {
					"talk shop": "Discuss work in a social setting",
					"put someone at ease": "Make someone feel less self-conscious",
					"take the hint": "Understand an indirect suggestion",
					"make light of something": "Treat a serious matter as unimportant",
					"make a graceful exit":
						"Leave a conversation without causing offence",
				},
			},
		},
	},
	work: {
		emoji: "💼",
		sets: {
			A1: {
				words: {
					job: "Work you do for money",
					desk: "A table where you work",
					boss: "The person in charge at work",
					email: "A message sent over the internet",
					start: "Begin something",
				},
				phrases: {
					"go to work": "Travel to your job",
					"work from home": "Do your job at home",
					"send an email": "Write and send a message online",
					"at nine o'clock": "At nine exactly",
					"see you tomorrow": "Say goodbye until the next day",
				},
			},
			A2: {
				words: {
					office: "A place where people work at desks",
					meeting: "A time when people get together to talk",
					manager: "A person who runs a team or business",
					customer: "Someone who buys a product or service",
					task: "A piece of work to do",
				},
				phrases: {
					"take a break": "Stop working for a short rest",
					"finish work": "End your working day",
					"make a phone call": "Contact someone by phone",
					"ask for help": "Tell someone you need help",
					"start a new job": "Begin working in a new position",
				},
			},
			B1: {
				words: {
					deadline: "The latest time to finish something",
					colleague: "A person you work with",
					feedback: "Comments on how well you did something",
					schedule: "A plan of activities and times",
					salary: "Regular pay for your work",
				},
				phrases: {
					"get back to you": "Reply to you later",
					"apply for a job": "Ask formally to be considered for a job",
					"work overtime": "Work beyond your normal hours",
					"deal with a problem": "Take action to solve a problem",
					"take a day off": "Have a day away from work",
				},
			},
			B2: {
				words: {
					prioritize: "Decide what should be done first",
					clarify: "Make an idea easier to understand",
					proposal: "A plan put forward for discussion",
					workload: "The amount of work you have to do",
					delegate: "Give part of your work to someone else",
				},
				phrases: {
					"follow up": "Take further action after an earlier discussion",
					"keep me posted": "Tell me when anything changes",
					"on the same page": "Sharing the same understanding",
					"bring up an issue": "Introduce a problem for discussion",
					"look into it": "Investigate the matter",
				},
			},
			C1: {
				words: {
					consensus: "General agreement within a group",
					feasible: "Possible with the time and resources available",
					allocate: "Assign resources to a particular use",
					bottleneck: "A point that slows down the whole process",
					accountability: "Responsibility for decisions and their results",
				},
				phrases: {
					"iron out the details": "Resolve small remaining problems",
					"weigh up the options": "Consider the advantages of each choice",
					"push back on a proposal": "Challenge a suggested plan",
					"get the go-ahead": "Receive permission to proceed",
					"fall through the cracks":
						"Go unnoticed because responsibility is unclear",
				},
			},
			C2: {
				words: {
					impasse: "A point at which negotiations cannot progress",
					remit: "The matters a person or team is responsible for",
					misgivings: "Doubts about a decision or plan",
					expedite: "Make a process happen more quickly",
					tenable: "Capable of being defended or maintained",
				},
				phrases: {
					"cut through red tape": "Overcome unnecessary official procedures",
					"move the goalposts": "Change the rules after work has begun",
					"thrash out an agreement":
						"Reach a decision through intense discussion",
					"take issue with": "Express disagreement with something",
					"leave no stone unturned": "Try every possible approach",
				},
			},
		},
	},
	home: {
		emoji: "🏡",
		sets: {
			A1: {
				words: {
					kitchen: "The room where you cook",
					bedroom: "The room where you sleep",
					chair: "A seat for one person",
					window: "Glass in a wall that lets in light",
					key: "Something you use to unlock a door",
				},
				phrases: {
					"at home": "In the place where you live",
					"open the door": "Move the door so someone can enter",
					"sit down": "Take a seat",
					"turn on the light": "Make the room brighter with a switch",
					"go to bed": "Lie down to sleep",
				},
			},
			A2: {
				words: {
					balcony: "A small outdoor area above the ground floor",
					blanket: "A warm cover for a bed",
					shelf: "A flat board for books or other things",
					sofa: "A soft seat for two or more people",
					upstairs: "On a higher floor",
				},
				phrases: {
					"tidy up": "Put things in their places",
					"make the bed": "Arrange the covers after sleeping",
					"do the dishes": "Wash plates, cups and other kitchen things",
					"take out the rubbish": "Carry waste outside",
					"feed the cat": "Give the cat food",
				},
			},
			B1: {
				words: {
					rent: "Money paid regularly to live somewhere",
					furniture: "Things like tables, chairs and beds",
					chores: "Regular jobs around the house",
					repair: "Fix something broken",
					cosy: "Warm and comfortable",
				},
				phrases: {
					"move in": "Start living in a new home",
					"put away": "Return something to its usual place",
					"do the laundry": "Wash clothes and sheets",
					"take turns": "Share a job by doing it one after another",
					"make yourself at home": "Feel free to relax here",
				},
			},
			B2: {
				words: {
					landlord: "Someone who rents out a property",
					deposit: "Money held to cover possible damage",
					spacious: "Having plenty of room",
					clutter: "A messy collection of things",
					appliance: "A machine used for a household task",
				},
				phrases: {
					"settle in": "Get comfortable in a new place",
					"do up a flat": "Repair and decorate an apartment",
					"put up a shelf": "Attach a shelf to a wall",
					"keep the noise down": "Make less noise",
					"lock yourself out": "Get stuck outside without your key",
				},
			},
			C1: {
				words: {
					upkeep: "The work and cost of maintaining a home",
					tenant: "Someone who pays rent to live in a property",
					renovation: "Work that restores or improves a building",
					insulation: "Material that keeps heat in or noise out",
					cramped: "Uncomfortably short of space",
				},
				phrases: {
					"wear and tear": "Damage caused by ordinary use over time",
					"put down roots": "Make a long-term home in a place",
					"fall behind on rent": "Fail to make rent payments on time",
					"make do with": "Manage with what is available",
					"give notice": "Formally tell someone you intend to leave",
				},
			},
			C2: {
				words: {
					dilapidated: "In poor condition through age or neglect",
					immaculate: "Perfectly clean and tidy",
					habitable: "Safe and suitable to live in",
					spartan: "Simply furnished with very few comforts",
					amenities: "Features or services that make life easier",
				},
				phrases: {
					"spruce up the place": "Make the place look smarter and fresher",
					"in a state of disrepair":
						"In poor condition through lack of maintenance",
					"live out of a suitcase":
						"Live temporarily without unpacking properly",
					"keep a roof over your head": "Afford a place to live",
					"bursting at the seams": "Much too full or crowded",
				},
			},
		},
	},
	entertainment: {
		emoji: "🎬",
		sets: {
			A1: {
				words: {
					song: "Music with words you sing",
					cinema: "A place to watch films",
					dance: "Move your body to music",
					singer: "A person who sings",
					funny: "Making you laugh",
				},
				phrases: {
					"listen to music": "Spend time hearing songs or tunes",
					"play the piano": "Make music on a piano",
					"my favourite song": "The song I like best",
					"go to the cinema": "See a film on a big screen",
					"I love this film": "I like this film very much",
				},
			},
			A2: {
				words: {
					concert: "A show where people play music",
					actor: "A person who plays a part in a film or play",
					band: "A group of people who play music together",
					story: "What happens in a book or film",
					loud: "Making a lot of noise",
				},
				phrases: {
					"watch a film": "Spend time seeing a movie",
					"sing along": "Sing with music you hear",
					"turn it down": "Make the sound quieter",
					"what's on?": "Ask which films or shows you can see",
					"play it again": "Start the same song or film once more",
				},
			},
			B1: {
				words: {
					audience: "The people watching or listening to a show",
					scene: "Part of a film set in one time and place",
					lyrics: "The words of a song",
					director: "The person who guides actors in a film",
					review: "An opinion about a film, album or show",
				},
				phrases: {
					"based on a true story": "Inspired by real events",
					"play live": "Perform in front of an audience",
					"come out": "Become available to the public",
					"be a fan of": "Really like an artist or style",
					"sell out": "Have no tickets left to buy",
				},
			},
			B2: {
				words: {
					soundtrack: "The music recorded for a film",
					plot: "The main events of a story",
					cast: "All the actors in a production",
					catchy: "Easy to remember and sing",
					sequel: "A film that continues an earlier story",
				},
				phrases: {
					"steal the show": "Attract more attention than anyone else",
					"live up to the hype": "Be as good as people claimed",
					"give away the ending": "Reveal how a story ends",
					"get stuck in your head": "Keep coming back to mind like a tune",
					"play the lead": "Act the main part",
				},
			},
			C1: {
				words: {
					gripping: "Holding your attention completely",
					portrayal: "The way a character or situation is presented",
					genre: "A category defined by its style or subject",
					understated: "Expressive in a subtle, restrained way",
					encore: "An extra performance requested by the audience",
				},
				phrases: {
					"strike a chord": "Connect with someone's emotions",
					"set the tone": "Establish a particular mood",
					"be upstaged by": "Receive less attention than another performer",
					"bring the house down": "Earn an enthusiastic audience response",
					"on the edge of your seat": "Completely caught up in the suspense",
				},
			},
			C2: {
				words: {
					poignant: "Deeply moving, often with sadness",
					dissonance: "A tense combination of musical notes",
					motif: "A recurring musical or visual idea",
					pastiche: "A work imitating another artist's style",
					virtuoso: "A performer of exceptional technical skill",
				},
				phrases: {
					"ring hollow": "Fail to sound emotionally convincing",
					"play to the gallery": "Seek applause at the expense of substance",
					"break the fourth wall": "Address the audience from within a story",
					"tread a fine line": "Balance two closely related effects or risks",
					"leave much to be desired": "Fall well short of expectations",
				},
			},
		},
	},
	shopping: {
		emoji: "🛍️",
		sets: {
			A1: {
				words: {
					price: "The money you pay for something",
					shop: "A place that sells things",
					bag: "Something to carry your shopping in",
					buy: "Give money to get something",
					cheap: "Costing very little money",
				},
				phrases: {
					"how much is this?": "Ask the price of something",
					"pay by card": "Use a bank card to buy something",
					"too expensive": "Costing more than you want to pay",
					"I'll take it": "Say you want to buy something",
					"just looking": "You want to look without help",
				},
			},
			A2: {
				words: {
					receipt: "A record of what you bought and paid",
					size: "How big or small something is",
					change: "Money you get back after paying too much",
					cash: "Money in coins or notes",
					basket: "Something you carry items in while shopping",
				},
				phrases: {
					"try on": "Put on clothes to see if they fit",
					"on sale": "Available at a lower price",
					"pay in cash": "Use coins or notes to pay",
					"look for": "Try to find something",
					"can I help you?": "Offer help to a customer",
				},
			},
			B1: {
				words: {
					refund: "Money returned after a purchase",
					discount: "An amount taken off the price",
					exchange: "Swap one item for another",
					afford: "Have enough money for something",
					delivery: "Bringing an order to your address",
				},
				phrases: {
					"out of stock": "Not available to buy at the moment",
					"take it back": "Return something to the shop",
					"good value": "Worth the price you pay",
					"save up for": "Keep money over time to buy something",
					"place an order": "Ask to buy something for delivery or collection",
				},
			},
			B2: {
				words: {
					bargain: "Something bought for less than its usual value",
					warranty: "A promise to repair or replace a faulty item",
					faulty: "Not working as it should",
					retailer: "A business selling directly to customers",
					overpriced: "Costing more than something is worth",
				},
				phrases: {
					"shop around": "Compare prices before buying",
					"stick to a budget": "Spend no more than planned",
					"get a good deal": "Buy something on favourable terms",
					"proof of purchase": "Evidence that you bought an item",
					"buy on impulse": "Buy suddenly without planning to",
				},
			},
			C1: {
				words: {
					splurge: "Spend a lot on a treat",
					markup: "The amount added to a cost to set a selling price",
					counterfeit: "Made to look like a genuine product",
					surcharge: "A fee added to the usual price",
					compensation: "Payment for loss or inconvenience",
				},
				phrases: {
					"pay over the odds": "Pay more than the usual price",
					"drive a hard bargain": "Negotiate firmly for a better deal",
					"read the fine print": "Check the less obvious terms of an offer",
					"at a fraction of the cost": "For a small part of the usual price",
					"meet someone halfway": "Reach a compromise by both giving a little",
				},
			},
			C2: {
				words: {
					exorbitant: "Unreasonably high in price",
					haggle: "Argue back and forth over a price",
					itemised: "Showing each purchase and its price separately",
					prohibitive: "So expensive that it prevents a purchase",
					knockoff: "A cheap imitation of a branded product",
				},
				phrases: {
					"for a song": "At an unusually low price",
					"pay through the nose": "Pay far too much",
					"let the buyer beware": "Buyers must check the quality before paying",
					"get your money's worth": "Receive full value for what you paid",
					"buy a pig in a poke": "Buy something without checking it first",
				},
			},
		},
	},
	sports: {
		emoji: "🏀",
		sets: {
			A1: {
				words: {
					ball: "A round object used in games",
					run: "Move quickly on foot",
					swim: "Move through water using your body",
					game: "An activity you play for fun or to win",
					fast: "Moving quickly",
				},
				phrases: {
					"play football": "Play a game where you kick a ball",
					"ride a bike": "Travel on a bicycle",
					"go swimming": "Go to a pool or the sea to swim",
					"catch the ball": "Stop a moving ball with your hands",
					"your turn": "It is time for you to play",
				},
			},
			A2: {
				words: {
					team: "A group of people who play together",
					match: "A game between two players or teams",
					coach: "Someone who teaches a sport",
					win: "Come first in a game or race",
					goal: "A point scored by getting the ball into a net",
				},
				phrases: {
					"warm up": "Prepare your body for exercise",
					"score a goal": "Get the ball into the other team's net",
					"keep fit": "Stay healthy by exercising",
					"go for a run": "Run for exercise",
					"join a team": "Become part of a group of players",
				},
			},
			B1: {
				words: {
					race: "A competition to see who is fastest",
					tournament: "A series of games to find a winner",
					referee: "The person who enforces the rules of a game",
					injury: "Damage to part of the body",
					opponent: "A person or team you compete against",
				},
				phrases: {
					"work out": "Exercise to get stronger or fitter",
					"take part in": "Join an activity or competition",
					"cheer someone on": "Shout encouragement to a player",
					"keep up with": "Move at the same speed as someone",
					"break a record": "Achieve a better result than anyone before",
				},
			},
			B2: {
				words: {
					stamina: "The energy to keep going for a long time",
					defeat: "A loss in a competition",
					qualify: "Earn a place in the next round",
					spectator: "A person watching a sporting event",
					draw: "A match in which both sides finish level",
				},
				phrases: {
					"take the lead": "Move into first place",
					"pull out of a race": "Withdraw from a competition",
					"get back in shape": "Become fit again",
					"run out of steam": "Lose the energy to continue",
					"make a comeback": "Return to success after a setback",
				},
			},
			C1: {
				words: {
					underdog: "The competitor considered least likely to win",
					endurance: "The ability to sustain demanding effort",
					momentum: "A growing advantage that helps progress continue",
					rivalry: "Ongoing competition between opponents",
					resilient: "Able to recover quickly from difficulty",
				},
				phrases: {
					"neck and neck": "So close that neither side has a clear lead",
					"rise to the occasion": "Perform well when the pressure is high",
					"go the distance": "Keep going until the very end",
					"have the upper hand": "Have an advantage over an opponent",
					"turn the tables": "Reverse a situation to gain the advantage",
				},
			},
			C2: {
				words: {
					tenacity: "The determination to keep trying despite setbacks",
					outclass: "Perform at a much higher level than an opponent",
					gruelling: "Extremely tiring and demanding",
					agility: "The ability to move quickly and precisely",
					composure: "Calm self-control under pressure",
				},
				phrases: {
					"win by a whisker": "Win by the smallest of margins",
					"snatch victory from the jaws of defeat":
						"Win when a loss seemed certain",
					"give someone a run for their money":
						"Challenge a strong opponent unexpectedly well",
					"rest on your laurels":
						"Rely on past success instead of trying harder",
					"pull off an upset": "Achieve an unexpected win over a favourite",
				},
			},
		},
	},
	nature: {
		emoji: "🏔️",
		sets: {
			A1: {
				words: {
					tree: "A tall plant with a hard trunk and branches",
					sun: "The bright star we see in the day",
					rain: "Water that falls from clouds",
					flower: "The colourful part of a plant",
					bird: "An animal with feathers and wings",
				},
				phrases: {
					"go for a walk": "Walk outside for fun",
					"blue sky": "A clear sky without many clouds",
					"it's raining": "Rain is falling now",
					"in the park": "Inside a public green space",
					"a sunny day": "A day with lots of sunlight",
				},
			},
			A2: {
				words: {
					forest: "A large area full of trees",
					lake: "A large area of water with land around it",
					mountain: "A very high area of land",
					cloudy: "With many clouds in the sky",
					beach: "The sand or stones beside the sea",
				},
				phrases: {
					"go camping": "Sleep outside in a tent",
					"climb a hill": "Walk up to the top of a hill",
					"by the river": "Next to a river",
					"fresh air": "Clean air outside",
					"watch the sunset": "See the sun go down in the evening",
				},
			},
			B1: {
				words: {
					wildlife: "Animals living freely in nature",
					trail: "A path through the countryside",
					valley: "Low land between hills or mountains",
					storm: "Bad weather with strong winds and often rain",
					coast: "The land beside the sea",
				},
				phrases: {
					"set up camp": "Prepare a place to sleep outdoors",
					"get lost": "Become unable to find your way",
					"take shelter": "Find a safe place away from bad weather",
					"pick up litter": "Collect rubbish left on the ground",
					"clear up": "Become fine and bright after bad weather",
				},
			},
			B2: {
				words: {
					habitat: "The natural home of an animal or plant",
					drought: "A long period with little or no rain",
					landscape: "The visible features of an area of land",
					steep: "Rising or falling at a sharp angle",
					endangered: "At risk of dying out as a species",
				},
				phrases: {
					"take in the view": "Pause to enjoy the scenery",
					"die out": "Disappear completely as a species",
					"get caught in a downpour":
						"Be outside when heavy rain starts suddenly",
					"stick to the path": "Stay on the marked route",
					"leave no trace": "Leave a natural place exactly as you found it",
				},
			},
			C1: {
				words: {
					wilderness: "A wild area with little human activity",
					conservation: "Protection of natural places and species",
					erosion: "The gradual wearing away of soil or rock",
					thrive: "Grow or develop very well",
					pristine: "In an unspoilt, original condition",
				},
				phrases: {
					"in full bloom": "With flowers fully open",
					"on the brink of extinction": "Close to disappearing as a species",
					"at the water's edge": "Where the water meets the land",
					"take a toll on": "Gradually damage or weaken something",
					"restore the balance": "Bring a system back to a stable state",
				},
			},
			C2: {
				words: {
					verdant: "Covered in rich green vegetation",
					teeming: "Full of moving, living things",
					barren: "Unable to support much plant life",
					estuary: "The wide tidal mouth of a river",
					undergrowth: "Dense plants growing under trees",
				},
				phrases: {
					"a force of nature": "Something extremely powerful and hard to stop",
					"stem the tide of": "Slow or stop a growing trend",
					"as far as the eye can see": "To the very limits of visible distance",
					"in the dead of winter": "During the coldest part of winter",
					"a delicate ecological balance":
						"An easily disturbed relationship between living things",
				},
			},
		},
	},
	airport: {
		emoji: "✈️",
		sets: {
			A1: {
				words: {
					plane: "A vehicle with wings that flies",
					seat: "A place to sit on a plane",
					gate: "The place where you get on a plane",
					airport: "A place where planes arrive and leave",
					fly: "Travel by plane",
				},
				phrases: {
					"my first flight": "The first time I travel by plane",
					"a window seat": "A seat next to a window",
					"show your passport": "Let someone see your travel document",
					"where is my gate?": "Ask where to go for your flight",
					"on the plane": "Inside the aircraft",
				},
			},
			A2: {
				words: {
					board: "Get on a plane",
					pilot: "The person who flies the plane",
					queue: "A line of people waiting",
					land: "Come down to the ground",
					suitcase: "A large case for clothes when you travel",
				},
				phrases: {
					"boarding pass": "The document you show to get on a plane",
					"take off": "Leave the ground and start flying",
					"hand luggage": "Small bags you take into the cabin",
					"wait in line": "Stand behind other people until it is your turn",
					"on time": "At the planned time",
				},
			},
			B1: {
				words: {
					terminal: "An airport building where passengers arrive or leave",
					aisle: "The space you walk along between the seats",
					security: "The place where staff check passengers and bags",
					customs: "The place where officials check goods entering a country",
					runway: "The long strip where planes take off and land",
				},
				phrases: {
					"go through security": "Pass the airport safety checks",
					"fasten your seat belt":
						"Join the ends of the safety belt around you",
					"catch a flight": "Get to the airport in time to take a plane",
					"baggage claim":
						"The area where you collect checked bags after landing",
					"final call": "The last announcement asking passengers to board",
				},
			},
			B2: {
				words: {
					turbulence: "Rough air that makes a plane shake",
					connection: "A flight you take after arriving on another flight",
					divert: "Send a plane to a different airport",
					allowance: "The amount of baggage included in your fare",
					crew: "The people who work on a plane",
				},
				phrases: {
					"connecting flight": "The next flight on a journey with a stop",
					"clear customs":
						"Finish the checks on goods you bring into a country",
					"overhead locker": "A storage space above the seats",
					"be cleared for takeoff":
						"Have official permission to leave the ground",
					"excess baggage": "Luggage above the weight or size limit",
				},
			},
			C1: {
				words: {
					clearance: "Official permission to move or proceed",
					concourse: "A large open area leading to several gates",
					taxi: "Move along the ground under the plane's own power",
					standby: "A waiting status for passengers without a confirmed seat",
					visibility: "How far the pilot can see clearly",
				},
				phrases: {
					"be bumped from a flight":
						"Lose your seat because the airline sold too many tickets",
					"a tight connection": "Very little time between two flights",
					"circle the airport": "Fly around an airport while waiting to land",
					"at cruising altitude":
						"At the steady height used for most of a flight",
					"be grounded by fog": "Be unable to take off because of thick fog",
				},
			},
			C2: {
				words: {
					airworthy: "In a safe condition to fly",
					disembark: "Leave an aircraft after landing",
					manifest: "An official list of passengers or cargo",
					reroute: "Send a flight along a different path",
					depressurisation: "A drop in air pressure inside the cabin",
				},
				phrases: {
					"abort a landing": "Stop a landing attempt before it is complete",
					"in a holding pattern":
						"Flying a set route while waiting for permission to land",
					"at the captain's discretion": "For the pilot in command to decide",
					"subject to availability":
						"Only possible if a seat or service is free",
					"be denied boarding": "Be refused permission to get on a flight",
				},
			},
		},
	},
	hotel: {
		emoji: "🛎️",
		sets: {
			A1: {
				words: {
					room: "A space in a hotel where you stay",
					bed: "A piece of furniture you sleep in",
					shower: "A place to wash under running water",
					towel: "A piece of cloth you use to dry yourself",
					night: "The time between evening and morning",
				},
				phrases: {
					"a single room": "A room for one person",
					"for two nights": "Staying until the second morning",
					"my room number": "The number on my hotel room door",
					"is breakfast included?": "Ask if the room price covers breakfast",
					"a clean towel": "A towel that is ready to use",
				},
			},
			A2: {
				words: {
					reception: "The desk where hotel guests get help",
					guest: "A person staying at a hotel",
					lift: "A machine that takes people between floors",
					floor: "One level of a building",
					pool: "A place to swim",
				},
				phrases: {
					"check out": "Leave a hotel after paying the bill",
					"a double room": "A room with a bed for two people",
					"an extra pillow": "One more soft support for your head",
					"on the first floor": "On the level marked one",
					"wake me up at seven": "Ask someone to help you wake up at seven",
				},
			},
			B1: {
				words: {
					booking: "An arrangement to keep a room for you",
					available: "Free for someone to use or book",
					view: "What you can see from your window",
					lobby: "The main area just inside a hotel",
					service: "Help a hotel provides for its guests",
				},
				phrases: {
					"confirm a booking": "Check that a room is reserved for you",
					"room service": "Food or drinks brought to your room",
					"leave a message": "Give someone information to pass on",
					"fully booked": "With no rooms left to reserve",
					"a room with a view": "A room overlooking an attractive place",
				},
			},
			B2: {
				words: {
					suite: "A group of connected rooms for one guest or party",
					complimentary: "Provided without an extra charge",
					upgrade: "A change to a better room or service",
					housekeeping: "The hotel staff who clean guest rooms",
					cancellation: "A decision to end a booking before the stay",
				},
				phrases: {
					"extend your stay": "Arrange to leave later than planned",
					"late checkout": "Permission to keep your room past the usual time",
					"request a refund": "Ask to have money returned",
					"a non-refundable rate": "A price you cannot get back if you cancel",
					"within walking distance": "Close enough to reach on foot",
				},
			},
			C1: {
				words: {
					concierge: "A hotel employee who arranges services for guests",
					adjoining: "Next to another room",
					occupancy: "The proportion of rooms in use",
					incidentals: "Extra expenses beyond the room price",
					accessible: "Designed so people with disabilities can use it",
				},
				phrases: {
					"settle the bill": "Pay everything you owe before leaving",
					"at no extra charge": "Without paying more than the agreed price",
					"a room overlooking the bay": "A room with a view across the water",
					"waive the cancellation fee": "Agree not to charge for cancelling",
					"raise a concern": "Tell staff about something that worries you",
				},
			},
			C2: {
				words: {
					accommodate: "Meet a guest's needs or requests",
					discrepancy:
						"A difference between what was agreed and what appears on a bill",
					discretion: "Care in protecting the privacy of guests",
					overbooking:
						"The practice of accepting more reservations than there are rooms",
					opulent: "Richly decorated and luxurious",
				},
				phrases: {
					"at the hotel's expense": "Paid for by the hotel",
					"a gesture of goodwill":
						"Something offered to maintain a good relationship",
					"honour a reservation":
						"Provide the room or service promised in a booking",
					"fall short of expectations":
						"Be less satisfactory than someone hoped",
					"be booked up months in advance":
						"Have no rooms available even a long time before the stay",
				},
			},
		},
	},
	transport: {
		emoji: "🚋",
		sets: {
			A1: {
				words: {
					bus: "A large road vehicle that carries many people",
					train: "A vehicle that travels on rails",
					car: "A small road vehicle for a few people",
					stop: "A place where a bus picks up passengers",
					bike: "A vehicle with two wheels and pedals",
				},
				phrases: {
					"take the bus": "Travel by bus",
					"go by car": "Travel in a car",
					"on foot": "Walking from place to place",
					"where is the station?": "Ask how to find the station",
					"wait for the train": "Stay until the train comes",
				},
			},
			A2: {
				words: {
					tram: "A vehicle that runs on rails along city streets",
					driver: "The person controlling a road vehicle",
					bridge: "A structure that takes you across a river or road",
					underground: "A city railway that runs mainly below the streets",
					corner: "A place where two streets meet",
				},
				phrases: {
					"get on": "Step onto a bus or train",
					"change trains": "Leave one train and take another",
					"the next stop": "The first place the vehicle will stop after here",
					"go straight ahead": "Keep going without turning",
					"take a taxi": "Travel in a car with a driver you pay",
				},
			},
			B1: {
				words: {
					fare: "The price of a journey",
					route: "The way a vehicle goes from one place to another",
					commute: "Travel regularly between home and work",
					traffic: "Vehicles moving along a road",
					timetable: "A list of the times a service runs",
				},
				phrases: {
					"rush hour": "The busy time when many people travel to or from work",
					"miss the bus": "Arrive too late to catch a bus",
					"a return ticket": "One ticket for going somewhere and coming back",
					"give someone a lift": "Take someone somewhere in your car",
					"run late": "Be behind the planned time",
				},
			},
			B2: {
				words: {
					congestion: "Heavy traffic that slows movement",
					transfer: "A change from one service to another",
					pedestrian: "Someone travelling on foot",
					junction: "A point where roads or rail lines meet",
					shuttle: "A service that runs back and forth between places",
				},
				phrases: {
					"a season ticket":
						"A pass for repeated journeys over a period of time",
					"take a shortcut": "Use a quicker way to get somewhere",
					"be held up in traffic": "Be delayed by busy roads",
					"off-peak travel": "Journeys made outside the busiest hours",
					"a replacement bus service": "Buses provided while trains cannot run",
				},
			},
			C1: {
				words: {
					diversion: "An alternative route around a closed road",
					gridlock: "Traffic so heavy that vehicles cannot move",
					interchange: "A hub where several transport routes meet",
					infrastructure:
						"The roads, rails and other systems that support travel",
					subsidise: "Pay part of the cost to keep a service affordable",
				},
				phrases: {
					"ease congestion": "Reduce overcrowding on a road or network",
					"grind to a halt": "Slow down until movement stops completely",
					"a knock-on effect":
						"An indirect consequence that causes further changes",
					"be back up and running": "Be operating again after a disruption",
					"within easy reach": "Close enough to get to without difficulty",
				},
			},
			C2: {
				words: {
					artery: "A major route carrying traffic through an area",
					contraflow:
						"A system that sends traffic along lanes normally used in the opposite direction",
					thoroughfare: "A main road through a town or district",
					bypass: "A road that carries traffic around a built-up area",
					intermodal: "Using more than one form of transport in a journey",
				},
				phrases: {
					"a lifeline for commuters":
						"A service people depend on to get to work",
					"at a standstill": "Unable to move or make progress",
					"bear the cost of delays":
						"Suffer the expense caused by late services",
					"a feat of engineering": "An impressive technical achievement",
					"a seamless transition":
						"A change from one system to another without difficulty",
				},
			},
		},
	},
	interviews: {
		emoji: "📋",
		sets: {
			A1: {
				words: {
					work: "Things you do as part of a job",
					help: "Make something easier for someone",
					learn: "Get a new skill or new knowledge",
					speak: "Say words in a language",
					time: "The hour when something happens",
				},
				phrases: {
					"tell me about yourself": "Ask someone to introduce themselves",
					"I can start today": "Say you are ready to begin now",
					"I speak English": "Say which language you know",
					"nice to meet you both": "Greet two people for the first time",
					"thank you for your time":
						"Politely thank someone at the end of a meeting",
				},
			},
			A2: {
				words: {
					interview: "A meeting to see if a job is right for you",
					skill: "Something you know how to do well",
					company: "A business that sells things or services",
					experience: "Knowledge you get by doing something",
					friendly: "Kind and easy to talk to",
				},
				phrases: {
					"look for work": "Try to find a job",
					"work well with others": "Be good at working in a group",
					"part-time job": "Work for fewer hours than a full working week",
					"tell me more": "Ask someone for more information",
					"when can you start?": "Ask when someone is free to begin work",
				},
			},
			B1: {
				words: {
					candidate: "A person being considered for a job",
					strength: "Something you are good at",
					position: "A particular job in an organisation",
					employer: "A person or company that gives people work",
					confident: "Sure that you can do something well",
				},
				phrases: {
					"give an example": "Describe a real situation to explain your point",
					"meet the requirements": "Have the skills or experience a job needs",
					"a good fit": "Someone well suited to a particular role",
					"hear back from someone": "Receive an answer after making contact",
					"take responsibility for":
						"Accept that a task or result is your duty",
				},
			},
			B2: {
				words: {
					applicant: "Someone who has formally asked for a job",
					qualification:
						"A certificate or skill that makes you suitable for work",
					initiative: "The ability to act without being told what to do",
					reliable: "Someone others can count on",
					reference: "A statement about your work from someone who knows you",
				},
				phrases: {
					"stand out from the crowd":
						"Be noticeably different from other candidates",
					"handle pressure": "Work effectively in stressful situations",
					"walk me through your CV": "Explain your work history step by step",
					"a steep learning curve":
						"A situation where you have to learn a lot quickly",
					"negotiate a salary": "Discuss and agree how much a job will pay",
				},
			},
			C1: {
				words: {
					aptitude: "A natural ability to do something well",
					resourceful: "Good at finding practical solutions with what you have",
					setback: "A problem that delays progress",
					shortlist: "A small group chosen for the final selection stage",
					competency: "An ability needed to perform a job effectively",
				},
				phrases: {
					"draw on past experience": "Use what you learned in earlier roles",
					"a proven track record": "A history of achieving good results",
					"bring something to the table": "Offer a valuable skill or quality",
					"think on your feet": "Respond quickly to an unexpected situation",
					"take constructive criticism":
						"Accept feedback that helps you improve",
				},
			},
			C2: {
				words: {
					acumen: "The ability to make sound judgements quickly",
					candour: "Openness and honesty in what you say",
					equanimity: "A calm state of mind under pressure",
					discernment: "The ability to judge subtle differences well",
					versatility: "The ability to perform many different roles well",
				},
				phrases: {
					"make a compelling case": "Give convincing reasons for a decision",
					"put a positive spin on":
						"Describe something in a way that makes it sound favourable",
					"hold your own": "Perform as well as others in a demanding situation",
					"be forthcoming about": "Speak openly and willingly about something",
					"leave a lasting impression":
						"Make someone remember you long afterwards",
				},
			},
		},
	},
	classroom: {
		emoji: "📚",
		sets: {
			A1: {
				words: {
					teacher: "Someone who helps you learn",
					book: "Pages with words or pictures joined together",
					pen: "Something you use to write in ink",
					school: "A place where children learn",
					read: "Look at written words and understand them",
				},
				phrases: {
					"open your book": "Get your book ready to read",
					"listen to the teacher": "Pay attention to what the teacher says",
					"write your name": "Put your name on the page",
					"can you repeat that?": "Ask to hear something again",
					"I don't understand": "Say that something is not clear",
				},
			},
			A2: {
				words: {
					lesson: "A period of time when you learn something",
					homework: "Schoolwork you do after class",
					classmate: "Someone in the same class as you",
					dictionary: "A book or app that explains words",
					practise: "Do something many times to get better at it",
				},
				phrases: {
					"put your hand up": "Show that you want to speak in class",
					"work in pairs": "Do a task with one other person",
					"look up a word": "Find a word in a dictionary",
					"read aloud": "Say the words as you read them",
					"what does it mean?": "Ask for an explanation",
				},
			},
			B1: {
				words: {
					assignment: "A piece of work a teacher asks you to do",
					subject: "An area you study at school",
					explain: "Help someone understand something",
					project: "A piece of work that takes time and planning",
					discussion: "A conversation where people share ideas",
				},
				phrases: {
					"take notes": "Write down the important points",
					"hand in homework": "Give completed work to a teacher",
					"keep up with the class":
						"Learn at the same pace as the other students",
					"ask a question": "Request information about something",
					"give a presentation": "Explain a topic to a group",
				},
			},
			B2: {
				words: {
					lecture: "A talk given to students about a subject",
					seminar: "A class where a small group discusses a subject",
					syllabus: "A plan of the topics covered in a course",
					participate: "Be actively involved in an activity",
					summarise: "Express the main ideas in a shorter form",
				},
				phrases: {
					"fall behind with coursework":
						"Make less progress on assignments than expected",
					"raise a point": "Introduce an idea for discussion",
					"back up an argument": "Support an opinion with evidence",
					"take something on board": "Understand and consider a suggestion",
					"cover a topic": "Teach or study a particular subject",
				},
			},
			C1: {
				words: {
					curriculum: "The full range of subjects and content taught",
					prerequisite: "Something required before you can start a course",
					critique: "A detailed assessment of strengths and weaknesses",
					hypothesis: "An idea that can be tested against evidence",
					inference: "A conclusion reached from the available evidence",
				},
				phrases: {
					"challenge an assumption": "Question an idea people take for granted",
					"draw a distinction": "Explain how two similar things differ",
					"put theory into practice": "Apply an idea in a real situation",
					"build on an idea": "Develop a point that someone has already made",
					"engage with the material":
						"Think actively about what you are studying",
				},
			},
			C2: {
				words: {
					pedagogy: "The study and practice of teaching",
					erudite: "Showing deep knowledge gained through study",
					digression: "A temporary move away from the main subject",
					synthesis: "The combination of ideas into a coherent whole",
					discourse: "A formal exchange of ideas on a subject",
				},
				phrases: {
					"unpack a concept": "Explain a complex idea by examining its parts",
					"invite scrutiny": "Encourage others to examine something closely",
					"probe a line of reasoning":
						"Examine the steps that led to a conclusion",
					"bridge a gap in knowledge":
						"Supply missing information or understanding",
					"a thought-provoking exchange":
						"A discussion that encourages deeper reflection",
				},
			},
		},
	},
	exams: {
		emoji: "🎓",
		sets: {
			A1: {
				words: {
					test: "A set of questions to see what you know",
					answer: "What you say or write after a question",
					paper: "Something you write on",
					easy: "Simple to do or understand",
					hard: "Difficult to do or understand",
				},
				phrases: {
					"read the question": "Look at what the test asks you to do",
					"write the answer": "Put your answer on the page",
					"choose one": "Pick just one thing",
					"good luck": "Wish someone success",
					"time is up": "There is no time left",
				},
			},
			A2: {
				words: {
					exam: "An important test at school or college",
					pass: "Get a high enough mark to succeed",
					mistake: "Something you do or write incorrectly",
					mark: "A number or letter showing how well you did",
					remember: "Bring something back into your mind",
				},
				phrases: {
					"study for a test": "Learn and practise before a test",
					"check your answers": "Look again for mistakes",
					"fill in the gaps": "Write missing words in empty spaces",
					"take an exam": "Answer the questions in a formal test",
					"get a good mark": "Do well in a test",
				},
			},
			B1: {
				words: {
					revise: "Study material again before an exam",
					result: "The score or grade you get after a test",
					essay: "A piece of writing about a subject",
					section: "One part of a test",
					instructions: "Directions explaining what you need to do",
				},
				phrases: {
					"multiple choice": "A format where you select from several answers",
					"run out of time": "Have no time left to finish a task",
					"make a study plan": "Decide what to study and when",
					"learn by heart": "Memorise something exactly",
					"sit an exam": "Take a formal test",
				},
			},
			B2: {
				words: {
					assessment: "A task used to judge your knowledge or skills",
					criteria: "The standards used to judge a piece of work",
					resit: "Take an exam again after an unsuccessful attempt",
					timed: "Having a fixed amount of time to finish",
					accuracy: "The degree to which answers are correct",
				},
				phrases: {
					"a mock exam": "A practice test under exam conditions",
					"pace yourself": "Control your speed so you can finish on time",
					"rule out an option":
						"Decide that a possible answer cannot be correct",
					"under exam conditions":
						"With the time limits and rules of a real exam",
					"lose marks for": "Get a lower score because of something",
				},
			},
			C1: {
				words: {
					invigilator: "Someone who supervises candidates during an exam",
					threshold: "The minimum score needed for a particular result",
					benchmark: "A standard against which performance is compared",
					comprehension: "The ability to understand what you read or hear",
					paraphrase: "Express the same meaning in different words",
				},
				phrases: {
					"pass with flying colours":
						"Succeed with an exceptionally good result",
					"a borderline result": "A score close to the boundary between grades",
					"draw a blank": "Suddenly be unable to remember something",
					"cram for an exam": "Study intensively just before a test",
					"account for your answer": "Explain the reasoning behind your answer",
				},
			},
			C2: {
				words: {
					moderation: "A review process to ensure consistent marking",
					rubric: "A scoring guide that explains how work is judged",
					proficiency: "A high degree of skill in an area",
					concision: "The quality of expressing ideas clearly in few words",
					ambiguity: "The possibility of more than one interpretation",
				},
				phrases: {
					"substantiate a claim": "Provide evidence that supports a statement",
					"weigh the evidence":
						"Consider the strength of the facts before deciding",
					"qualify a statement": "Limit a claim to make it more precise",
					"scrape through an exam": "Pass by a very small margin",
					"demonstrate a command of":
						"Show a thorough understanding of a subject",
				},
			},
		},
	},
	gaming: {
		emoji: "🎮",
		sets: {
			A1: {
				words: {
					play: "Take part in a game",
					screen: "The part of a device that shows pictures",
					button: "A small part you press to make something happen",
					jump: "Move up into the air",
					star: "A bright shape you can collect in a game",
				},
				phrases: {
					"play with me": "Invite someone to join a game",
					"press the button": "Push a control with your finger",
					"my turn": "Say that you are the next player",
					"try again": "Have another go",
					"game over": "The game has ended",
				},
			},
			A2: {
				words: {
					player: "Someone taking part in a game",
					level: "A stage in a game",
					point: "A unit used to count your score",
					lose: "Fail to win a game",
					online: "Connected to the internet",
				},
				phrases: {
					"start a game": "Begin playing",
					"play together": "Join someone in the same game",
					"beat a level": "Finish a stage successfully",
					"take a turn": "Play when it is your chance",
					"get a high score": "Earn a lot of points",
				},
			},
			B1: {
				words: {
					controller: "A device you hold to play a video game",
					challenge: "A task that tests your ability",
					character: "A person or creature in a game",
					unlock: "Make a new feature available by playing",
					reward: "Something you get for completing a task",
				},
				phrases: {
					"save your progress": "Store your place so you can continue later",
					"level up": "Reach a higher rank or gain new abilities",
					"team up with": "Join another player to work together",
					"take on a challenge": "Try to complete a difficult task",
					"run out of lives": "Use all your chances to continue playing",
				},
			},
			B2: {
				words: {
					strategy: "A plan for achieving a goal",
					quest: "A mission you complete in a game",
					multiplayer: "Designed for several people to play together",
					immersive: "Making you feel part of the game world",
					checkpoint: "A place where the game records your progress",
				},
				phrases: {
					"gain an advantage": "Get into a better position than another player",
					"turn the tide": "Change the course of a game in your favour",
					"get the hang of it": "Learn how to do something through practice",
					"play against the clock": "Try to finish before time runs out",
					"explore an open world":
						"Move freely around a large game environment",
				},
			},
			C1: {
				words: {
					tactics: "Specific actions used to achieve a short-term goal",
					latency: "The delay between an action and a system's response",
					replayability: "The appeal of playing a game more than once",
					progression: "The way abilities or challenges develop as you play",
					mechanic: "A rule or action that shapes how a game works",
				},
				phrases: {
					"outsmart an opponent": "Win by making cleverer decisions",
					"a hidden gem": "An excellent game that few people know about",
					"immerse yourself in": "Become completely involved in an experience",
					"a steep difficulty curve":
						"A rapid increase in how hard a game becomes",
					"push the limits of": "Test how far something can go",
				},
			},
			C2: {
				words: {
					ludic: "Relating to play or games",
					agency: "The power to influence events through meaningful choices",
					verisimilitude: "The quality of seeming real or believable",
					emergent: "Arising from interactions rather than a fixed script",
					asymmetrical: "Giving players different roles or abilities",
				},
				phrases: {
					"suspend disbelief": "Accept an imaginary world as real for a time",
					"subvert expectations":
						"Deliberately challenge what players think will happen",
					"tip the balance in your favour":
						"Make a small change that gives you an advantage",
					"reward lateral thinking":
						"Give an advantage for solving problems in unusual ways",
					"keep players on their toes":
						"Make players stay alert for unexpected changes",
				},
			},
		},
	},
} satisfies Record<
	string,
	{
		emoji: string;
		sets: Record<CefrLevel, VocabularySet>;
	}
>;

export const vocabularyTopics = [
	{ id: "everyday", lists: ["food", "home", "shopping", "conversation"] },
	{ id: "journeys", lists: ["travel", "airport", "hotel", "transport"] },
	{ id: "career", lists: ["work", "interviews", "classroom", "exams"] },
	{ id: "leisure", lists: ["entertainment", "sports", "nature", "gaming"] },
] as const satisfies { id: string; lists: (keyof typeof vocabularyLists)[] }[];
