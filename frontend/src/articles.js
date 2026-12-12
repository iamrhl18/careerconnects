export const articles = [
  {
    slug: 'first-tech-resume', tag: 'Résumé', time: '3 min read', title: 'Write your first tech résumé',
    summary: 'Show what you built, how it worked, and where someone can see it.',
    sections: [
      ['Lead with a project you can explain', 'Choose a project that matches the role. If you are applying for Java backend work, a Spring Boot API with a database gives you something concrete to discuss. Link to the repository or a working demo.'],
      ['Describe your decisions', 'For each project, write what you added and why it mattered. For example, “Added paginated job search with Spring Data JPA and PostgreSQL so users can filter results by role and location.”'],
      ['Check the details before sending', 'Open each link in a private window and verify that it works. Use a consistent date format and keep your contact details and GitHub profile easy to find.'],
    ],
  },
  {
    slug: 'prepare-for-interviews', tag: 'Interviews', time: '3 min read', title: 'Prepare for your first technical interview',
    summary: 'Practice explaining your reasoning when you solve a problem or build a feature.',
    sections: [
      ['Start with one problem', 'Practice describing a straightforward solution before improving it. State the assumptions, walk through a small input, and explain the time and space costs.'],
      ['Use your own code to revise fundamentals', 'Pick one API you built and explain what happens when a request arrives. Trace input validation, database access, and the response. Prepare an example of a bug you fixed.'],
      ['Rehearse a short introduction', 'In about a minute, cover your background, the kind of role you want, and one project that shows why you fit. Record a practice run and listen for places where you can be more specific.'],
    ],
  },
  {
    slug: 'compare-internships', tag: 'Internships', time: '2 min read', title: 'Choose an internship that fits your goals',
    summary: 'Look at what you will build, who will guide you, and what skills you will practice.',
    sections: [
      ['Read the work description', 'Take note of the tasks and who owns them. An internship with a clear project and regular feedback can give you stronger examples for later interviews.'],
      ['Ask about the team', 'Ask how interns receive code reviews, how often they meet their mentor, and what a successful first month looks like.'],
      ['Confirm practical details', 'Check the role duration, hours, location, stipend, and start date. Keep these details in one place so you can compare offers.'],
    ],
  },
];
