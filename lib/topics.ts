export interface Topic {
  category: string;
  prompt: string;
}

export const TOPICS: Topic[] = [
  { category: "Impromptu", prompt: "If you could have dinner with anyone, living or dead, who would it be and why?" },
  { category: "Impromptu", prompt: "Describe a small decision that changed your life in a big way." },
  { category: "Impromptu", prompt: "Is social media making us more connected or more lonely?" },
  { category: "Impromptu", prompt: "What skill should every student learn before graduating?" },
  { category: "Impromptu", prompt: "Convince us that mornings are better than nights." },
  { category: "Impromptu", prompt: "If money were no object, what would you build?" },
  { category: "Interview", prompt: "Tell me about yourself in a way that makes me want to hire you." },
  { category: "Interview", prompt: "Describe a project you built and the hardest problem you solved in it." },
  { category: "Interview", prompt: "Why do you want this internship, and what will you bring to the team?" },
  { category: "Interview", prompt: "Tell me about a time you learned something difficult quickly." },
  { category: "Interview", prompt: "Where do you see yourself in three years?" },
  { category: "Storytelling", prompt: "Tell a story about a time something went completely wrong — and how it ended." },
  { category: "Storytelling", prompt: "Describe your hometown to someone who has never been there." },
  { category: "Storytelling", prompt: "Talk about a person who influenced how you think." },
  { category: "Tech", prompt: "Explain how the internet works to a ten-year-old." },
  { category: "Tech", prompt: "Will AI make programmers more valuable or less? Argue your case." },
  { category: "Tech", prompt: "Pitch an app idea that solves a problem in your daily life." },
  { category: "Debate", prompt: "Remote work is better than office work. Defend or oppose." },
  { category: "Debate", prompt: "College degrees will be obsolete in 20 years. Agree or disagree?" },
  { category: "Debate", prompt: "Is it better to be a specialist or a generalist early in your career?" },
];

export function randomTopic(exclude?: string): Topic {
  const pool = TOPICS.filter((t) => t.prompt !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}
