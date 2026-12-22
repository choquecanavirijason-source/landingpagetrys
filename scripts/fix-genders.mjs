#!/usr/bin/env node
// One-time: re-tag profiles.json gender field by first-name heuristic.
// The original scrape mis-assigned gender (women tagged as Man).

import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const file = join(__dirname, '..', 'public', 'profiles.json')
const raw = JSON.parse(readFileSync(file, 'utf8'))

const MALE_FIRST = new Set([
  'aaron','adam','adrian','adriano','aidan','aiden','alan','albert','alberto','alec','alejandro',
  'alessandro','alex','alexander','alexis','alfonso','alfred','ali','allen','alvaro','andre','andrea',
  'andreas','andres','andrew','andy','angel','angelo','anthony','antoine','anton','antonio','archer',
  'archie','ariel','armando','arnold','arthur','ash','asher','ashton','atlas','august','austin','axel',
  'barry','basil','ben','benito','benjamin','bennett','benny','bernard','bernardo','bill','billy','blake',
  'bo','bob','bobby','boris','brad','braden','bradley','brady','branden','brandon','brayden','brendan',
  'brent','brett','brian','brock','bruce','bruno','bryan','bryce','bryson','caleb','cal','callum','calvin',
  'cam','cameron','carl','carlos','carson','carter','casey','cecil','cesar','chad','chance','charles',
  'charlie','chase','chris','christian','christopher','clark','claude','clay','clayton','clemente',
  'clifford','clifton','clint','clinton','clyde','cody','colby','cole','colin','colt','colton','conner',
  'connor','conor','conrad','cooper','corbin','cordell','corey','cory','craig','cristian','curt','curtis',
  'cyrus','daddy','dakota','dale','dallas','dalton','damian','damien','damon','dan','dane','daniel',
  'danilo','danny','dante','daren','darian','dario','darius','darnell','darrell','darren','darwin','daryl',
  'dave','david','davide','davis','dawson','dax','dayton','dean','deandre','deshawn','desmond','devin',
  'devon','dexter','diego','dillon','dimitri','dino','dion','domenic','dominic','dominick','dominique',
  'don','donald','donnie','donovan','doug','douglas','drake','drew','duane','duke','duncan','dusty',
  'dustin','dwayne','dwight','dylan','earl','ed','eddie','edgar','edmund','eduardo','edward','edwin',
  'eli','elias','elijah','elliot','elliott','ellis','elmer','elvin','elvis','emanuel','emiliano','emilio',
  'emmanuel','emmett','eric','erick','erik','ernest','ernesto','errol','ervin','esteban','ethan','eugene',
  'evan','everett','fabian','fabio','federico','felipe','felix','ferdinand','fernando','filipe','finn',
  'floyd','forrest','francis','francisco','frank','franklin','fred','freddie','frederick','gabe','gabriel',
  'gage','gareth','garrett','gary','gavin','gene','geoff','geoffrey','george','gerald','gerard','gerardo',
  'german','gianluca','giancarlo','gilbert','gilberto','giles','gino','gio','giorgio','giovanni','giulio',
  'giuseppe','glenn','gordon','grady','graham','grant','greg','gregory','griffin','guillermo','gunnar',
  'gus','gustavo','guy','hamilton','hank','hans','harley','harold','harrison','harry','harvey','hassan',
  'hayden','hector','henry','herbert','herman','hernan','holden','horace','hudson','hugh','hugo','hunter',
  'ian','ibrahim','ike','ignacio','ira','irving','isaac','isaiah','isiah','ismael','israel','ivan','jace',
  'jack','jackson','jacob','jade','jaden','jaime','jake','jalen','james','jameson','jamie','jared',
  'jaron','jason','javier','jax','jay','jayden','jean','jed','jeff','jefferson','jeffrey','jerald',
  'jeremiah','jeremy','jermaine','jerome','jerry','jesse','jesus','jim','jimmy','joaquin','joe','joel',
  'joey','john','johnathan','johnnie','johnny','jon','jonah','jonas','jonathan','jordan','jordy','jorge',
  'jose','joseph','josh','joshua','josue','juan','judah','jude','julian','julien','julio','julius',
  'junior','justice','justin','justus','kade','kai','kaleb','kalvin','kane','kareem','karl','kasey',
  'keaton','keegan','keenan','keith','kelley','kelly','kelvin','ken','kendall','kendrick','kenneth',
  'kenny','kent','kenton','kerry','kevin','khalil','kian','kieran','killian','king','kingston','kirk',
  'knox','kobe','kody','kolton','konrad','kris','krishna','kyle','kyler','kylo','lamar','lance',
  'landon','lane','larry','laurence','lawrence','lazaro','lazarus','lee','leif','leland','lenny','leo',
  'leon','leonard','leonardo','leroy','leslie','lester','levi','lewis','liam','lincoln','linus','lionel',
  'lloyd','logan','lonnie','lorenzo','lou','louie','louis','lucas','lucca','luciano','lucio','ludwig',
  'luigi','luis','luke','luther','lyle','mack','mackenzie','madden','magnus','malachi','malcolm','malik',
  'manuel','marc','marcel','marcelino','marcelo','marco','marcos','marcus','mario','mark','markus',
  'marlon','marquez','marquis','marshall','martin','marty','marvin','mason','massimo','mateo','mathew',
  'mathias','matias','matt','matteo','matthew','matthias','maurice','mauricio','max','maximus','maxwell',
  'mckinley','melvin','michael','michel','mick','mickey','miguel','mike','mikhail','miles','milo','mitch',
  'mitchell','mo','mohammad','mohammed','monty','morgan','morris','moses','moshe','murphy','myles','myron',
  'nate','nathan','nathanael','nathaniel','ned','neil','nelson','nestor','nick','nicholas','nick',
  'nickolas','nico','nicolas','nicola','nigel','nikhil','niklas','nikolas','nilo','noah','noe','noel',
  'nolan','norbert','norman','octavio','odin','oliver','ollie','omar','orlando','oscar','otis','otto',
  'owen','pablo','paolo','parker','pascal','patrick','paul','paulo','pedro','percy','perry','pete',
  'peter','peyton','phil','philip','phillip','phoenix','pierce','pierre','porter','preston','prince',
  'quade','quentin','quincy','quinn','rafael','raiden','ralph','ramiro','ramon','randall','randy',
  'raphael','raul','ray','raymond','reece','reed','reese','reggie','reginald','remi','remington','remy',
  'rene','rex','reynaldo','rhett','ricardo','richard','rick','rickey','ricky','rico','ridge','rigoberto',
  'riker','riley','river','roberto','rob','robbie','robby','robert','rock','rocky','rod','roderick',
  'rodney','rodolfo','rodrigo','roger','roland','rolando','roman','romeo','ron','ronald','ronaldo',
  'ronan','ronnie','rory','ross','roy','royce','ruben','rudolph','rudy','russel','russell','rusty',
  'ryan','ryder','ryker','rylan','ryne','sal','salman','salvador','salvatore','sam','sammy','samson',
  'samuel','santiago','santino','santos','saul','saverio','scott','scotty','seamus','sean','sebastian',
  'sergio','seth','shane','shannon','shaun','shawn','shay','shayne','sheldon','sherman','sid','sidney',
  'silas','simon','sincere','skylar','smith','solomon','spencer','stan','stanley','stefan','stefano',
  'stephen','sterling','stetson','steve','steven','stewart','stuart','sullivan','sven','sylvester','tab',
  'tad','taj','talon','tanner','taylor','ted','teddy','terence','terrance','terrell','terrence','terry',
  'thaddeus','thane','theo','theodore','thiago','thomas','tim','timmy','timothy','titus','tobias','toby',
  'todd','tom','tomas','tommy','tony','trace','travis','trent','trenton','trevor','trey','tripp',
  'tristan','troy','truman','tucker','turner','ty','tyler','tyree','tyrell','tyrese','tyrone','tyson',
  'ulises','ulysses','urban','valentin','valentino','van','vance','vaughn','vernon','victor','vince',
  'vincent','vinny','vito','vladimir','wade','walker','wallace','walter','ward','warren','wayne','wendell',
  'wes','wesley','weston','whitley','will','willard','william','willie','willy','wilson','winston',
  'woodrow','wyatt','xander','xavier','yahya','yancy','yannick','yoel','yosef','young','yousef','yusuf',
  'zach','zachariah','zachary','zack','zackary','zane','zayne','zeke',
])

const FEMALE_FIRST = new Set([
  'abby','abigail','ada','adalyn','addison','adeline','adriana','adrianna','agatha','agnes','aida','aileen',
  'aimee','ainsley','aisha','alaina','alana','alani','alanis','alanna','alayna','alba','alberta','alejandra',
  'alena','alessia','alexa','alexandra','alexandria','alexia','alexis','alexus','ali','alia','alice',
  'alicia','alina','alisa','alisha','alison','alissa','alivia','aliya','aliyah','alizae','allegra','allie',
  'allison','ally','allyson','alma','alondra','alyson','alyssa','amalia','amanda','amara','amari','amaya',
  'amber','amelia','amelie','amy','ana','anabel','anabella','anahi','anais','anastasia','andrea','angel',
  'angela','angelica','angelina','angeline','angie','anika','anita','ann','anna','annabel','annabella',
  'annabelle','anne','anneliese','annette','annie','antoinette','antonella','antonia','anya','april',
  'arabella','araceli','arden','arely','ariana','ariane','arianna','ariel','ariela','arlene','armani',
  'ashlee','ashleigh','ashley','ashlyn','ashlynn','ashton','aspen','astrid','athena','aubree','aubrey',
  'aubrianna','aubrie','audra','audrey','audrianna','audrina','aura','aurelia','aurora','autumn','ava',
  'averi','avery','aviana','axelle','ayla','azalea','azaria','azariah','bailey','barbara','beatrice',
  'beatriz','becky','belinda','bella','bellamy','bellatrix','belle','benita','bernadette','bertha','beth',
  'bethany','betsy','bettie','betty','beverly','beyonce','bianca','billie','birdie','blair','blaire',
  'blake','blanca','blossom','bonnie','braelyn','braelynn','breanna','bree','brenda','brenna','briana',
  'brianna','bridget','brielle','brinley','britney','brittany','brittney','brooke','brooklyn','brooklynn',
  'bryanna','bryleigh','brynlee','brynn','caitlin','caitlyn','callie','camelia','cameron','camila',
  'camilla','camille','candace','candice','candy','capri','cara','carina','carla','carlee','carlie',
  'carly','carmen','carol','carolina','caroline','carolyn','carrie','casandra','casey','cassandra','cassidy',
  'cassie','catalina','catherine','cathleen','cathy','cecelia','cecilia','cecily','celeste','celia','celina',
  'celine','ceres','chanel','chantelle','charity','charlee','charleigh','charlie','charlize','charlotte',
  'chasity','chelsea','chelsey','cheri','cherie','cherry','cheryl','cheyenne','chiara','china','chloe',
  'chrissy','christie','christina','christine','christy','ciara','cindy','clara','clare','clarissa','claudia',
  'claudine','clementine','cleo','cleopatra','cloe','coco','colette','constance','consuelo','cora','coral',
  'coralie','coraline','cordelia','corina','corinne','cornelia','courtney','cristina','crystal','cynthia',
  'daisy','dakota','dalia','dallas','dana','danica','daniela','daniella','danielle','danna','dao','daphne',
  'darcy','daria','darla','darlene','daryl','davina','dawn','daya','dayana','deandra','deanna','deb','debbie',
  'deborah','debra','dee','deena','deidra','deidre','delia','delilah','delphine','demetria','demi','denise',
  'destinee','destiny','devin','devon','dharma','diamond','diana','diane','dianna','dianne','dina','dinah',
  'dior','dolly','dolores','domenica','dominique','donna','dora','dorothy','dulce','eden','edith','edna',
  'eileen','ela','elaina','elaine','elana','eleanor','elena','elenora','eliana','elianna','elisa','elisabet',
  'elisabeth','elise','eliza','elizabeth','ella','elle','ellen','elliana','ellie','elliette','elodie','eloise',
  'elsa','elsie','elyse','elyssa','emberly','emelia','emerald','emerie','emerson','emersyn','emilee','emilia',
  'emily','emma','emmaline','emmalyn','emmalynn','emmie','emmy','enid','enya','erica','ericka','erika','erin',
  'eryn','esme','esmeralda','esperanza','essence','essie','estefany','estella','estelle','ester','esther',
  'ethel','etta','eudora','eugenia','eunice','eva','evangelina','evangeline','evelina','eveline','evelyn',
  'everly','evie','evita','faith','fallon','farrah','fatima','fawn','faye','felicia','felicity','fern',
  'fernanda','filomena','finley','fiona','flavia','fleur','flor','flora','florence','florencia','francesca',
  'frances','francine','francisca','frankie','freda','frederica','freida','freya','frida','gabriela','gabriella',
  'gabrielle','gail','galilea','gemma','gena','genesis','genevieve','georgia','georgina','geraldine','germaine',
  'gertrude','gia','giana','gianella','gianna','gina','ginny','giorgia','giovanna','gisela','giselle','gladys',
  'glenda','gloria','grace','gracelyn','gracelynn','gracen','gracie','graciela','greta','gretchen','gretel',
  'guadalupe','gwen','gwendolyn','gwyneth','haddie','hadlee','hadley','hailee','hailey','halle','hallie',
  'hana','hanna','hannah','harlee','harleigh','harley','harlow','harmony','harper','harriet','hattie',
  'haven','hayden','haylee','hayley','haylie','hazel','heather','heaven','heidi','helen','helena','helene',
  'henley','henrietta','hermione','hilary','hilda','hillary','holly','honesty','hope','ida','iliana','imogen',
  'ina','india','ines','ingrid','ireland','irelynn','irene','iris','isa','isabel','isabela','isabela','isabella',
  'isabelle','isadora','isis','isla','italia','ivana','ivanka','ivory','ivy','iyana','iyla','izabel','izabella',
  'izabelle','jacey','jacinta','jackie','jacklyn','jacquelin','jacqueline','jacquelyn','jada','jade','jaden',
  'jaelynn','jakayla','jaliyah','jameson','jamie','jamila','jan','jana','janae','jane','janelle','janessa',
  'janet','janey','janice','janie','janine','janis','jasmin','jasmine','jayda','jayde','jayden','jayla',
  'jaylah','jaylee','jayleen','jaylene','jaylin','jaylynn','jazlyn','jazlynn','jazmin','jazmine','jazzy',
  'jean','jeanette','jeanie','jeanine','jeanne','jemma','jena','jenelle','jenifer','jenna','jennie','jennifer',
  'jenny','jessi','jessica','jessie','jett','jewel','jill','jillian','jimena','joan','joana','joanna','joanne',
  'jocelyn','jodi','jodie','jody','joelle','johanna','jolene','jolie','jonna','jordan','jordyn','josefina',
  'josephine','josie','joy','joyce','juana','juanita','judi','judith','judy','julia','juliana','julianna',
  'julianne','julie','julieta','juliet','juliette','june','juno','justice','justine','kadence','kaelyn',
  'kaia','kailani','kailee','kailey','kailyn','kaitlin','kaitlyn','kaitlynn','kaleigh','kali','kalia',
  'kaliyah','kallie','kamari','kamila','kamilah','kamille','kamiyah','kamryn','kara','karen','kari','karina',
  'karissa','karla','karlee','karly','karma','karol','karolina','karolyn','karsyn','kasey','kassandra',
  'kassidy','kate','katelyn','katelynn','katerina','katharine','katherine','kathleen','kathryn','kathy',
  'katie','katrina','katy','kayden','kaydence','kayla','kaylah','kaylani','kaylee','kayleen','kayleigh',
  'kaylen','kaylie','kaylin','kaylynn','keeley','keely','keira','kelli','kellie','kelly','kelsey','kelsie',
  'kendall','kendra','kenia','kenley','kenna','kennedi','kennedy','kensley','kenya','kenyatta','kenzie',
  'keri','kerri','kerry','keyla','khadija','khaleesi','khalilah','khloe','kiana','kianna','kiara','kiera',
  'kierra','kiki','kim','kimber','kimberly','kimora','kinley','kinsley','kira','kirby','kiri','kirsten',
  'kirstie','kirsty','kortney','krista','kristen','kristi','kristie','kristin','kristina','kristine','kristy',
  'krystal','krystle','kyla','kylee','kyleigh','kylie','kyra','lacey','laila','lainey','lakeisha','lakisha',
  'lana','lara','larissa','lashonda','latasha','latifah','latoya','laura','laurel','lauren','laurie','laya',
  'layla','laylah','lea','leah','leanna','leanne','leia','leigh','leila','leilani','lela','lena','lenora',
  'leona','leonora','lesley','leslie','lexi','lexie','lia','liana','liane','liberty','lila','lilah',
  'lilia','lilian','liliana','lilith','lilly','lillian','lily','linda','lindsay','lindsey','linnea','lisa',
  'liv','livia','livy','liz','liza','lizbeth','lizeth','lizzy','logan','lola','lolita','london','londyn',
  'lora','loraine','lorelei','lorena','lorene','loretta','lori','lorie','lorraine','louisa','louise','love',
  'lovie','lucia','luciana','lucille','lucinda','lucy','luella','luisa','lulu','luna','luz','lydia','lyla',
  'lylah','lyn','lynda','lyndsey','lynette','lynn','lynne','lynsey','lyric','mabel','macey','maci','macie',
  'mackenna','mackenzie','madalyn','maddi','maddie','maddison','madeleine','madeline','madelyn','madelynn',
  'madilyn','madisen','madison','madyson','mae','maeve','magali','magda','magdalena','maggie','magnolia',
  'maia','maisie','maisy','makayla','makena','makenna','makenzie','malaya','maleah','malia','maliyah',
  'mallory','mandy','mara','marce','marcela','marcella','marcie','marcy','margaret','margarita','margo',
  'margot','maria','mariah','mariam','marian','mariana','marianna','marianne','maribel','maricela','marie',
  'mariela','marilyn','marilynn','marin','marina','marisa','marisol','marissa','maritza','marjorie','marla',
  'marlee','marleigh','marlene','marley','marlie','marnie','marsha','marta','martha','martina','marti',
  'mary','maryam','maryann','matilda','mattie','maude','maura','maureen','mavis','maxine','may','maya',
  'maybelle','mayra','mckayla','mckenna','mckenzie','meadow','meagan','meaghan','megan','meggie','meghan',
  'meilani','melanie','melany','melba','melina','melinda','melisa','melissa','melody','melyssa','mercedes',
  'mercy','meredith','merida','mia','micaela','michaela','michele','michelle','mikaela','mikayla','mila',
  'milana','milani','milena','miley','millie','milly','mina','mindi','mindy','minerva','minnie','mira',
  'mirabel','mirabelle','miracle','miranda','mireya','miriam','missy','misty','mitzi','moira','molly',
  'monica','monika','monique','monroe','montana','morgan','moriah','mya','myah','myla','mylee','myra','mystique',
  'nadia','nadine','naima','nala','nalani','nancy','naomi','nashira','natalia','natalie','natasha','natasia',
  'natalia','nathalia','nathalie','naya','nayeli','nayla','nellie','nelly','nessa','neveah','nevaeh','nia',
  'niamh','nichole','nicki','nicky','nicole','nicolette','nikita','nikki','nila','nina','ninette','nkechi',
  'noa','noelia','noelle','noemi','nola','nora','norah','noreen','norma','nova','novalee','nyah','nyla',
  'nyra','oceana','octavia','ofelia','olga','oliana','olive','olivia','opal','ophelia','oprah','oriana',
  'orla','oyinda','paige','paisley','paloma','pam','pamela','paola','paris','parris','pat','patricia',
  'patrina','patsy','patti','patty','paula','paulette','paulina','pauline','paxton','payton','pearl','peggy',
  'penelope','penny','perla','persephone','petra','peyton','phoebe','phyllis','piper','polly','poppy','portia',
  'presley','prima','princess','priscilla','priya','promise','prudence','rachael','rachel','rachelle','rae',
  'raegan','raelyn','raelynn','raquel','raina','raine','rainey','ramona','randi','raven','rayna','rebecca',
  'rebekah','reese','regina','renata','renee','rhea','rhiannon','rhoda','rhonda','rihanna','rilee','rileigh',
  'rilynn','rina','rita','riva','robin','robyn','rochelle','rocio','rocsi','rogelia','rohini','roland','roma',
  'romina','romy','ronda','rori','rory','rosa','rosalie','rosalind','rosalinda','rosalyn','rosamund','rosanna',
  'rose','rosemarie','rosemary','rosie','roslyn','rowan','roxana','roxane','roxanna','roxanne','roxy','ruby',
  'rue','ruth','ruthie','ryann','ryder','rylee','rylei','ryleigh','rylie','sabine','sable','sabrina','sade',
  'sadie','saffron','sage','sahara','saige','sailor','salina','sally','salma','samantha','sammy','sandra',
  'sandy','sara','sarah','sarai','saraya','sariah','sarina','sasha','savanna','savannah','scarlet','scarlett',
  'season','selah','selena','selene','selina','selma','seraphina','serena','serenity','seven','shae','shaina',
  'shakira','shaleen','shalonda','shana','shanda','shane','shania','shaniqua','shanna','shannon','shante',
  'shantel','shareen','shari','sharla','sharlene','sharon','shasta','shauna','shawanda','shawna','shaylee',
  'shayna','shea','sheba','sheila','shelby','shelia','shelley','shelly','sheree','sheri','sherice','sheridan',
  'sherri','sherrie','sherry','sheryl','sheyla','shiloh','shira','shirley','shoshana','shyla','sidney',
  'sienna','sierra','sigrid','silvia','simone','sisi','siti','sky','skye','skyla','skylar','skyler','sloan',
  'sloane','sofia','sofie','solana','solange','soleil','solie','sonia','sonja','sonya','sophia','sophie',
  'sora','soraya','sparkle','spencer','stacey','staci','stacie','stacy','starla','stefania','stefany',
  'stella','stephanie','stephany','stevie','stormy','sue','suki','summer','sunny','susan','susana','susannah',
  'susanne','susie','sutton','suzanne','suzette','suzie','sybil','sydnee','sydney','sydni','sylvia','sylvie',
  'sza','tabatha','tabitha','taelyn','taliah','taliyah','tallulah','talia','tallia','tamara','tami','tamika',
  'tammi','tammie','tammy','tamra','tania','tanika','tanisha','tanya','tara','tasha','tatiana','tatum',
  'tatyana','tawana','tawnee','tawny','tay','taya','taylah','tayler','taylor','teagan','tegan','teresa',
  'teri','terri','terrie','terry','tesha','tess','tessa','tessi','thalia','thea','thelma','theodora',
  'theresa','therese','thomasina','tia','tiana','tianna','tiara','tierra','tiesha','tiffany','tiffani',
  'tiffanie','tina','tinsley','tisha','toni','tonya','tori','tory','tracey','traci','tracie','tracy','trina',
  'trinity','trish','trisha','trista','trixie','trude','trudy','tyra','tyree','una','ursula','vada','val',
  'valencia','valentina','valeria','valerie','vanessa','velma','venita','venus','vera','veronica','vicki',
  'vickie','vicky','victoria','vida','viola','violet','violeta','violetta','virginia','viridiana','vivian',
  'viviana','vivienne','wanda','wendi','wendy','whitney','willa','willow','winifred','winnie','winona','wren',
  'wynter','xenia','ximena','xochitl','yadira','yamileth','yanira','yara','yareli','yaretzi','yaritza',
  'yasmeen','yasmin','yasmine','yazmin','yesenia','yessenia','yetta','yolanda','yoselin','yoshiko','yulia',
  'yvette','yvonne','zahra','zaniyah','zara','zariah','zariyah','zayla','zelda','zelma','zendaya','zenobia',
  'zion','zita','zoe','zoey','zoie','zola','zora','zoya','zuri','zuzu',
])

const MALE_TITLES = /^(mr\.?|master|king|lord|sir|prince|daddy|father|señor|senor|hombre)\b/i
const FEMALE_TITLES = /^(ms\.?|mrs\.?|miss|lady|queen|princess|mistress|mommy|señora|senora|mujer|chica|babe)\b/i
// Looser: any occurrence of female title/marker in name text. Allow CamelCase like "MsWetwet".
const FEMALE_TITLE_ANY = /\b(ms\.?|mrs\.?|miss|lady|queen|princess|mistress|goddess|duchess|baroness|empress|señora|senora|mommy|mamacita|babe|dame)(?=\b|[A-Z])/i

// Unisex names very common for female escorts — never auto-classify as Man.
const UNISEX_LEAN_FEMALE = new Set([
  'alex','alexis','alexa','adrian','ali','ariel','ashley','ashton','angel','armani','aubrey','avery','bailey',
  'billie','blair','blake','bo','bree','brooke','cam','cameron','carmen','carter','casey','charlie','cher',
  'chi','chris','cleo','coco','cody','corey','courtney','dakota','dale','dana','dani','danny','darcy',
  'darien','dee','devin','devon','diamond','dior','drew','duke','eden','elliot','ellis','emerson','emery',
  'erin','evan','faith','finley','frankie','gabi','gabriel','gabriele','gabrielle','gale','gene','gray',
  'grey','gracie','halle','harley','harper','haven','hayden','heaven','hollis','hope','ira','jackie','jaden',
  'jalen','jamie','jay','jaylen','jean','jerry','jess','jesse','jo','jody','joey','jordan','jordy','joy',
  'jules','julian','juno','karsyn','kasey','kayden','keegan','kelly','kelsey','kendall','kennedy','kennedi',
  'kim','kiran','kris','kyrie','lane','laurel','leigh','leslie','lex','liberty','lin','lindsay','lindsey',
  'logan','love','lyric','mac','madden','madison','mae','mallory','marion','mason','max','maxi','maxie',
  'mckenzie','mel','merle','micah','mickey','millie','misha','mo','monroe','montana','morgan','myles',
  'nick','nico','nikki','noel','nova','ocean','olive','page','paige','paris','parker','pat','patsy',
  'pax','payton','peyton','phoenix','piper','presley','princess','promise','quinn','rae','rain','raven',
  'reese','remi','remy','ren','reagan','ri','ricki','riley','rio','river','robin','rory','rowan','royal',
  'ryan','rylan','rylee','rylie','sage','sal','salem','sam','sammy','sasha','sage','sawyer','scout',
  'sean','shannon','shawn','shay','shea','shiloh','sidney','sierra','skye','skyler','skylar','sloane',
  'spencer','stacy','sterling','stevie','storm','sydney','taylor','teagan','tegan','terri','terry','tiger',
  'toni','tory','tracey','tracy','trinity','truly','val','valentine','vega','whitley','willow','winter',
  'wren','wynn','yuri','zion',
])

const FEMALE_HINT = /\b(girl|girls|gfe|pse|milf|slut|bbw|babe|baby|queen|princess|mistress|mommy|momma|mom|wifey|wife|goddess|duchess|chica|femme|ts|t-?girl|t\s?doll|trans|cd|sissy|lady|woman|women|ebony|blonde|brunette|redhead|petite|busty|boob|tits|curvy|thick|juicy|booty|pussy|wet|pornstar|camgirl|college\s?girl|alt\s?girl|hot\s?girl|nympho|bombshell|tomboy|doll|bratty|spoiled|exotic|hot\s?girl|cute|sweet\s?girl|her|she|xoxo|latina|latinx|enchantress|seductress|squirter|squirting|creamer|creamy|fellas|fellows|domina|dominatrix|herrin|maitresse|maîtresse|angel|angelic|daddy['’]s|sugar|sugardaddy|daddy\s?issues|hubby|boyfriend|bf|hubs|💋|💄|👠|👗|🩷|💗|🩰|💃|🌸|🌷|🌺|💖|💘|💕|🩸|💦)\b/i
const MALE_HINT = /\b(bwc|straight\s?guy|str8\s?guy|str8|handsome\s?gentleman|muscular\s?man|male\s?escort|rock\s?hard|6'\d"?\s?tall|bearded|stubble|dad\s?bod|fit\s?guy|hunk|real\s?gentleman|discreet\s?gentleman)\b/i
// Tagline that solicits "boys/guys" means speaker is female
const SOLICITS_MEN = /\b(for\s?you\s?boys|for\s?boys|for\s?men|for\s?gentlemen|boys\s?club|boys\s?night|play\s?boys|boys!?$|guys!?$|gentlemen!?$)\b/i

function firstToken(s) {
  const all = s.toLowerCase().match(/[a-zñéíóúá]{2,}/g) || []
  // skip possessive leftovers like "s" (from "Daddy's") or lone letters
  return all.length ? all[0] : null
}

// split CamelCase so "Daddy'sAngel" → "Daddy's Angel" and \b anchors work
function decamel(s) {
  return String(s || '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
}

function detect(raw, tagline, description) {
  if (!raw) return null
  const s = decamel(String(raw).trim())
  const tag = decamel(String(tagline || ''))
  const desc = decamel(String(description || ''))
  const combined = `${tag} ${desc.slice(0, 300)}`

  const femaleSignal = FEMALE_HINT.test(combined) || SOLICITS_MEN.test(combined)
  const maleSignal = MALE_HINT.test(combined)

  if (FEMALE_TITLES.test(s)) return 'Woman'
  // Female marker ANYWHERE in name (e.g. "Daddy Goddess Divine Danielle", "MsWetwet") → Woman
  if (FEMALE_TITLE_ANY.test(s) || FEMALE_TITLE_ANY.test(tag) || FEMALE_TITLE_ANY.test(desc.slice(0, 200))) return 'Woman'
  // Explicit female first name appearing in name/tagline (e.g. "Rene | Yours Truly Renee")
  const nameTokens = s.toLowerCase().match(/[a-z]{3,}/g) || []
  const tagTokens = (tag + ' ' + desc.slice(0, 200)).toLowerCase().match(/[a-z]{3,}/g) || []
  for (const t of nameTokens.concat(tagTokens)) {
    if (FEMALE_FIRST.has(t) && !MALE_FIRST.has(t) && !UNISEX_LEAN_FEMALE.has(t)) {
      // e.g. "Danielle", "Isabella", "Renee" — unambiguous female marker
      return 'Woman'
    }
  }
  // "Lord Lola" / "King Elizabeth" / "Master Riley" style — male title, female name inside → Woman
  if (MALE_TITLES.test(s)) {
    const rest = s.replace(MALE_TITLES, '').trim()
    const restFirst = firstToken(rest)
    if (restFirst && FEMALE_FIRST.has(restFirst) && !MALE_FIRST.has(restFirst)) return 'Woman'
    if (restFirst && UNISEX_LEAN_FEMALE.has(restFirst)) return 'Woman'
    if (femaleSignal) return 'Woman'
    return 'Man'
  }

  const first = firstToken(s)
  if (!first) return null

  // Hard female: in female list and not in male list OR is a common female-leaning unisex name
  const isFemale = FEMALE_FIRST.has(first) && !MALE_FIRST.has(first)
  const isMale = MALE_FIRST.has(first) && !FEMALE_FIRST.has(first)
  const isUnisexFem = UNISEX_LEAN_FEMALE.has(first)

  // Strong female cue beats name entirely
  if (femaleSignal && !maleSignal) return 'Woman'

  if (isFemale) return 'Woman'
  if (isUnisexFem) return femaleSignal ? 'Woman' : (maleSignal ? 'Man' : 'Woman')
  if (isMale && !femaleSignal) return 'Man'
  return null
}

let changed = 0
let kept = 0
let unknown = 0
const countsBefore = {}
const countsAfter = {}
for (const p of raw) {
  const prev = p.gender
  countsBefore[prev] = (countsBefore[prev] || 0) + 1
  // keep Trans/Non-binary tags — only re-tag Man/Woman
  if (prev === 'Trans Woman' || prev === 'Trans Non-binary' || prev === 'Non-binary' || prev === 'Trans Man') {
    countsAfter[prev] = (countsAfter[prev] || 0) + 1
    continue
  }
  const guess = detect(p.name, p.tagline, p.description)
  if (guess) {
    if (guess !== prev) changed += 1
    else kept += 1
    p.gender = guess
  } else {
    unknown += 1
  }
  countsAfter[p.gender] = (countsAfter[p.gender] || 0) + 1
}

writeFileSync(file, JSON.stringify(raw))
console.log('--- Before ---')
console.log(countsBefore)
console.log('--- After ---')
console.log(countsAfter)
console.log(`changed=${changed} kept=${kept} unknown=${unknown}`)
