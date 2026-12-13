// Stable IDs keep bookmarks and progress independent of display order.
export const questions = [
  ['j1','Java','Easy','How does == differ from equals()?','For primitives, == compares values. For objects it compares references. The equals method can define value equality. Two separately created String objects containing the same text pass equals but fail ==.'],
  ['j2','Java','Easy','When would you choose a Set over a List?','Use a Set for distinct elements, such as applicant IDs. A List preserves positions and allows duplicates. Choose LinkedHashSet when you also need insertion order.'],
  ['j3','Java','Medium','Why override hashCode when overriding equals?','Equal objects must produce the same hash code. Otherwise a HashMap can look in a different bucket and miss an equivalent key. Base both methods on the same stable fields.'],
  ['j4','Java','Medium','How does try-with-resources work?','Declare AutoCloseable resources in the try header. Java closes them in reverse order even if the body throws. A close failure is suppressed if a primary exception is already propagating.'],
  ['j5','Java','Hard','Why can a volatile counter lose increments?','Visibility does not make a read, increment and write atomic. Two threads can read 7 and both write 8. Use AtomicInteger.incrementAndGet for a single counter or a lock for related state.'],
  ['p1','Python','Easy','When is a tuple preferable to a list?','Use a tuple for a fixed sequence such as coordinates. Its elements cannot be reassigned. A tuple can serve as a dictionary key when all its elements are hashable.'],
  ['p2','Python','Easy','What is the difference between is and ==?','The is operator checks identity. The == operator checks equality as defined by the objects. Use is None for a missing optional value and == for comparing text.'],
  ['p3','Python','Medium','Why is a mutable default argument risky?','Python creates the default once when defining the function. A list can accumulate changes across calls. Default to None and create a new list inside the function when needed.'],
  ['p4','Python','Medium','How would you process a file larger than memory?','Iterate over the file inside a with block and yield parsed rows one at a time. Keep bounded aggregates or write batches. Calling list on the generator would load all rows again.'],
  ['p5','Python','Hard','How can a decorator change a function without losing metadata?','Return a wrapper that accepts positional and keyword arguments, delegates to the function and returns its result. Apply functools.wraps to preserve metadata and the link to the wrapped function.'],
  ['s1','SQL','Easy','What is the difference between WHERE and HAVING?','WHERE filters input rows. HAVING filters groups after aggregation. To find busy employers, filter active jobs with WHERE, group by employer, then use HAVING COUNT(*) > 10.'],
  ['s2','SQL','Easy','How do INNER JOIN and LEFT JOIN differ?','An inner join returns matching pairs. A left join also keeps unmatched left rows with NULL on the right. Use a left join to include employers with zero jobs and count the job ID.'],
  ['s3','SQL','Medium','How do you find duplicate email addresses?','Group by the normalized address and filter counts. Example: SELECT LOWER(TRIM(email)), COUNT(*) FROM users WHERE email IS NOT NULL GROUP BY LOWER(TRIM(email)) HAVING COUNT(*) > 1.'],
  ['s4','SQL','Medium','When might an index slow down a database?','Every insert and many updates must maintain the index. An index on a low-selectivity column may save little read time. Compare execution plans and write costs against the actual workload.'],
  ['s5','SQL','Hard','How do you get the latest application per candidate?','Assign ROW_NUMBER() OVER (PARTITION BY candidate_id ORDER BY applied_at DESC, id DESC) in a subquery. Select rows numbered 1 in the outer query. The ID resolves timestamp ties.'],
  ['r1','React','Easy','How do props differ from state?','Props are inputs from a parent. State belongs to a component and updates trigger rendering. A search field can hold local query state while receiving its placeholder as a prop.'],
  ['r2','React','Easy','Why do list items need stable keys?','React uses keys to match siblings across renders. An array index can attach the wrong input state to a row after sorting. Prefer a stable record ID.'],
  ['r3','React','Medium','Why use a functional state update?','A render captures a snapshot of state. When several updates depend on previous values, queue functions such as setCount(n => n + 1) so each update uses the preceding result.'],
  ['r4','React','Medium','When should an effect return a cleanup function?','Clean up subscriptions, timers and outstanding requests. React runs cleanup before repeating an effect with changed dependencies and when the component unmounts.'],
  ['r5','React','Hard','How do you prevent stale search results?','Give each effect an AbortController and abort on cleanup. Also ignore obsolete completions during later async processing. For testing, delay the first response until the second one has arrived.'],
  ['b1','Spring Boot','Easy','What does dependency injection solve?','A service receives its dependencies from outside. Constructor injection makes required collaborators explicit and lets a unit test provide a fake repository without starting the application.'],
  ['b2','Spring Boot','Easy','What is the purpose of a REST controller?','It maps HTTP requests to handler methods and writes return values into the response body. For example, a GET handler can return a listing DTO serialized as JSON.'],
  ['b3','Spring Boot','Medium','How would you validate an incoming request?','Define constraints such as NotBlank on a request DTO, use Valid on the request body and return field-level validation errors. Enforce business invariants in the service as well.'],
  ['b4','Spring Boot','Medium','Why separate a controller, service and repository?','Keep HTTP mapping in the controller, business decisions and transactions in the service, and database operations in the repository. This lets business tests run independently of HTTP.'],
  ['b5','Spring Boot','Hard','Why might a transactional method run without a new transaction?','With proxy-based transactions, a call from one method to another on the same object bypasses the proxy. Move the boundary to a separate injected bean and verify rollback in an integration test.'],
  ['h1','HR','Easy','Tell me about yourself.','Give your current focus, one relevant project and your reason for applying. For example, describe a search feature you built, what you learned about users and how that connects to this role.'],
  ['h2','HR','Easy','Why do you want this role?','Pick one responsibility from the job description, connect it to something you have done and name a skill you want to deepen. Use a specific example from the employer’s work.'],
  ['h3','HR','Medium','Describe a time you disagreed with a teammate.','Explain the shared goal and the trade-off. Describe how you listened, compared options and made a decision together. Finish with the outcome and what you would change.'],
  ['h4','HR','Medium','How would you explain a gap in your resume?','Give a concise, truthful timeline at a level of detail you are comfortable sharing. Mention relevant practice or responsibilities and explain why you are ready for the role.'],
  ['h5','HR','Hard','Tell me about a project that failed.','Describe the intended outcome, your responsibility, the earliest warning sign and what you did next. Give evidence of what changed in your next project. Avoid inventing metrics.']
];

export const paths = {
  frontend: {
    name: 'Frontend developer', topic: 'React',
    root: ['Web foundations','Build a semantic HTML profile with a heading, navigation, form labels and keyboard-accessible links.'],
    branches: [
      [['Responsive CSS','Build a card grid that works from 320px to desktop without horizontal scrolling.'],['Accessible forms','Add inline errors, visible focus and keyboard navigation. Test without a mouse.'],['Design system','Extract shared typography, spacing and colors. Add light and dark themes.']],
      [['JavaScript','Filter and sort an array of jobs without mutating the original array.'],['Async requests','Fetch a listing and handle loading, missing data and network failure.'],['Browser storage','Store saved IDs in localStorage. Handle missing and malformed data.']],
      [['React components','Split a page into a search bar, list and reusable result cards.'],['State and routing','Keep search filters in the URL and restore them after refresh.'],['UI testing','Test filtering, empty states and rapid changes to the search query.']]
    ],
    finish: ['Ship a job board','Combine all three branches. Publish a responsive search page with saved listings, tests and a short demo.']
  },
  backend: {
    name: 'Java backend developer', topic: 'Spring Boot',
    root: ['Java foundations','Model a listing with fields, a constructor and validation. Write tests for invalid input.'],
    branches: [
      [['Collections','Build a lookup by job ID and deduplicate listings with a Set.'],['Exceptions','Define domain errors for missing records and invalid dates. Test each path.'],['Concurrency','Compare a shared counter with an atomic counter under parallel updates.']],
      [['Relational modeling','Sketch users, jobs and applications with primary and foreign keys.'],['Queries and joins','Return all jobs with application counts, including jobs with none.'],['Indexes','Compare the query plan for an application lookup before and after indexing.']],
      [['Spring Boot','Create a service with constructor injection and a small controller.'],['REST endpoints','Implement paginated GET and validated POST endpoints with helpful error responses.'],['Integration tests','Test a successful submission, a duplicate application and an invalid job ID.']]
    ],
    finish: ['Build an application API','Connect the endpoints to PostgreSQL. Demonstrate pagination, validation and duplicate prevention with repeatable tests.']
  },
  data: {
    name: 'Data analyst', topic: 'SQL',
    root: ['Define a question','Choose a sample job dataset and define what counts as an active opening for your report.'],
    branches: [
      [['Spreadsheets','Clean inconsistent company names, dates and blank cells. Keep an untouched copy.'],['Pivot tables','Group openings by month and city. Verify totals against the source rows.'],['Charts','Create a labeled trend chart and explain one change without assuming its cause.']],
      [['SQL basics','Select open roles and group them by employer. Check missing values.'],['Joins','Join employers to jobs. Compare record counts before and after the join.'],['Window functions','Rank cities by openings within each month and handle ties explicitly.']],
      [['Python basics','Read a CSV and count valid rows with a small function.'],['Pandas','Normalize categories and remove duplicate IDs. Report the number of changes.'],['Validation','Compare monthly totals against SQL and investigate any mismatch.']]
    ],
    finish: ['Present a hiring report','Combine the results into a dashboard. Include your definitions, three findings and a limitation of the sample.']
  }
};
