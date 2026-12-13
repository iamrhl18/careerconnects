// One group per skill. Count aliases and repeated mentions only once.
const groups = [
  'Java','JavaScript|JS','TypeScript|TS','Python','C++','C#','Golang','Rust','Kotlin',
  'Swift','PHP','Scala','Ruby','HTML|HTML5','CSS|CSS3','React|React.js|ReactJS','Angular|AngularJS',
  'Vue|Vue.js|VueJS','Node.js|NodeJS|Node JS','Next.js|NextJS','Express.js|ExpressJS',
  'Spring Boot|SpringBoot','Hibernate','Django','Flask','FastAPI','.NET|dotnet','Flutter','Android','iOS',
  'REST API|REST APIs|RESTful APIs|RESTful API','GraphQL','Microservices','SQL','MySQL',
  'PostgreSQL|Postgres','MongoDB','Redis','Oracle','NoSQL','Kafka','RabbitMQ','Elasticsearch',
  'AWS|Amazon Web Services','Azure','Google Cloud|GCP','Git','GitHub','GitLab','Linux','Docker',
  'Kubernetes|K8s','Terraform','Ansible','CI/CD|CI CD','Jenkins','DevOps','Bash','Shell scripting',
  'Agile','Scrum','Jira','Selenium','JUnit','Cypress','Playwright','Unit testing','Manual testing',
  'Machine learning|ML','Deep learning','Artificial intelligence|AI','NLP|Natural language processing',
  'LLM|LLMs','Generative AI|GenAI','PyTorch','TensorFlow','Pandas','NumPy','Spark|PySpark','ETL',
  'Data analysis|Data analytics','Data visualization','Data structures','Algorithms','Statistics',
  'Power BI|PowerBI','Tableau','Excel|MS Excel','PowerPoint','Google Sheets','Salesforce','SAP',
  'Figma','Illustrator','Photoshop','Canva','UI design','UX design','User research','AutoCAD',
  'SEO|Search engine optimization','Digital marketing','Content writing','Copywriting','Social media',
  'Google Analytics','Google Ads','Sales','Business development','Customer service|Customer support',
  'CRM','Recruitment|Recruiting','Accounting','Financial modeling','Tally','Project management',
  'Product management','Leadership','Communication skills','Teamwork','Problem solving','Time management'
];

const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[\s\u2010-\u2014-]+/g, ' ').trim();
const escape = value => normalize(value).replace(/[.*+?^$()|[\]\\]/g, '\\$&');
const skills = groups.map(group => {
  const aliases = group.split('|');
  return { name: aliases[0], pattern: new RegExp('(?:^|[^a-z0-9_])(?:' + aliases.map(escape).join('|') + ')(?![a-z0-9_])') };
});

export function detectSkills(text) {
  const value = normalize(text);
  return skills.filter(skill => skill.pattern.test(value)).map(skill => skill.name);
}

export function compareSkills(required, text) {
  const found = new Set(detectSkills(text));
  const matched = required.filter(skill => found.has(skill));
  return {
    matched,
    missing: required.filter(skill => !found.has(skill)),
    score: required.length ? Math.round(100 * matched.length / required.length) : null
  };
}
