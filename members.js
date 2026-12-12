// Shared roster. Keep IDs stable when names, roles or departments change.
window.yesMemberGroups = [
  {
    title: "Core Team",
    members: [
      { id: "aadya", name: "Aadya Nair", department: "Execution", role: "Executive Chief" },
      { id: "bhavishna", name: "Bhavishna Vuyyuru", department: "Execution", role: "Executive Director", bio: "", photo: "" },
      { id: "hansika", name: "Hansika Somani", department: "Operations", role: "Chief of Operations", bio: "", photo: "" },
      { id: "ayushi", name: "Ayushi Panchal", department: "Operations", role: "Head of Operations" },
      { id: "akshara", name: "Akshara Nair", department: "Operations", role: "Director of Operations" },
      { id: "dhanvin", name: "Dhanvin Thakkar", department: "Strategy", role: "Director of Strategy", bio: "", photo: "" },
      { id: "shriyansh", name: "Shriyansh Samal", department: "Strategy", role: "Chief of Strategy" },
      { id: "ananya", name: "Ananya Donthula", department: "Strategy", role: "Head of Strategy" },
      { id: "janvi", name: "Janvi Drolia", department: "Marketing", role: "Head of Marketing", bio: "", photo: "" },
      { id: "zainab", name: "Zainab Bhanpurawala", department: "Marketing", role: "Chief of Marketing" },
      { id: "jenny", name: "Jenny Bhansali", department: "Marketing", role: "Director of Marketing" },
      { id: "mayur", name: "Mayur Patel", department: "Technology", role: "Chief of Technology", bio: "", photo: "" },
      { id: "lavanya", name: "Lavanya Patel", department: "Collaboration and Organisation", role: "Chief of Collaboration", bio: "", photo: "" },
      { id: "pranati", name: "Pranati Singh", department: "Collaboration and Organisation", role: "Chief of Organisation" },
      { id: "khushi", name: "Khushi Joshi", department: "Venture and Outreach", role: "Head of Venture and Outreach", bio: "", photo: "" },
      { id: "ryan", name: "Ryan D'Cruz", department: "Innovation and Ideation", role: "Director of Innovation" },
      { id: "avirbhav", name: "Avirbhav Dubey", department: "Innovation and Ideation", role: "Director of Ideation" },
    ],
  },
  {
    title: "Mentors & advisors",
    members: [
      { name: "Priyanka Ma’am", role: "Mentor", bio: "", photo: "" },
      { name: "Priya Ma’am", role: "Mentor", bio: "", photo: "" },
      { name: "Krishna Ma’am", role: "Mentor", bio: "", photo: "" },
    ],
  },
];

window.findYesMember = function (value, groups = window.yesMemberGroups) {
  const key = String(value ?? "").trim().toLowerCase();
  if (!key) return undefined;
  return groups.flatMap((group) => group.members).find((member) =>
    [member.id, member.name, ...(member.aliases ?? [])].some((name) => name?.toLowerCase() === key)
  );
};
