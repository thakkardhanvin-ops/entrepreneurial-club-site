// Edit this file to update the club website. See README.md for examples.
window.clubContent = {
  clubName: "Young Entrepreneurs Society",
  clubInitials: "YES",
  headline: "Every venture starts with",
  headlineAccent: "an idea.",
  introduction: "A community for exploring business ideas and learning how to turn them into projects.",

  upcoming: { title: "", date: "", audience: "", url: "", linkLabel: "" },

  story: {
    founded: "",
    paragraphs: [
      "The idea for the Young Entrepreneurs Society (YES) started at school. During our free periods, we talked about what an entrepreneurship club run by students could look like. As commerce students, we were used to studying the decisions businesses make. We wanted the chance to make some of those decisions ourselves, whether that meant planning a campaign on a limited budget or pitching an idea and answering questions on the spot.",
      "We continued those conversations in online meetings, where we worked out which activities we could run, how we’d share responsibilities and how other students could get involved. That’s how an idea we talked about between classes became a plan for a club.",
      "Those free-period conversations are also what we want the club to feel like. A student should be able to walk in with a rough idea or a competition they’ve just heard about and say, “Does anyone want to try this with me?”",
    ],
  },

  projects: [
    {
      title: "NINJAGO: Unlock the Legend",
      context: "Hult Future Leaders Challenge · 2026",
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
      title: "Founding members",
      members: [
        { name: "Bhavishna", role: "Chief Executive & Co-Strategy", bio: "", photo: "" },
        { name: "Dhanvin", role: "Chief of Strategy & Co-Executive", bio: "", photo: "" },
        { name: "Lavanya", role: "Chief of Collaboration", bio: "", photo: "" },
        { name: "Hansika", role: "Chief of Operations", bio: "", photo: "" },
        { name: "Khushi", role: "Chief Venture Partner", bio: "", photo: "" },
        { name: "Janvi", role: "Chief of Marketing", bio: "", photo: "" },
        { name: "Mayur", role: "Chief of Technology", bio: "", photo: "" },
      ],
    },
    { title: "Club members", members: [] },
    {
      title: "Mentors & advisors",
      members: [{ name: "Priyanka Ma’am", role: "Mentor", bio: "", photo: "" }],
    },
  ],

  achievements: [],
  testimonials: [],

  resources: [
    { title: "Club documents", type: "Google Docs", url: "" },
    { title: "Interest form", type: "Google Forms", purpose: "join", url: "" },
  ],

  contact: {
    message: "Ask about joining the club, share a project idea, or get in touch about collaborating.",
    email: "yesbhisclub@gmail.com",
  },
};
