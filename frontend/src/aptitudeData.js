// Question, options, zero-based answer, reasoning. Keep each set in stable order for saved attempts.
export const tests = {
  Quantitative: [
    ['A ₹1,200 bag is discounted by 15%. What is the sale price?', ['₹980','₹1,020','₹1,080','₹1,140'], 1, 'The discount is 0.15 × 1,200 = ₹180. Subtract ₹180 from ₹1,200.'],
    ['Two teams split 64 tickets in the ratio 3:5. How many go to the smaller team?', ['18','20','24','40'], 2, 'There are 8 equal parts of 8 tickets each. The smaller team gets 3 × 8 = 24.'],
    ['A train covers 180 km in 2 hours 15 minutes. What is its average speed?', ['80 km/h','75 km/h','85 km/h','90 km/h'], 0, '15 minutes is 0.25 hours. Divide 180 by 2.25 to get 80 km/h.'],
    ['The average of five scores is 72. Four are 68, 70, 73 and 74. Find the fifth.', ['71','72','74','75'], 3, 'The total is 5 × 72 = 360. The known scores add to 285, leaving 75.'],
    ['A can finish a job in 12 days and B in 6 days. At constant independent rates, how long do they need together?', ['3 days','4 days','6 days','9 days'], 1, 'Their combined daily rate is 1/12 + 1/6 = 1/4 of the job.'],
    ['A price rises by 20% and then falls by 20%. What is the overall change?', ['No change','4% increase','4% decrease','2% decrease'], 2, 'Start at 100. The new price is 120, then 96 because the decrease applies to 120.'],
    ['A box holds 3 red and 2 blue balls. Two are drawn at random without replacement. What is the chance both are red?', ['3/10','9/25','2/5','1/5'], 0, 'The first draw has probability 3/5. After a red draw, the next has probability 2/4. Multiply to get 3/10.'],
    ['What is the simple interest on ₹5,000 at 8% per year for 3 years?', ['₹400','₹800','₹1,080','₹1,200'], 3, 'Simple interest uses the original principal each year. ₹5,000 × 0.08 × 3 = ₹1,200.'],
    ['A shop pays ₹800 for an item and sells it for ₹1,000. What is the profit as a percentage of cost?', ['20%','25%','30%','15%'], 1, 'Profit is ₹200. Dividing by the ₹800 cost gives 0.25.'],
    ['Pulses sound every 12 and 18 seconds. If they sound together now, when will they next coincide?', ['24 seconds','30 seconds','36 seconds','72 seconds'], 2, 'The first positive common multiple of 12 and 18 is 36.']
  ],
  Logical: [
    ['Each term doubles and then adds one. What follows 2, 5, 11, 23?', ['45','46','47','48'], 2, 'Apply the same rule to 23. Twice 23 plus 1 is 47.'],
    ['All analysts are readers. No reader is a pilot. Which statement must be true?', ['No analyst is a pilot','All readers are analysts','All pilots are analysts','Some pilots are readers'], 0, 'Analysts form a subset of readers, and the reader and pilot groups do not overlap.'],
    ['Riya faces north. She turns right, right, then left by 90° each time. Where is she facing?', ['North','West','South','East'], 3, 'Follow the turns from north to east, then south, then east.'],
    ['Each letter moves one place forward in the alphabet. If CAT becomes DBU, what does JOB become?', ['JPC','KPC','KOB','KQC'], 1, 'J becomes K, O becomes P and B becomes C.'],
    ['A finishes before B. C finishes after B. D finishes before A. Who finishes second?', ['D','B','A','C'], 2, 'The constraints give a single order, D → A → B → C.'],
    ['Today is Wednesday. What day will it be 45 days from now?', ['Saturday','Sunday','Friday','Monday'], 0, '45 days equals six complete weeks plus three days. Count three days after Wednesday.'],
    ['Which number is not a perfect square?', ['49','81','121','143'], 3, 'The others are 7², 9² and 11². The number 143 lies between 11² and 12².'],
    ['A student ranks 8th from the top and 13th from the bottom. With no ties, how many students are there?', ['19','20','21','22'], 1, 'Seven students are above and twelve below. Add the student once for a total of 20.'],
    ['What is the smaller angle between the hands of an analogue clock at 3:30?', ['60°','90°','75°','105°'], 2, 'The minute hand is at 180°. The hour hand has moved halfway from 3 to 4, reaching 105°. The difference is 75°.'],
    ['Exactly one of P and Q is true. Q and R have the same truth value. If R is false, which statement is true?', ['Only P is true','Only Q is true','Both P and Q are true','All three are false'], 0, 'R is false, so Q is false too. Exactly one of P and Q must be true, leaving P.']
  ],
  Verbal: [
    ['Choose the word closest in meaning to “concise”.', ['Lengthy','Brief','Unclear','Formal'], 1, 'Concise writing expresses an idea clearly in few words. Brief is the closest option.'],
    ['Choose the correct verb. “Each of the applicants ___ a portfolio.”', ['have','were','are','has'], 3, 'The subject is the singular word “each”, so the correct form is “has”.'],
    ['Which sentence uses the active voice?', ['Mira reviewed the report.','The report was reviewed by Mira.','The report was being reviewed.','The report had been reviewed.'], 0, 'Mira is the subject and performs the action. The remaining sentences put the report in the subject position.'],
    ['Choose the opposite of “scarce”.', ['Rare','Limited','Abundant','Insufficient'], 2, 'Scarce means in short supply. Abundant means available in large quantities.'],
    ['Complete the sentence. “We have worked together ___ 2023.”', ['for','since','during','by'], 1, 'Since introduces a starting point. For introduces a duration, such as three years.'],
    ['Which sentence is punctuated correctly?', ['Its time to leave.','Its’ time to leave.','It time’s to leave.','It’s time to leave.'], 3, 'It’s contracts “it is”. Its without an apostrophe shows possession.'],
    ['Which phrase completes the parallel list? “The role involves planning, testing and ___.”', ['reporting','to report','report','reported'], 0, 'Reporting matches the grammatical form of planning and testing.'],
    ['Choose the best connector. “The deadline was tight. ___, the team delivered on time.”', ['Therefore','Similarly','Nevertheless','For example'], 2, 'The second statement contrasts with the difficulty in the first. Nevertheless signals that contrast.'],
    ['“Only shortlisted candidates received an email. Arun received an email.” What follows?', ['Arun was hired.','Arun was shortlisted.','Everyone was shortlisted.','Arun accepted an offer.'], 1, 'Receiving an email implies shortlisting under the stated rule. Nothing is said about offers or hiring.'],
    ['Which sentence makes the clearest request with a specific deadline?', ['Please send it soon.','The draft would be helpful.','Can you look into this?','Please send the revised draft by 5 pm today.'], 3, 'The last option identifies the action, the document and a precise deadline.']
  ]
};
