// Edit this file to update the club website. See README.md for examples.
window.clubContent = {
  clubName: "Young Entrepreneurs Society",
  clubInitials: "YES",
  schoolName: "Billabong High International School, Vadodara",
  headline: "Every venture starts with",
  headlineAccent: "an idea.",
  introduction: "The student-run entrepreneurship club of Billabong High International School, Vadodara. We turn business ideas into projects.",

  upcoming: { title: "", date: "", audience: "", url: "", linkLabel: "" },

  story: {
    founded: "",
    founders: ["Bhavishna", "Dhanvin", "Hansika", "Janvi"],
    paragraphs: [
      "The idea for the Young Entrepreneurs Society (YES) started at Billabong High International School, Vadodara. During our off-time, we talked about what an entrepreneurship club run by students could look like. As commerce students, we were used to studying the decisions businesses make. We wanted the chance to make some of those decisions ourselves, whether that meant planning a campaign on a limited budget or pitching an idea and answering questions on the spot.",
      "We continued those conversations in online meetings, where we worked out which activities we could run, how we’d share responsibilities and how other students could get involved. That’s how an idea we talked about between classes became a plan for a club.",
      "Those off-time conversations are also what we want the club to feel like. A student should be able to walk in with a rough idea or a competition they’ve just heard about and say, “Does anyone want to try this with me?”",
    ],
  },

  projects: [
    {
      title: "Hult Global Future Leaders Challenge",
      context: "NINJAGO: Unlock the Legend · 2026",
      summary: "Team North Star pitched a LEGO NINJAGO Legends and Coca-Cola collaboration to give fans a lower-cost way to collect something from the series.",
      beats: [
        { title: "Collectible cans", detail: "Seven hand-drawn character designs, including six lime cans and a Master Wu Diet Coke can." },
        { title: "QR experience", detail: "Scan a code to take a personality quiz, customise a ninja, and unlock a digital trading card." },
        { title: "Retail pilot", detail: "A proposed 12-week trial would test sales, margins, and fan engagement before expanding." },
      ],
      teamName: "Team North Star",
      team: ["Dhanvin", "Janvi", "Hansika", "Jenny", "Lavanya", "Bhavishna"],
      image: {
        src: "assets/northstar-cans.webp",
        width: 1298,
        height: 486,
        alt: "Seven hand-drawn NINJAGO character cans, with Master Wu in the centre",
        caption: "Team North Star’s original packaging artwork from the pitch deck.",
      },
      url: "https://www.linkedin.com/posts/dhanvin-thakkar-a12326450_hultglobalfutureleaderschallenge-teamnorthstar-activity-7532382784661762048-yXnw/",
      linkLabel: "Read the team’s LinkedIn post",
      presentation: "assets/northstar-hult-presentation.pdf",
    },
    {
      id: "sanjay",
      title: "IGNICIÓN 2026 International Innovation Competition",
      context: "SANJAY · The Innovation Conclave",
      summary: "Team Maverick developed SANJAY, a decentralised disaster-management prototype to help relief camps coordinate requests and supplies when communications break down.",
      details: "Representing Billabong High International School, Vadodara, the team took first place in Senior Disruptive Innovation and won the ₹10,000 overall Senior Division first cash prize in the online segment. The international competition brought together teams from India, the UAE, the Philippines and Vietnam across two rounds of evaluation.",
      beats: [
        { title: "Coordination during outages", detail: "SANJAY is designed to let relief camps log urgent requests and track supplies while disconnected, then share updates with coordinators when connections return." },
        { title: "Product development", detail: "Bhavishna Vuyyuru and Janvi Drolia worked with Dhairya Desai and Avirbhav Dubey to challenge assumptions, identify gaps and assess how the idea could work in the field and scale to more communities." },
        { title: "Entrepreneurial strategy", detail: "Bhavishna and Janvi led the business strategy and competitive pitch. They defined the project’s value, explained where it could be used in practice and showed what it could mean for relief teams and the people they serve." },
      ],
      teamName: "Team Maverick",
      team: ["Bhavishna Vuyyuru", "Janvi Drolia", "Dhairya Desai", "Avirbhav Dubey"],
      image: {
        src: "assets/sanjay-cover.webp",
        width: 1280,
        height: 720,
        alt: "SANJAY’s opening slide, ‘When the towers went quiet’, with a broken signal line and blue concentric rings",
        caption: "The opening slide from Team Maverick’s SANJAY presentation.",
      },
      gallery: [
        { src: "assets/sanjay-camp-network.webp", width: 960, height: 540, alt: "Presentation diagram showing three relief camps connected to a coordination centre", caption: "How relief camps keep working and share updates with coordinators." },
        { src: "assets/sanjay-request-flow.webp", width: 960, height: 540, alt: "Presentation diagram tracing a relief request through eight steps", caption: "A relief request from initial report to delivery and synchronisation." },
      ],
      url: "https://drive.google.com/file/d/17nHgbUNuSEVSnOxREKW3gHok5iBtlvyZ/view",
      linkLabel: "Watch the project video (Google Drive)",
      presentation: "assets/sanjay-presentation.pdf",
    },
    {
      id: "arpan-field-visit",
      title: "Field visit to Arpan Charitable Trust",
      context: "Grade 11 Commerce Activity",
      summary: "Students from Billabong High International School, Vadodara, visited the trust as part of their entrepreneurship field project. They learned how Arpan supports neurodivergent learners through individualised education, therapy, and vocational training.",
      details: "The group toured sensory rooms, therapy facilities, and classrooms where learners build practical skills such as jewellery making, paper bag production, and cafeteria work. The visit also showed the students how fundraising and corporate partnerships help sustain Arpan’s programmes.",
      image: {
        src: "assets/arpan-group.webp",
        width: 800,
        height: 600,
        alt: "Grade 11 students gathered on the entrance steps at Arpan Charitable Trust",
        caption: "The Grade 11 Commerce group at Arpan Charitable Trust, Vadodara.",
      },
      coverPhotos: [
        {
          src: "assets/arpan-group-outside.webp",
          width: 1280,
          height: 904,
          alt: "Grade 11 students standing outside Arpan Charitable Trust in front of its colourful mural",
          caption: "The Grade 11 Commerce group outside Arpan Charitable Trust.",
        },
      ],
      gallery: [
        { src: "assets/arpan-studio.webp", width: 800, height: 600, alt: "Four students standing outside Arpan’s Kala Studio" },
        { src: "assets/arpan-handmade-goods.webp", width: 800, height: 489, alt: "A display cabinet with handmade jewellery, bags, and other goods" },
        { src: "assets/arpan-crafts.webp", width: 800, height: 600, alt: "Colourful handmade crafts arranged on shelves" },
        { src: "assets/arpan-visit.webp", width: 800, height: 600, alt: "Visitors and hosts posing together with a potted plant" },
      ],
      url: "https://www.linkedin.com/feed/update/urn:li:activity:7536106814463950849/",
      linkLabel: "Read Dhanvin’s LinkedIn post",
    },
  ],

  memberGroups: [
    {
      title: "Core Team",
      roleTitlesByDepartment: {
        Executives: "Chief of Execution",
        Operations: "Chief of Operation",
        Strategy: "Chief of Strategy",
        Marketing: "Chief of Marketing",
        Technology: "Chief of Digital Operations",
        "Collaboration & Organisation": "Chief of Collaboration & Organisation",
        "Internal Affairs": "Chief of Internal Affairs",
        "Venture & Outreach": "Chief of Venture & Outreach",
        "Innovation & Ideation": "Chief of Innovation & Ideation",
      },
      members: [
        { name: "Aadya", department: "Executives" },
        { name: "Bhavishna", department: "Executives", bio: "", photo: "" },
        { name: "Hansika", department: "Operations", bio: "", photo: "" },
        { name: "Ayushi", department: "Operations" },
        { name: "Akshara", department: "Operations" },
        { name: "Dhanvin", department: "Strategy", bio: "", photo: "" },
        { name: "Ananya", department: "Strategy" },
        { name: "Janvi", department: "Marketing", bio: "", photo: "" },
        { name: "Zainab", department: "Marketing" },
        { name: "Jenny", department: "Marketing" },
        { name: "Mayur", department: "Technology", bio: "", photo: "" },
        { name: "Lavanya", department: "Collaboration & Organisation", bio: "", photo: "" },
        { name: "Shriyansh", department: "Internal Affairs" },
        { name: "Khushi", department: "Venture & Outreach", bio: "", photo: "" },
        { name: "Avirbhav", department: "Innovation & Ideation" },
        { name: "Ryan", department: "Innovation & Ideation" },
        { name: "Pranati" },
      ],
    },
    {
      title: "Mentors & advisors",
      members: [
        { name: "Priyanka Ma’am", role: "Mentor", bio: "", photo: "" },
        { name: "Priya Ma’am", role: "Mentor", bio: "", photo: "" },
      ],
    },
  ],

  achievements: [
    {
      title: "International First Place at IGNICIÓN 2026",
      date: "December 2026",
      issuer: "IGNICIÓN 2026 · The Innovation Conclave",
      summary: "Team Maverick won first place in Senior Disruptive Innovation and the ₹10,000 overall Senior Division first cash prize for SANJAY. The team included Bhavishna Vuyyuru, Janvi Drolia, Dhairya Desai and Avirbhav Dubey.",
      url: "assets/ignicion-2026-senior-cash-prizes.pdf",
      linkLabel: "View the senior cash prize results (PDF)",
    },
  ],
  testimonials: [],

  resources: [
    { title: "YES Club Guide", type: "Google Docs", url: "https://docs.google.com/document/d/1cBcMGidLGyx4pl63eBKZCWgIujxGrrITnXfs02X5Y5M/edit?tab=t.0" },
    { title: "YES Member Registration", type: "Google Forms", purpose: "join", url: "https://docs.google.com/forms/d/e/1FAIpQLSca60q4vLIAiV54Oept7ZGSehA7Eof2l6kJyL0H86W6uyAkaw/viewform" },
  ],

  contact: {
    message: "Ask about joining the club, share a project idea, or get in touch about collaborating.",
    email: "yesbhisclub@gmail.com",
  },
};
