export type Profile = {
  id: number
  name: string
  tagline: string
  city: string
  category: string
  price: string
  photos: string
  availability: string
  travel: string | null
  photo: number
  description: string
  img?: number
  pronouns?: string
  gender?: string
  age?: string
  height?: string
  cupSize?: string
  hairColour?: string
  eyeColour?: string
  languages?: string[]
  catersTo?: string
  locations?: string[]
  lastActive?: string
  weeklyAvailability?: Record<string, string>
  incallRates?: { duration: string; price: string }[]
  outcallRates?: { duration: string; price: string }[]
  socialLinks?: { platform: string; handle: string }[]
}

/* 24 landing-page profiles from Figma node 26:377 */
export const profiles: Profile[] = [
  { id: 1, name: "Bella", tagline: "", city: "Fort Lauderdale, FL, US", category: "Escort", price: "$600", photos: "11", availability: "Available", travel: null, photo: 1, img: 1, description: "Hey handsome! ❤️ I’m Bella, a gorgeous, naturally beautiful Latina with a playful personality, a sweet smile, and a seductive touch. ✨ Looking to escape your daily routine, unwind, enjoy stimulating conversation, and share some unforgettable moments? Let me add a little excitement, warmth, and temptation to your day. 😉 I love genuine chemistry, playful flirting, laughter, and making every encounter feel special. Whether you’re in the mood for a charming conversation or a more sensual experience, I believe the best moments are all about connection, chemistry, and enjoying the present. Naturally fresh-faced, feminine, and full of positive energy, I bring a little Latin charm and a lot of personality wherever I go. 💋 Want to know more? Feel free to reach out and say hello. Let’s see if we have the chemistry to make your time with Bella unforgettable. 🔥 Sweet, sensual, and a little dangerous… that’s Bella. 😈❤️", pronouns: "She/Her/Hers", gender: "Woman", age: "20s", height: "165 / 5’5\"", hairColour: "Brunette", eyeColour: "Brown", languages: ["English", "Spanish"], catersTo: "Men, Women, and Couples", locations: ["Fort Lauderdale, Florida, United States"], lastActive: "Today", weeklyAvailability: { Monday: "12pm - 8pm", Tuesday: "12pm - 8pm", Wednesday: "Unavailable", Thursday: "5pm - Midnight", Friday: "12pm - 8pm", Saturday: "All day", Sunday: "Unavailable" }, incallRates: [{ duration: "1 hour", price: "US$ 600" }], outcallRates: [{ duration: "1 hour", price: "US$ 700" }] },
  { id: 2, name: "Kel Bright", tagline: "Meant to be? ;)", city: "Portland, OR, US", category: "Escort", price: "$500", photos: "25", availability: "Available", travel: null, photo: 2, img: 2, description: "Hey there! I’m glad you spotted me. :) Can we do something fun together? I can be a fairy princess, your demanding boss, the girl next door… your fantasy will be our reality. I’m Kel. I’m a student, an artist, and a lover of life. I like good food, good comedy, and above all, having a good time. And I want to have a good time with you! Here's a fun fact about me: I thought I was a 32A my whole life, but it turns out I've been measuring wrong—I'm actually a 28DD! Which is great, but it means I need to replace all my lingerie. Can you help? I’m primarily based in Portland, but I travel to Seattle frequently and am available for bookings with sufficient advance. :) I’ll be in Washington, D.c. from January 18-February 3! Bonus points if you take me to see an interesting museum or historical monument. :)" },
  { id: 3, name: "Eva J", tagline: "Want the unforgettable?", city: "Atlanta, GA, US", category: "Escort", price: "$500", photos: "8", availability: "Available", travel: null, photo: 3, img: 3, description: "I'm 5'3\", slim, with long hair and a love for beautiful restaurants, rich conversation, and a perfectly poured glass of wine. I believe the best connections begin with curiosity—those rare moments when hours disappear because the conversation never runs dry. Friends know me for my calming presence and thoughtful nature. If you appreciate wit, warmth, and a little mystery, we will definitely have some fun. I don’t rush, I like teasing and tension. Please introduce yourself properly : Name: Age: Ethnicity: City and State you would like to meet me at: Incall or outcall: Date and time: Duration: Where did you find me: Fetish friendly, no explicit messages or questions. 100 Outcall fee (Transportation)" },
  { id: 4, name: "Sofia León XL & Athletic", tagline: "Athletic trans, looking 4 fuck", city: "Dallas, TX, US", category: "Escort", price: "", photos: "36", availability: "Available", travel: "Dec 8–10: Houston, TX, US", photo: 4, img: 4, description: "Ready for an elite experience? I combine a soft, ultra-feminine aesthetic with a heavy, extra-large secret that completely redefines the silhouette... I spend my days as a personal trainer pushing limits and sculpting a rock-solid body with curves that don’t quit. That means I bring a rare level of athleticism, strength, and unmatched stamina to the bedroom. I’m used to taking charge in the gym, and that dominant confidence carries over flawlessly when it’s time to play. Whether you’re a seasoned admirer of tgirls like me or a curious first-timer, I provide a luxurious, judgment-free space. I value the slow burn and the intentional connection... nothing with me is ever rushed. Highlights: • Elite fitness-model physique (toned, strong, and smooth) • Heavy, XL equipment that commands the room • Confident, dominant energy tailored to your desires • Absolute privacy and high-end discretion Let’s see if you can keep up with a trainer. Click my website to connect with me instantly, check out what awaits, and see you soon xo", pronouns: "She/Her/Hers", gender: "Trans Woman", age: "20s", height: "175 / 5’9\"", hairColour: "Black", eyeColour: "Brown", languages: ["English", "Spanish"], catersTo: "Men, Women, Non-binary, and Couples", locations: ["Dallas, Texas, United States", "Houston, Texas, United States"], lastActive: "Today", weeklyAvailability: { Monday: "All day", Tuesday: "All day", Wednesday: "All day", Thursday: "All day", Friday: "All day", Saturday: "All day", Sunday: "All day" }, incallRates: [{ duration: "1 hour", price: "US$ 400" }], outcallRates: [{ duration: "1 hour", price: "US$ 500" }] },
  { id: 5, name: "Elsie Sinclair", tagline: "Your Cute & Naughty Companion", city: "Austin, TX, US", category: "Escort", price: "$700", photos: "31", availability: "Available", travel: null, photo: 5, img: 5, description: "Do you like your ladies with a blend of smarts, sass, and sensuality? I’m a truly unique woman looking for considerate and interesting gentlemen with whom to spend some quality time. I love nothing more than genuine connections and the exploration of mutual desires. Physically, I’m 5’7” and thin, with soft, curly blonde hair, bright hazel eyes, and a tiny waist to offset my curvy bottom. My personal style mixes nerdy librarian, understated-yet-trendy chic, and modern indie. In polite company, I'm very presentable (although always a knockout!). Lingerie and heels feel just as natural to me as cut-off denim shorts and a white tee. Picture down-to-earth sweetness paired with the confidence of a woman who knows exactly what she wants… Educated and an avid conversationalist, I hold an advanced degree and can talk about a wide range of topics. By day, a successful career woman; by night, an insatiable siren with a naughty side always waiting to break free. My sessions can be a blend of GFE, BDSM, massage, and friendly companionship. I can be as kinky or as traditionally loving as you desire during our time together. I am extremely bi and love spending time with women and couples. If you’re interested in a session with me and one of my friends, don’t be shy, let me know! Verified on P411: P153139" },
  { id: 6, name: "Bri-Ella", tagline: "Hotter in person 🔥", city: "Seattle, WA, US", category: "Escort", price: "$300", photos: "28", availability: "Available", travel: null, photo: 6, img: 6, description: "I don’t bite. 😉 Independent • Upscale • Selective • By Appointment Only. I offer a relaxed quality experience for those who value their time. Private incall. Shower available. Dramatic AF but drama free. Come experience a sensual Nuru Massage/ Body Glide that will leave you hooked. Deeply relaxing. 260 HR - Nuru 400 HR - Erotic Nuru (VIP) 700 90Min Erotic Nuru (VIP) Scroll all the way down for More Rates. Serious inquiries only. Text me when you’re ready to book. Text me your name, age, and the platform you located my ad on 💕 𝗧𝗡𝗔 𝗩𝗘𝗥𝗜𝗙𝗜𝗘𝗗 ☞ 🎀 ʙʀɪ ᴇʟʟᴀ 🎀 ATF! 100+ Reviews" },
  { id: 7, name: "Jessica Alva", tagline: "Peruvian hottie", city: "Tampa, FL, US", category: "Escort", price: "", photos: "10", availability: "Available", travel: null, photo: 7, img: 7, description: "I’m Jessica Alva, a Latina from Peru who calls Orlando, Florida, home. I speak English and Spanish, and I’m here to meet discreet friends who enjoy good company and know how to keep things fun. I like people who are kind, keep their word, and can make me laugh halfway through a sentence. If you’re easygoing and a little playful, we’ll probably get along. 👻 Snapchat · jessicaperualva 📲 Call or text · 689-254-4338 💌 Website · www.jessicaalva.com⁠￼" },
  { id: 8, name: "Yvette Moroccan Beauty", tagline: "Rare Exotic Moroccan Beauty!", city: "Miami, FL, US", category: "Escort", price: "$200", photos: "7", availability: "Available", travel: null, photo: 8, img: 8, description: "Hi gentlemen! I provide professional companionship for any sort of event in your life... I'm the one for you.. I'm a bombshell Moroccan beauty that will enhance your day or night, making it so memorable that you'll have to return for more.. Moments spent with me are fondly unforgettable and refreshing to your soul. When seeking elegance and sensational beauty, I'm nothing short of perfection classy and confident, I’m well-traveled and our time spent together will have you on cloud 9! Yvette 708-937-3030" },
  { id: 9, name: "Val Hot", tagline: "late 20s, come wreck me 🔥", city: "Washington DC, DC, US", category: "Escort", price: "$550", photos: "7", availability: "Available", travel: null, photo: 9, img: 9, description: "Late 20s, soft face, feminine energy that turns a little dirty once the door closes. I like looking pretty when I walk in, then getting closer. No stiff act. Dates with me stay flirty and easy. A little talking, then we get near. You show up polite and I match the vibe. The body is what you notice first. What keeps it good is that it never feels forced. If a soft girl in her late 20s who likes it a little nasty is what you want, keep the first message short and nice." },
  { id: 10, name: "Aaliyah Valentine", tagline: "Exceptional by Design", city: "Atlanta, GA, US", category: "Escort", price: "$500", photos: "14", availability: "Available", travel: "Jan 13–17, 2027: San Juan, Puerto Rico", photo: 10, img: 10, description: "Hello, My name is Aaliyah, a sensual and adventurous companion based in Atlanta, and always available for FMTY/DMTY! I am a caramel dipped beauty with soft, naturally full lips and satin skin. My soft curves and warm embrace invite you to hold me close. My southern charm, chocolate eyes, and pampering touch are an intoxicating combination. Enticing, intelligent, and attentive are some ways to describe my personality. With me, you will always have my undivided attention as we make our temporary escape from this world. Our time together will be filled with hearty laughs and lasting memories. This is where your desires come to life in a space where you can truly unwind. I can’t wait to get in touch and plan our time together. So what are you waiting for? View my reviews here: TER: 350615, 412658 P411: P338123 PD: AaliyahV *Duos available* **Fetish friendly** ***Couples add 500** A few simple joys that make life sweeter: -Fresh, vibrant flower bouquets (bonus points if you surprise me with one) -Veuve Clicquot Champagne or a sweet wine -Activity dates such as axe throwing, golfing, or catching a game live - Dinner dates where conversation flows like the wine -Traveling: passport ready, memories loading Let's connect: Newsletter: https://beacons.ai/aaliyahvalentine" },
  { id: 11, name: "Sara", tagline: "Cuban Baby", city: "Miami, FL, US", category: "Escort", price: "", photos: "15", availability: "Available", travel: null, photo: 11, img: 11, description: "Let’s have fun and p4rtY ❄️! Hey baby, I’m Sara. Yes, I’m real! We can both verify through a quick video call before meeting. I offer outcall only. I accept Zelle, Cashapp, Apple Pay, PayPal and Cash. Always willing to negotiate $. I’m here to help turn your fantasies into reality and create an experience you won’t forget. I love making people feel desired, relaxed, and completely comfortable around me. I’m confident, feminine, and love embracing my curves — with a slim waist and a playful personality that keeps things exciting. I enjoy living life to the fullest, having fun, and traveling whenever I get the chance. Making others feel amazing is something I truly enjoy, and creating a memorable connection is always my priority." },
  { id: 12, name: "Malaysia", tagline: "Found what you’re looking for?", city: "Alexandria, VA, US", category: "Escort", price: "$450", photos: "15", availability: "Available", travel: null, photo: 12, img: 12, description: "Everything you Imagine and More🌹. Sexy, Discreet & Driven …💕 Before Appointment Etiquette 📌 Clients asked to be showered & cleaned before Appointment. 📌Be mindful to instructions & let me know if any updates when booking as clients “No Call / No Show” or unable to follow instructions will be terminated from booking." },
  { id: 13, name: "Contessa Klaudia Keys", tagline: "Pro Domme | FLR Experience", city: "New York, NY, US", category: "BDSM", price: "$600", photos: "11", availability: "Available", travel: "Dec 5–10: Austin, TX, US", photo: 13, img: 13, description: "Bring me what you hide, and I will show you what it is worth. You have given everything to the life you built, and kept nothing alive for yourself. What you want is the one thing you cannot ask for. To hand yourself over, and be what you truly are: submissive. My beauty invites you. My cruelty teaches you where you stand. Here, you set it down, and you wait on my word. To me, what you hide is the best of you. I choose carefully. If I choose you, you will know. *All applicants must apply via my website: www.klaudiakeys.com", pronouns: "She/Her/Hers", gender: "Woman", age: "30s", height: "170 / 5'7\"", hairColour: "Black", eyeColour: "Green", languages: ["English", "Italian"], catersTo: "Men and Couples", locations: ["New York, New York, United States", "Austin, Texas, United States"], lastActive: "Yesterday", weeklyAvailability: { Monday: "10am - 6pm", Tuesday: "10am - 6pm", Wednesday: "10am - 6pm", Thursday: "10am - 6pm", Friday: "10am - 6pm", Saturday: "Unavailable", Sunday: "Unavailable" }, incallRates: [{ duration: "1 hour", price: "US$ 600" }, { duration: "2 hours", price: "US$ 1,000" }], outcallRates: [{ duration: "2 hours", price: "US$ 1,200" }], socialLinks: [{ platform: "Twitter", handle: "@klaudiakeys" }] },
  { id: 14, name: "SkyRay", tagline: "Upscale Sensual Touch", city: "Los Angeles, CA, US", category: "Massage", price: "$380", photos: "10", availability: "Available", travel: null, photo: 14, img: 14, description: "🩵I am here to guide you into the deep, radiant heart of Tantra with Sensual Touch! But I have a confession: I have an absolute weakness for the power of physical connection!! About me : I am European girl & love compassionate , loyal , generous men 🐳 I’d like to offer hugs an intimate conversation and of course High-Quality sensual Massage ❣️ All my pics belongs to me , 💯 real & I’m verified Provider exclusively for Tryst 🌈 😘Hey Dearest ones please read my ENTIRE AD before contacting me 👇 🌹 Book via TEXT ONLY a Tantric Massage Session Now ! CALLS will NOT be answered nor returned.", pronouns: "She/Her/Hers", gender: "Woman", age: "30s", height: "163 / 5’4\"", hairColour: "Blonde", eyeColour: "Blue", languages: ["English", "Russian"], catersTo: "Men", locations: ["Los Angeles, California, United States"], lastActive: "Today", weeklyAvailability: { Monday: "10am - 7pm", Tuesday: "10am - 7pm", Wednesday: "Unavailable", Thursday: "10am - 7pm", Friday: "10am - 7pm", Saturday: "12pm - 5pm", Sunday: "Unavailable" }, incallRates: [{ duration: "1 hour", price: "US$ 380" }, { duration: "90 min", price: "US$ 500" }] },
  { id: 15, name: "Darcee", tagline: "Nash/Knox Authentic Connection", city: "Knoxville, TN, US", category: "Escort", price: "$450", photos: "15", availability: "Available", travel: null, photo: 15, img: 15, description: "I'm Darcee, a Tennessee native, girl-next-door-type who's ready to make a special connection! I want to create a truly intimate, comforting, real experience for us, where conversation flows naturally, and you feel completely seen. I have a bright, lighthearted personality, a good sense of humor, and I love to help someone relax and be themselves. I'm an avid reader and studied English in school, but I also enjoy a good night out, exploring new places, and going to shows. Sharing music is the quickest way to my heart, so you bring the soundtrack, and I'll bring the curves. Text me to discuss details for our time together, I can't wait to meet you x For anyone feeling especially generous, my Throne wishlist is @darceeclaire https://throne.com/darceeclaire Follow my Twitter 💛 @darceeclaire 615-866-2345 Screening/Deposit Required" },
  { id: 16, name: "Brooke", tagline: "Fit & Fun", city: "Scottsdale, AZ, US", category: "Escort", price: "$600", photos: "19", availability: "Today", travel: null, photo: 16, img: 16, description: "My task is to immerse you in a world of pure pleasure and sensuality. I'm very friendly and open-minded. My goal is to create unforgettable moments where you can feel completely comfortable, relaxed, and at ease. If you are looking to enjoy exceptional company and spend a lovely time together, you are in the right place. Together we will create an atmosphere filled with warmth and harmony, where your body will open up and enjoy every second. Don’t hesitate to call Brooke 💋💋" },
  { id: 17, name: "Julie", tagline: "sweet college girl", city: "Eugene, OR, US", category: "Escort", price: "$550", photos: "4", availability: "Today", travel: null, photo: 17, img: 17, description: "hey, im juliet 💋 im sweet, naturally affectionate and a little playful once we get comfortable.. i enjoy good company, genuine chemistry and those moments when you can forget about everything else for a while… my photos are real and what you see is what you get.. i value privacy and discretion just as much as you do.. im available for outcalls only, during the day or at night, provided your location is safe and verified 💋 gentlemen, ladies and couples are all welcome… i appreciate good manners, cleanliness and mutual respect whether youre looking for some affection, playful company or a little escape from your usual routine, i’d love to spend some time with you.. send me a message, tell me a little about yourself and we’ll take it from there 💋 kisses, juliet x" },
  { id: 18, name: "Keeley", tagline: "Come curious. Leave satisfied.", city: "Yesterday", category: "Escort", price: "$400", photos: "40", availability: "Playful, Grown & a Little Dangerous | Flirty with ", travel: null, photo: 18, img: 18, description: "Playful, Grown & a Little Dangerous | Flirty with a Kinky Smile Happy Holidays Guys 💋🎄 🎅 SANTA, I'VE BEEN A VERY NAUGHTY GIRL THIS YEAR I've checked my list twice, and let's just say… NICE didn't make the cut All I want for Christmas is a handsome new toy with a heartbeat, a wicked smile, and absolutely no objections to being unwrapped! 😈 I've got mistletoe hanging, stockings waiting to be stuffed, and Christmas wishes that would make even Santa blush! I've got bells to jingle, candy canes to lick, packages to unwrap, and a little holiday magic that doesn't come in a bottle.😘 So, have you been naughty or nice? Because I have a soft spot for boys who know how to be good toys!🪀🧸 Baby, it's cold outside… come warm up by my Christmas tree. I promise the only thing getting tied up in ribbons won't be the presents! Santa brings the presents... I make the naughty memories 🔥 Limited holiday availability. Naughty boys encouraged to inquire! ........... I’m a confident Domme with a flirtatious laugh, a soft touch… and a naughty streak I don’t hide very well. I bring warmth, charm, and just enough delicious dominance to keep your pulse up and your mind curious. I love chemistry-driven encounters with teasing banter, subtle power play, and exploring fantasies in a relaxed, judgment-free space. I can be sweet and playful, or gently take the reins when you want to let go. Pegging, light-to-moderate BDSM, and consensual kink are welcome for those who enjoy a confident woman who knows exactly how to mix fun with a little edge. I’m attentive, intuitive, and experienced—whether you’re craving flirtation, laughter, sensual exploration, or a hint of “naughty but nice,” I know how to make our time feel exciting, effortless, and unforgettable. Fun first. Consent always. Come curious… I’ll take care of the rest ✨ . ●BOOKING & CONTACT POLICY Availability 8am-10pm Daily 567-440-8561 Text or WhatsApp DM Cash preferred Only VENMO or CHIME at this time: @KeeleyX I am drug-free, maintain hygiene and presentation I expect the same. My standards are not negotiable, and I am highly selective about who I spend my time with. • Text preferred, email, DM | DO *NOT CALL* • 24–4 hours, advance notice appreciated • Please include a recent photo ID for verification • Serious, respectful inquiries only ● PLEASE USE THIS TEMPLATE WHEN TEXTING 👇🏽 Hello Keeley, I found you on Tryst. My name is — Length and type of session — Requested date & time — GFE • Sensual massage • Body slide massage (Nuru-like) • White • Black • Raceplay • BDSM • Femdom • Findom • Domination • Domme • Dominatrix • Submission • Bondage • Pet/Cat/Puppy/Pony play • Sissy • Feminization • CD • Chastity • Cages • CBT • TPE • Power exchange • Pegging 💜 • Foot worship Low-effort messages will not receive a response. I do not answer one-word messages such as “Hi,” “Hey,” “Hello,” or “What’s up?” If you haven’t heard back, this is likely why. Introduce yourself properly and be clear use my template. Do not text me explicitly. Explicit messages will not receive a response. You play by my rules. 📍 Toledo Private residence • Quiet • Discreet In-call only • Don't ask about outcall DM preferred. Please do not call my phone as I'm not able to answer on the spot many times." },
  { id: 19, name: "Mar.", tagline: "Yes, it's a nude body rub", city: "Miami, FL, US", category: "Massage", price: "$300", photos: "10", availability: "Today", travel: null, photo: 19, img: 19, description: "English /Spanish ✅Introduce yourself first : name, age, ethnicity and the time you want to meet. 🛑I will just ignore messages as \"hi, avail, available now \" My incall 📌North Miami Outcalls to Hollywood & Ft Lauderdale with previous 3 hrs notice minimum TER 396035 P411 P433536 ⏰ I'm available mostly from 10am until 9 pm, but this may change depending on my personal schedule, please ask for availability the same day you want to meet. ✅www.bodyrubs.info Only TEXTS please!! I don't answer phone   ***Please note I'm not always available to answer my phone, texting is the easiest way to get in touch with me*** 60 min sensual body rub $300 ( note : late night appointments ,after 8 pm, will have an increased $100 rate and mandatory screening) 1 hour in advance notice is preferred I'm barely ever available last minute I also don't hold appointments in lot of advance unless deposit, if you are interested in lock a certain spot $50 deposit required. If you are not deposit ready you can try reaching out me close to the time you want to meet Any explicit request will finish our conversation" },
  { id: 20, name: "Karina", tagline: "GFe one hour 550,hhr350", city: "Miami, FL, US", category: "Escort", price: "$550", photos: "7", availability: "Today", travel: "Dec 8–12: Denver, CO, US", photo: 20, img: 20, description: "Hello Gentlemen my name is Karina !I am Gergeous Brunette Beauty .I am hot model and looking for fun!Very intelligent,discreet and with sweet soul and all natural!I like to go to dates and spend beautiful lovely time together.We will have a great time together.Cant wait to see you guys .Your beautiful Karina" },
  { id: 21, name: "Jessie", tagline: "Fit Fun and Flirty", city: "Chandler, AZ, US", category: "Escort", price: "$600", photos: "25", availability: "Today", travel: "Nov 28 – Dec 20: Scottsdale, AZ, US", photo: 21, img: 21, description: "Hello gentlemen, I am an exclusive luxury companion catering to the elite gentleman who prefers the finer things in life. You will find me confident and charismatic, generally attracting sophisticated gentlemen who value beauty, elegance, intelligence, and depth. In private I am passionate, erotic, naughty, and adventurous. I will put you at ease the moment we meet and my presence will give you a sense of comfort and relaxation. I believe in quality over quantity which is why I only cater to gentlemen who appreciate quality encounters with a wonderful companion. I am available for hour visits, multiple hour visits, dinner dates, outdoor activities, and overnight/weekend getaways. . Don’t hesitate to call Xoxo Jessie 🫦" },
  { id: 22, name: "Hannah", tagline: "Korean Baby Doll", city: "Irving, TX, US", category: "Escort", price: "$200", photos: "6", availability: "Today", travel: null, photo: 22, img: 22, description: "Hello Gentlemen, I’m your 1st Choice Korean Baby Doll explore your fantasies NEW IN TOWN ACCEPTING NEW FRIENDS Juicy Peach Always Smelling Good 100% Real Pic You won’t regret it! I’m ready to fulfill your desires! Contact me when you ready for fun No Anal, No Travel, Please don’t ask. Screening needed for all first time visitors. You must over 21." },
  { id: 23, name: "Samantha", tagline: "The best kitty in the city", city: "St. Petersburg, FL, US", category: "Escort", price: "$400", photos: "12", availability: "Today", travel: null, photo: 23, img: 23, description: "Hello guys, Please text me directly for my updated photos. I am a beautiful local model. Always, hot and sensual for you. Definitely your most perfect pick. Love to take care of all your desires just wait and see. Come play with me, your little sexy kitten. Promise will keep you coming back for more. Looking for a good time, come over. Conveniently located in Westshore Tampa Highly reviewed" },
  { id: 24, name: "Zara", tagline: "Quality high class bodywork", city: "Miami, FL, US", category: "Massage", price: "$440", photos: "3", availability: "This Week", travel: "Dec 18–31: Fort Lauderdale, FL, US", photo: 24, img: 24, description: "Hello to all. I offer Tantric Massage in the Miami/LA/Palm Beach area. My sessions are unique with compassion and kindness being most importnant. I love meeting new people and have a very warm welcoming presence, open to help you along your healing journey. I love blending sacred sensual Tantra with massage and other modalities Some things that I offer, Tantric Massage to men and women, body to body N massage couples, reflexology, N Japanese B2B, hypnosis Our sessions can be light and playful as much deep and transformative. Be in touch and I’m looking forward to meeting you :) I offer high quality in studio appointments and also available are luxury concierge in-residence appointments to your home or hotel. This service has different rates as listed here Warmly, Kali" },
]

export const profileImages = Object.entries(
  import.meta.glob<string>('./assets/figma/profile-*.png', { eager: true, query: '?url', import: 'default' }),
)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, image]) => image)

/* 621 profiles extracted from the 27 Figma result pages
   (22 categories + 5 countries). Each "Find just what you're
   looking for on Tryst" tag points to its set. */
import categoriesJson from './categories.json'

export type Category = { label: string; node: string; profiles: Profile[] }
export const categories = categoriesJson as unknown as Record<string, Category>

/* visible tag -> result set */
export const tagToCategory: Record<string, string> = {
  'Female escorts': 'female',
  'Male escorts': 'male',
  'Non-binary': 'non-binary',
  'Trans escorts': 'trans',
  'Hispanic escorts': 'hispanic',
  'Asian escorts': 'asian',
  'Black escorts': 'black',
  'Busty escorts': 'busty',
  'Curvy escorts': 'curvy',
  'BBW escorts': 'bbw',
  'Petite escorts': 'petite',
  'Available now': 'available-now',
  'Tall escorts': 'tall',
  'Red-haired escorts': 'red-haired',
  'Blonde escorts': 'blonde',
  'Brunette escorts': 'brunette',
  'Mature escorts': 'mature',
  'Massage providers': 'massage',
  '420-friendly providers': '420',
  BDSM: 'bdsm',
  'Pregnant escorts': 'pregnant',
  'Tattooed escorts': 'tattooed',
  'United States': 'united-states',
  Canada: 'canada',
  Australia: 'australia',
  'New Zealand': 'new-zealand',
  'United Kingdom': 'united-kingdom',
}

/* gender filter pills in the search bar */
export const genderToCategory: Record<string, string> = {
  Female: 'female',
  Male: 'male',
  'Non-binary': 'non-binary',
  'Trans Only': 'trans',
}

/* global index to open any profile by id */
export const profilesById: Map<number, Profile> = new Map([
  ...profiles.map(p => [p.id, p] as [number, Profile]),
  ...Object.values(categories).flatMap(c => c.profiles.map(p => [p.id, p] as [number, Profile])),
])

/* 621 cropped photos from the Figma grids */
const peopleUrls = Object.entries(
  import.meta.glob<string>('./assets/people/*.webp', { eager: true, query: '?url', import: 'default' }),
).reduce<Record<number, string>>((acc, [path, url]) => {
  const id = Number(path.replace(/\D+/g, ''))
  if (id) acc[id] = url
  return acc
}, {})

/* profile photo: its own from Figma, or the landing-page one as fallback */
export function photoFor(profile: Profile): string {
  return (profile.img && peopleUrls[profile.img]) || profileImages[profile.photo - 1]
}

export const genderOptions = ['Female', 'Male', 'Non-binary', 'Trans Only'] as const
export const distanceOptions = ['within 30mi', 'within 5mi', 'within 15mi', 'within 60mi']

export const availabilityOptions = ['Any time', 'Available', 'Today', 'This Week']
export const sortOptions = ['Recommended', 'Recently active', 'Price: low to high', 'Price: high to low']
export const categoryOptions = ['Any', 'Escort', 'Massage', 'BDSM', 'Online']

export const browseColumns: { title: string; width: 'narrow' | 'wide'; items: string[] }[] = [
  { title: 'By Gender', width: 'narrow', items: ['Female escorts', 'Male escorts', 'Non-binary'] },
  {
    title: 'By Category',
    width: 'wide',
    items: [
      'Trans escorts', 'Hispanic escorts', 'Asian escorts', 'Black escorts',
      'Busty escorts', 'Curvy escorts', 'BBW escorts', 'Petite escorts',
      'Available now', 'Tall escorts', 'Red-haired escorts', 'Blonde escorts',
      'Brunette escorts', 'Mature escorts', 'Massage providers',
      '420-friendly providers', 'BDSM', 'Pregnant escorts', 'Tattooed escorts',
    ],
  },
  {
    title: 'By Country',
    width: 'narrow',
    items: ['United States', 'Canada', 'Australia', 'New Zealand', 'United Kingdom', 'View all locations'],
  },
]

export const testimonials: { quote: string; source: string }[] = [
  {
    quote: 'Thank you so so much for all of your help Tryst team! I’m sure your team faces daily stress. Please know that you have helped change one person entire life by allowing me to be on the site to start getting work. You have no idea how having access to your website as a resource will end up in helping to change my life. I’m currently trying to buy a house and this is the beginning of getting towards that dream. Your team touches hearts and are deeply appreciated.',
    source: 'May 2023 | via Email',
  },
  {
    quote: "I absolutely LOVE you guys! I have NEVER had a better forum to advertise on, and I've done this over 10 years.",
    source: 'March 2022 | via Email',
  },
  {
    quote: "I love your site and appreciate all the great opportunities I've been blessed with because of it!",
    source: 'January 2022 | via Email',
  },
  {
    quote: "You are The Absolute Best! I have never had an easier time and I truly can't express my heartfelt gratitude for you patience, interest, understanding and problem solving skills (and people skills). Thank you a million times over. You are priceless. Huge Fan.",
    source: 'October 2023 | via Email',
  },
]

export const bookingTips = [
  {
    title: '🔍 Screening',
    body: 'Many workers will require their clients to submit themselves to some level of screening. This process will vary from sex work to sex worker and will often involve some form of identification.',
  },
  {
    title: '💸 Payment',
    body: 'Many workers prefer cash payments. But some may have other preferences for how they receive payments and deposits, such as via crypto-currency.',
  },
  {
    title: '⏰ Time',
    body: 'Just as many other freelancers, sex workers do not work 24/7 and may not be available exactly when you want them. Please be courteous towards their listed availabilities and allow a reasonable amount time for them to respond.',
  },
]

export const interviews = [
  {
    title: 'A Tryst With Houston Escort Dee Marie',
    author: 'Misty Wren',
    excerpt: 'In our sex worker interview series "A Tryst With" we get to know Houston escort Dee Marie, discuss the soft and sensual side of working across modalities, and the amazing connections made through travel (for business and pleasure).',
    image: 'https://tryst-blog-assets.a4cdn.org/2026/10/A_Tryst_With_Houston_Escort_Dee_Marie_header.png',
  },
  {
    title: 'A Tryst With Vancouver Escort Joni Celeste',
    author: 'Misty Wren',
    excerpt: 'In our sex worker interview series "A Tryst With..." we speak with Vancouver escort Joni Celeste about care work, lapsed Catholicism, and liberation through enthusiastically embracing our desires!',
    image: 'https://tryst-blog-assets.a4cdn.org/2026/10/A_Tryst_With_Vancouver_Escort_Joni_Celeste_header.png',
  },
  { title: 'A Tryst With Oakland Domme Mistress Ritual', author: 'Misty Wren', excerpt: '', image: 'https://tryst-blog-assets.a4cdn.org/2026/09/A_Tryst_With_Oakland_Domme_Mistress_Ritual_header.png' },
  { title: 'A Tryst With San Francisco Mistress Blaze', author: 'Misty Wren', excerpt: '', image: 'https://tryst-blog-assets.a4cdn.org/2026/08/A_Tryst_With_San_Francisco_Mistress_Blaze_header.png' },
  { title: 'A Tryst With New York Dominatrix Domina Delphi', author: 'Misty Wren', excerpt: '', image: 'https://tryst-blog-assets.a4cdn.org/2026/08/A_Tryst_With_Brooklyn_Dominatrix_Delphi_header.png' },
]

export const blogPosts = [
  {
    tag: 'Articles',
    title: 'How Sex Work Changed the Way I Think About Love and Relationships',
    author: 'Eva Vitale',
    excerpt: 'Eva Vitale discusses dating, and how sex work has influenced her understanding of desire, intimacy, and her belief in love.',
    image: 'https://tryst-blog-assets.a4cdn.org/2026/09/How_Sex_Work_Changed_the_Way_I_Think_about_Love_and_Relationships.JPG',
  },
  {
    tag: 'Discrimination',
    title: '”Finally, not Cosplay!”: Appropriating Strippers, Censoring Authenticity',
    author: 'Sensual Radiance',
    excerpt: 'Alyssa Aparicio urges sex workers to march on in the face of deplatforming and whorephobia, and celebrates the visual love letters and stripper aesthetics that only community can create.',
    image: 'https://tryst-blog-assets.a4cdn.org/2026/10/261005_Finally-_Not_Cosplay-.png',
  },
  { tag: 'Interviews', title: 'A Tryst With New York Domme Dahlia Damoiselle', author: 'Misty Wren', excerpt: '', image: 'https://tryst-blog-assets.a4cdn.org/2026/11/A-Tryst-With-New-York-BDSM-Practitioner-Dahlia-Damoiselle.png' },
  { tag: 'Reviews', title: 'Whoreview: Dancing to the Stormwater and other cautionary tales from my cunt', author: 'empress mirage, thepasteldomina', excerpt: '', image: 'https://tryst-blog-assets.a4cdn.org/2026/10/-------Whoreview_-Dancing-to-the-Stormwater_-and-other-cautionary-tales-from-my-cunt.png' },
  { tag: 'Reviews', title: 'All Hookers Go to Heaven', author: 'empress mirage, thepasteldomina', excerpt: '', image: 'https://tryst-blog-assets.a4cdn.org/2026/09/All_Hookers_Go_To_Heaven.png' },
]

export const supportColumns = [
  {
    title: 'Product:',
    body: 'The involvement of sex workers in our product development is vital to ensure that we are helping workers inside our business. We are still a very young project but thus far we have included feature sets that allow more options around gender, and the ability for trans folk to list their gender alongside their trans status if they wish. We also have implemented a free plan which allows those who may not be able to afford it, to have a verified ad. We have in house support which is free for all Tryst members, client or worker.',
  },
  {
    title: 'Financially:',
    body: 'As of August 2020, and despite Covid-19, we have supported and donated to over 20 organisations based in harm reduction, sex work and education. You can find a full list of these organisations here. We strongly believe in continuing to give back to this community and helping fund the incredible organisers dedicated to fighting for the rights of sex workers around the globe. These activists are experts in their field and their voices need to be amplified. You can find a full list here.',
  },
  {
    title: 'Activism:',
    body: 'We usually like to leave this one to the experts who have overseen the industry for decades, but given our background and expertise in tech, we do often speak on digital rights panels and the like to help bridge the gap between the tech and sex work communities. We believe that many tech founders lack the right education to properly understand the effects of censorship and the erasure of marginalised communities. We hope that by helping and guiding them towards experts and activists that this will lead to long term positive change.',
  },
]

export const friends = [
  'The Australian School of Sexuality',
  'Star Health',
  'Sex Worker Oz',
  'Playful Promises',
  'The Satisfaction Project',
  'The Archive',
  'Old Pros',
]

export const footerNav = [
  { title: 'Menu', items: ['Home', 'Memberships & Pricing', 'Sign Up', 'Login'] },
  { title: 'Browse', items: ['Locations', 'All Escorts', 'Backpage Alternatives'] },
  {
    title: 'Resources',
    items: ['Blog', 'TLC Donation Matching', 'Resources', '#AcceptanceMatters', 'Escort Terms', 'Tryst.link FAQ', 'Sex Work FAQ', 'Tryst Status'],
  },
  {
    title: 'Platform',
    items: ['Help / Support', 'About', 'Social', 'Terms', 'Privacy', 'Legal Notices', 'Anti-Exploitation Policy'],
  },
]

export const footerCities = [
  'Melbourne escorts', 'Sydney escorts', 'Brisbane escorts', 'Perth escorts',
  'Canberra escorts', 'Gold Coast escorts', 'Adelaide escorts', 'Newcastle escorts',
  'Sunshine Coast escorts', 'Byron Bay escorts', 'Hobart escorts',
]
