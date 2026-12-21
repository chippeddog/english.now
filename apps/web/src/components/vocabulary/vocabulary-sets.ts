import type { CefrLevel } from "@/types/lesson";

export const SET_LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export type VocabularySet = {
	words: Record<string, string>;
	phrases: Record<string, string>;
};

// The first word and phrase are the preview for this level. Meanings describe
// the sense used in this topic, even when the word has other common uses.
export const vocabularyTopics = [
	{
		id: "travel",
		position: "0.5% 0.5%",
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
	{
		id: "food",
		position: "50% 0.5%",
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
	{
		id: "conversation",
		position: "99.5% 0.5%",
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
	{
		id: "work",
		position: "0.5% 50%",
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
	{
		id: "home",
		position: "50% 50%",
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
	{
		id: "entertainment",
		position: "99.5% 50%",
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
	{
		id: "shopping",
		position: "0.5% 99.5%",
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
	{
		id: "sports",
		position: "50% 99.5%",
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
	{
		id: "nature",
		position: "99.5% 99.5%",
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
] as const satisfies {
	id: string;
	position: string;
	sets: Record<CefrLevel, VocabularySet>;
}[];
