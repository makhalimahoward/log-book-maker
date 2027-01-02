// =====================================================================
//  Demo data. Every person, company and client here is made up.
//  w = week of the attachment, d = day of that week (0 is Monday).
//  Dates are worked out from today, so the demo always looks current.
// =====================================================================

const DEMO_WEEKS = 24;
const DEMO_NOW = 12; // the demo student is in this week

const DEMO_SETUP = {
  name: "Alex Moyo",
  number: "N0000000A",
  degree: "Bachelor of Science Honours Degree in Computer Science",
  university: "Your University",
  faculty: "Faculty of Applied Science",
  department: "Department of Computer Science",
  industrialSup: "Ms R. Dube",
  academicSup: "Dr T. Ncube",
  company: "Mopane Softworks",
  location: "Bulawayo, Zimbabwe",
  totalWeeks: DEMO_WEEKS,
};

const DEMO_ENTRIES = [
  { w: 1, d: 0, client: "Mopane Softworks", role: "Orientation", work: "Attended the company induction and met the development team\nSet up my laptop with VS Code, Git and Node.js\nRead the staff handbook and the data protection policy", learn: "Learned how the company is organised and who to ask for help. Saw how a real team shares work between people." },
  { w: 1, d: 3, client: "Mopane Softworks", role: "Technical Support", work: "Sat in on three client support calls with a senior technician\nLogged each problem in the ticketing system\nReplaced a faulty network cable in the training room", learn: "Learned to ask simple questions before guessing at a fault. Writing a ticket clearly saves the next person time." },
  { w: 2, d: 1, client: "Jacaranda Books", role: "Technical Support", work: "Visited the client to install a new receipt printer\nInstalled the driver and printed test receipts\nShowed two cashiers how to change the paper roll", learn: "Understood that training the user is part of the installation. Patience matters as much as technical skill." },
  { w: 2, d: 4, client: "Mopane Softworks", role: "Development", work: "Cloned the company website and ran it on my own machine\nFixed two broken links and a spelling mistake\nMade my first pull request", learn: "Learned how branches and pull requests keep the main code safe." },
  { w: 3, d: 0, client: "Mopane Softworks", role: "Development", work: "Built a contact form with HTML, CSS and JavaScript\nAdded checks for empty fields and wrong email addresses", learn: "Connected my web development module to real work. Checking input in the browser is helpful, but the server must check it too." },
  { w: 3, d: 2, client: "Kopje Hardware", role: "Research", work: "Interviewed the shop manager about how stock is counted\nDrew a flow chart of the current paper process\nListed six problems the new system should solve", learn: "Gathering requirements is mostly listening. The manager's real problem was different from the one in the first email." },
  { w: 4, d: 1, client: "Kopje Hardware", role: "Development", work: "Designed the database tables for products, suppliers and stock counts\nDrew the entity relationship diagram\nReviewed the design with my supervisor", learn: "Applied normalisation from my databases course. Learned to name tables so that anyone can understand them." },
  { w: 4, d: 4, client: "Savanna Clinic", role: "Technical Support", work: "Backed up the reception computer before an upgrade\nInstalled updates and tested the booking software", learn: "Always test that a backup opens before changing anything." },
  { w: 5, d: 0, client: "Kopje Hardware", role: "Development", work: "Built the product list page with search and sorting\nConnected the page to the database\nWrote notes on how to run the project", learn: "Learned how the front end and the database talk to each other through an API." },
  { w: 5, d: 3, client: "Mopane Softworks", role: "Meetings", work: "Took minutes at the monthly project meeting\nPresented my progress on the stock system for five minutes", learn: "Gained confidence speaking to a team. Short updates work better than long ones." },
  { w: 7, d: 0, client: "Kopje Hardware", role: "Development", work: "Added a low stock warning to the dashboard\nFixed a bug that counted returned items twice", learn: "Learned to reproduce a bug first, then fix it. One small test stopped the same bug from coming back." },
  { w: 7, d: 2, client: "Jacaranda Books", role: "Technical Support", work: "Traced slow internet to an old router setting\nChanged the Wi-Fi channel and measured the speed before and after", learn: "Used ideas from my networking module. Measuring before and after proves that the fix worked." },
  { w: 8, d: 1, client: "Kopje Hardware", role: "Testing", work: "Wrote a test plan with twenty cases\nTested the stock system with the shop assistants\nRecorded seven issues and ranked them", learn: "Real users click in places I never expected. Testing early is cheaper than fixing late." },
  { w: 8, d: 4, client: "Mopane Softworks", role: "Research", work: "Compared three hosting options by price and uptime\nWrote a one page summary for the team lead", learn: "Learned to weigh cost against reliability and to support a recommendation with facts." },
  { w: 9, d: 0, client: "Kopje Hardware", role: "Development", work: "Fixed five of the seven issues from testing\nMade the stock page work on phones", learn: "Responsive design is easier when I start from the small screen." },
  { w: 9, d: 3, client: "Kopje Hardware", role: "Training", work: "Trained four staff members on the new stock system\nPrepared a two page quick guide with pictures", learn: "Explaining a system shows me which parts are still confusing." },
  { w: 10, d: 1, client: "Kopje Hardware", role: "Development", work: "Helped put the stock system live\nWatched the error log during the first day\nAnswered questions from the shop by phone", learn: "Going live needs a plan for when things go wrong. Staying calm helps the client stay calm." },
  { w: 11, d: 0, client: "Savanna Clinic", role: "Research", work: "Met the clinic administrator about a patient reminder system\nWrote down the privacy rules the system must follow", learn: "Learned that health information needs extra care. Security has to be part of the design from the start." },
  { w: 11, d: 2, client: "Savanna Clinic", role: "Development", work: "Drew wireframes for the reminder screens\nGot feedback and changed the layout twice", learn: "Changing a drawing takes minutes, changing code takes days." },
  { w: 12, d: 0, client: "Savanna Clinic", role: "Development", work: "Built the reminder list page from the approved wireframes\nAdded a filter for today's appointments", learn: "Building is much faster when the design is already agreed." },
  { w: 12, d: 1, client: "Mopane Softworks", role: "Technical Support", work: "Helped two staff members recover locked accounts\nUpdated the password guide", learn: "A clear guide means fewer support calls." },
];
