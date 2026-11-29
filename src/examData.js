// Auto-structured Exam Catalog for NotesPYQ
// CBT_EXAMS: Exclusively Computer Based Tests (SSC, Railways, Banking, DSSSB)
// OMR_EXAMS: Exclusively OMR-Based Tests (UPSC OMR, UP Exams, Other & State PSC)

export const CBT_CATEGORIES = ['ALL', 'SSC', 'Railways', 'Banking', 'Other CBT'];

export const OMR_CATEGORIES = ['ALL', 'UPSC OMR', 'UP Exams', 'Other & State PSC'];

export const CBT_EXAMS = [
  {
    "id": "ssc-cgl-cbt",
    "category": "SSC",
    "exam_code": "SSC CGL",
    "title": "SSC CGL (Tier-I CBT)",
    "mode": "CBT",
    "total_questions": 100,
    "duration_minutes": 60,
    "positive_marks": 2,
    "negative_marks": 0.5,
    "negative_rule_label": "-0.50 (1/4th) per wrong",
    "marking_summary": "+2 Correct • -0.50 Wrong • 200 Marks",
    "guidelines": "Computer Based Test (CBT). 4 Sections (25 Qs each): General Intelligence & Reasoning, General Awareness, Quantitative Aptitude & English Comprehension.",
    "questions": [
      {
        "id": "cgl-1",
        "section": "General Awareness",
        "question_text": "Which Article of the Indian Constitution abolishes untouchability and forbids its practice in any form?",
        "option_a": "Article 15",
        "option_b": "Article 16",
        "option_c": "Article 17",
        "option_d": "Article 18",
        "correct_option": "C",
        "explanation": "Article 17 under Fundamental Rights abolishes untouchability."
      },
      {
        "id": "cgl-2",
        "section": "Quantitative Aptitude",
        "question_text": "If x + (1/x) = 5, what is the value of x² + (1/x²)?",
        "option_a": "23",
        "option_b": "25",
        "option_c": "27",
        "option_d": "21",
        "correct_option": "A",
        "explanation": "(x + 1/x)² = x² + 1/x² + 2 => 25 - 2 = 23."
      },
      {
        "id": "cgl-3",
        "section": "Reasoning",
        "question_text": "Find the next number in the series: 3, 8, 15, 24, 35, ?",
        "option_a": "46",
        "option_b": "48",
        "option_c": "49",
        "option_d": "50",
        "correct_option": "B",
        "explanation": "Differences are +5, +7, +9, +11, +13 => 35 + 13 = 48."
      },
      {
        "id": "cgl-4",
        "section": "English Comprehension",
        "question_text": "Select the most appropriate synonym of the word 'EPHEMERAL':",
        "option_a": "Permanent",
        "option_b": "Short-lived",
        "option_c": "Ancient",
        "option_d": "Enormous",
        "correct_option": "B",
        "explanation": "Ephemeral means lasting for a very short duration."
      },
      {
        "id": "cgl-5",
        "section": "General Awareness",
        "question_text": "Who among the following founded the Brahmo Samaj in 1828?",
        "option_a": "Swami Vivekananda",
        "option_b": "Swami Dayananda Saraswati",
        "option_c": "Raja Ram Mohan Roy",
        "option_d": "Ishwar Chandra Vidyasagar",
        "correct_option": "C",
        "explanation": "Raja Ram Mohan Roy founded Brahmo Samaj in Calcutta in 1828."
      },
      {
        "id": "cgl-6",
        "section": "Quantitative Aptitude",
        "question_text": "A trader sells an article for ₹720 and earns a profit of 20%. What is the cost price?",
        "option_a": "₹580",
        "option_b": "₹600",
        "option_c": "₹620",
        "option_d": "₹640",
        "correct_option": "B",
        "explanation": "CP = (720 × 100) / 120 = ₹600."
      },
      {
        "id": "cgl-7",
        "section": "Reasoning",
        "question_text": "In a certain code language, 'NOTE' is written as 'OPUF'. How will 'EXAM' be written in that code?",
        "option_a": "FYBN",
        "option_b": "FZBN",
        "option_c": "FYCN",
        "option_d": "GXBN",
        "correct_option": "A",
        "explanation": "Each letter shifts +1 forward: E→F, X→Y, A→B, M→N."
      },
      {
        "id": "cgl-8",
        "section": "English Comprehension",
        "question_text": "Choose the one-word substitute for 'A person who speaks many languages':",
        "option_a": "Philanthropist",
        "option_b": "Polyglot",
        "option_c": "Optimist",
        "option_d": "Bibliophile",
        "correct_option": "B",
        "explanation": "A polyglot is someone who knows and speaks several languages."
      }
    ]
  },
  {
    "id": "ssc-chsl-cbt",
    "category": "SSC",
    "exam_code": "SSC CHSL",
    "title": "SSC CHSL (10+2 Tier-I CBT)",
    "mode": "CBT",
    "total_questions": 100,
    "duration_minutes": 60,
    "positive_marks": 2,
    "negative_marks": 0.5,
    "negative_rule_label": "-0.50 (1/4th) per wrong",
    "marking_summary": "+2 Correct • -0.50 Wrong • 200 Marks",
    "guidelines": "SSC Combined Higher Secondary Level (10+2) CBT. 100 Questions across English, General Intelligence, Quantitative Aptitude & General Awareness.",
    "questions": [
      {
        "id": "chsl-1",
        "section": "General Awareness",
        "question_text": "Which river is popularly called 'Dakshin Ganga' (Ganga of the South)?",
        "option_a": "Krishna",
        "option_b": "Kaveri",
        "option_c": "Godavari",
        "option_d": "Mahanadi",
        "correct_option": "C",
        "explanation": "Godavari is the longest river of Peninsular India and is known as Dakshin Ganga."
      },
      {
        "id": "chsl-2",
        "section": "Quantitative Aptitude",
        "question_text": "What is the simple interest on ₹5,000 at 8% per annum for 3 years?",
        "option_a": "₹1,000",
        "option_b": "₹1,200",
        "option_c": "₹1,250",
        "option_d": "₹1,400",
        "correct_option": "B",
        "explanation": "SI = (P × R × T) / 100 = (5000 × 8 × 3) / 100 = ₹1,200."
      },
      {
        "id": "chsl-3",
        "section": "English Language",
        "question_text": "Identify the correctly spelt word:",
        "option_a": "Occurence",
        "option_b": "Ocurrence",
        "option_c": "Occurrence",
        "option_d": "Occurrance",
        "correct_option": "C",
        "explanation": "'Occurrence' has double 'c' and double 'r'."
      },
      {
        "id": "chsl-4",
        "section": "General Intelligence",
        "question_text": "Find the odd number pair out: 4:16, 6:36, 8:64, 9:72",
        "option_a": "4 : 16",
        "option_b": "6 : 36",
        "option_c": "8 : 64",
        "option_d": "9 : 72",
        "correct_option": "D",
        "explanation": "In the first three pairs, the second number is the square of the first; 9² = 81, not 72."
      },
      {
        "id": "chsl-5",
        "section": "General Awareness",
        "question_text": "Which shortcut key is commonly used in MS Word to 'Undo' the last action?",
        "option_a": "Ctrl + Y",
        "option_b": "Ctrl + Z",
        "option_c": "Ctrl + U",
        "option_d": "Ctrl + X",
        "correct_option": "B",
        "explanation": "Ctrl + Z undoes the previous action; Ctrl + Y redoes it."
      },
      {
        "id": "chsl-6",
        "section": "Quantitative Aptitude",
        "question_text": "If the ratio of two numbers is 3 : 5 and their sum is 96, what is the larger number?",
        "option_a": "36",
        "option_b": "48",
        "option_c": "60",
        "option_d": "64",
        "correct_option": "C",
        "explanation": "3x + 5x = 96 => 8x = 96 => x = 12. Larger number = 5 × 12 = 60."
      },
      {
        "id": "chsl-7",
        "section": "English Language",
        "question_text": "What does the idiom 'Once in a blue moon' mean?",
        "option_a": "Very frequently",
        "option_b": "Very rarely",
        "option_c": "At midnight",
        "option_d": "Without warning",
        "correct_option": "B",
        "explanation": "'Once in a blue moon' means something that happens very rarely."
      },
      {
        "id": "chsl-8",
        "section": "General Awareness",
        "question_text": "Where is the headquarters of ISRO (Indian Space Research Organisation) located?",
        "option_a": "Hyderabad",
        "option_b": "Sriharikota",
        "option_c": "Bengaluru",
        "option_d": "Thiruvananthapuram",
        "correct_option": "C",
        "explanation": "ISRO headquarters (Antariksh Bhavan) is in Bengaluru, Karnataka."
      }
    ]
  },
  {
    "id": "ssc-mts-cbt",
    "category": "SSC",
    "exam_code": "SSC MTS",
    "title": "SSC MTS (Multi-Tasking Staff CBT)",
    "mode": "CBT",
    "total_questions": 90,
    "duration_minutes": 90,
    "positive_marks": 3,
    "negative_marks": 1,
    "negative_rule_label": "-1 per wrong (Session-II)",
    "marking_summary": "+3 Correct • -1 Wrong (Session-II) • 90 Mins",
    "guidelines": "Session-I (Maths & Reasoning, qualifying, no negative) + Session-II (General Awareness & English, +3 / -1 negative marking for final merit).",
    "questions": [
      {
        "id": "mts-1",
        "section": "General Awareness",
        "question_text": "Which classical dance form originated in Kerala and features elaborate colorful makeup and masks?",
        "option_a": "Kathak",
        "option_b": "Kathakali",
        "option_c": "Bharatanatyam",
        "option_d": "Odissi",
        "correct_option": "B",
        "explanation": "Kathakali is a major classical dance-drama form of Kerala."
      },
      {
        "id": "mts-2",
        "section": "General Awareness",
        "question_text": "Who was the first woman Governor of an Indian state (Uttar Pradesh)?",
        "option_a": "Sucheta Kripalani",
        "option_b": "Sarojini Naidu",
        "option_c": "Vijayalakshmi Pandit",
        "option_d": "Indira Gandhi",
        "correct_option": "B",
        "explanation": "Sarojini Naidu served as the first woman Governor of United Provinces (UP) from 1947 to 1949."
      },
      {
        "id": "mts-3",
        "section": "English Language",
        "question_text": "Choose the correct antonym of 'ARTIFICIAL':",
        "option_a": "Synthetic",
        "option_b": "Natural",
        "option_c": "False",
        "option_d": "Modern",
        "correct_option": "B",
        "explanation": "Natural is the direct opposite of artificial."
      },
      {
        "id": "mts-4",
        "section": "Numerical Ability",
        "question_text": "What is the average of the first five prime numbers (2, 3, 5, 7, 11)?",
        "option_a": "5.2",
        "option_b": "5.4",
        "option_c": "5.6",
        "option_d": "5.8",
        "correct_option": "C",
        "explanation": "(2 + 3 + 5 + 7 + 11) / 5 = 28 / 5 = 5.6."
      },
      {
        "id": "mts-5",
        "section": "General Awareness",
        "question_text": "Deficiency of Vitamin C causes which disease?",
        "option_a": "Rickets",
        "option_b": "Beriberi",
        "option_c": "Scurvy",
        "option_d": "Night Blindness",
        "correct_option": "C",
        "explanation": "Vitamin C (Ascorbic acid) deficiency leads to Scurvy (bleeding gums)."
      },
      {
        "id": "mts-6",
        "section": "English Language",
        "question_text": "Fill in the blank: He has been living in Mathura ___ 2018.",
        "option_a": "for",
        "option_b": "since",
        "option_c": "from",
        "option_d": "by",
        "correct_option": "B",
        "explanation": "'Since' is used with a specific starting point in time (2018)."
      },
      {
        "id": "mts-7",
        "section": "Reasoning",
        "question_text": "Complete the analogy: Book : Pages :: Tree : ?",
        "option_a": "Forest",
        "option_b": "Leaves",
        "option_c": "Wood",
        "option_d": "Garden",
        "correct_option": "B",
        "explanation": "A book consists of many pages; similarly, a tree bears many leaves."
      },
      {
        "id": "mts-8",
        "section": "General Awareness",
        "question_text": "The famous 'Hornbill Festival' is celebrated every December in which Indian state?",
        "option_a": "Manipur",
        "option_b": "Nagaland",
        "option_c": "Assam",
        "option_d": "Sikkim",
        "correct_option": "B",
        "explanation": "Hornbill Festival ('Festival of Festivals') is celebrated in Nagaland."
      }
    ]
  },
  {
    "id": "ssc-gd-cbt",
    "category": "SSC",
    "exam_code": "SSC GD",
    "title": "SSC GD Constable (CBT)",
    "mode": "CBT",
    "total_questions": 80,
    "duration_minutes": 60,
    "positive_marks": 2,
    "negative_marks": 0.25,
    "negative_rule_label": "-0.25 per wrong",
    "marking_summary": "+2 Correct • -0.25 Wrong • 160 Marks",
    "guidelines": "80 Questions (20 each): Reasoning, General Knowledge, Elementary Mathematics & Hindi/English. Total 160 Marks in 60 Minutes.",
    "questions": [
      {
        "id": "gd-1",
        "section": "General Knowledge",
        "question_text": "Which is the longest international land border shared by India with any neighbouring country?",
        "option_a": "China",
        "option_b": "Pakistan",
        "option_c": "Bangladesh",
        "option_d": "Nepal",
        "correct_option": "C",
        "explanation": "India shares its longest land border (~4,096 km) with Bangladesh."
      },
      {
        "id": "gd-2",
        "section": "Hindi",
        "question_text": "'अग्नि' शब्द का सही पर्यायवाची कौन-सा है?",
        "option_a": "अनिल",
        "option_b": "अनल",
        "option_c": "सलिल",
        "option_d": "पवन",
        "correct_option": "B",
        "explanation": "'अनल' का अर्थ अग्नि होता है, जबकि 'अनिल' का अर्थ वायु होता है।"
      },
      {
        "id": "gd-3",
        "section": "Elementary Mathematics",
        "question_text": "A runner covers 600 metres in 2 minutes. What is his speed in km/h?",
        "option_a": "15 km/h",
        "option_b": "18 km/h",
        "option_c": "20 km/h",
        "option_d": "12 km/h",
        "correct_option": "B",
        "explanation": "Speed = 600 m / 120 s = 5 m/s = 5 × (18/5) = 18 km/h."
      },
      {
        "id": "gd-4",
        "section": "General Knowledge",
        "question_text": "Who is the Supreme Commander of the Indian Armed Forces?",
        "option_a": "Prime Minister",
        "option_b": "Defence Minister",
        "option_c": "President of India",
        "option_d": "Chief of Defence Staff",
        "correct_option": "C",
        "explanation": "Under Article 53(2), the President of India is the Supreme Commander of the Defence Forces."
      },
      {
        "id": "gd-5",
        "section": "Reasoning",
        "question_text": "If A = 1, B = 2, ..., Z = 26, then what is the sum of the letter values of 'CAT'?",
        "option_a": "22",
        "option_b": "24",
        "option_c": "26",
        "option_d": "28",
        "correct_option": "B",
        "explanation": "C(3) + A(1) + T(20) = 24."
      },
      {
        "id": "gd-6",
        "section": "Hindi",
        "question_text": "'नौ दो ग्यारह होना' मुहावरे का सही अर्थ क्या है?",
        "option_a": "गिनती करना",
        "option_b": "भाग जाना",
        "option_c": "एकत्रित होना",
        "option_d": "लड़ाई करना",
        "correct_option": "B",
        "explanation": "'नौ दो ग्यारह होना' का अर्थ होता है तुरंत भाग जाना।"
      },
      {
        "id": "gd-7",
        "section": "Elementary Mathematics",
        "question_text": "What is 25% of 320?",
        "option_a": "64",
        "option_b": "75",
        "option_c": "80",
        "option_d": "96",
        "correct_option": "C",
        "explanation": "25% = 1/4; 320 / 4 = 80."
      },
      {
        "id": "gd-8",
        "section": "General Knowledge",
        "question_text": "The 'Border Security Force (BSF)' was raised in which year?",
        "option_a": "1947",
        "option_b": "1962",
        "option_c": "1965",
        "option_d": "1971",
        "correct_option": "C",
        "explanation": "BSF was raised on 1 December 1965 following the 1965 Indo-Pak war."
      }
    ]
  },
  {
    "id": "rrb-ntpc-cbt",
    "category": "Railways",
    "exam_code": "RRB NTPC",
    "title": "Railway RRB NTPC (CBT-1)",
    "mode": "CBT",
    "total_questions": 100,
    "duration_minutes": 90,
    "positive_marks": 1,
    "negative_marks": 0.33,
    "negative_rule_label": "-0.33 (1/3rd) per wrong",
    "marking_summary": "+1 Correct • -0.33 Wrong • 100 Marks",
    "guidelines": "Railway NTPC CBT-1: General Awareness (40 Qs), Mathematics (30 Qs), General Intelligence & Reasoning (30 Qs). 1/3rd negative marking.",
    "questions": [
      {
        "id": "ntpc-1",
        "section": "General Awareness",
        "question_text": "In which year did India’s first passenger train run between Bori Bunder (Mumbai) and Thane?",
        "option_a": "1851",
        "option_b": "1853",
        "option_c": "1857",
        "option_d": "1861",
        "correct_option": "B",
        "explanation": "India's first passenger train ran on 16 April 1853 covering 34 km."
      },
      {
        "id": "ntpc-2",
        "section": "Mathematics",
        "question_text": "A 150 m long train passes a telegraph pole in 15 seconds. Find the speed of the train in km/h.",
        "option_a": "30 km/h",
        "option_b": "36 km/h",
        "option_c": "45 km/h",
        "option_d": "54 km/h",
        "correct_option": "B",
        "explanation": "Speed = 150/15 = 10 m/s => 10 × 18/5 = 36 km/h."
      },
      {
        "id": "ntpc-3",
        "section": "General Awareness",
        "question_text": "Which gas is popularly known as 'Laughing Gas'?",
        "option_a": "Nitrogen Dioxide",
        "option_b": "Nitrous Oxide (N₂O)",
        "option_c": "Carbon Monoxide",
        "option_d": "Methane",
        "correct_option": "B",
        "explanation": "Nitrous Oxide (N₂O) is called laughing gas."
      },
      {
        "id": "ntpc-4",
        "section": "Reasoning",
        "question_text": "Pointing to a photograph, Ravi said, 'She is the daughter of my grandfather’s only son.' How is the girl related to Ravi?",
        "option_a": "Mother",
        "option_b": "Aunt",
        "option_c": "Sister",
        "option_d": "Cousin",
        "correct_option": "C",
        "explanation": "Grandfather's only son is Ravi's father; his daughter is Ravi's sister."
      },
      {
        "id": "ntpc-5",
        "section": "Mathematics",
        "question_text": "Find the LCM of 12, 18, and 24.",
        "option_a": "36",
        "option_b": "48",
        "option_c": "72",
        "option_d": "96",
        "correct_option": "C",
        "explanation": "LCM(12, 18, 24) = 2³ × 3² = 72."
      },
      {
        "id": "ntpc-6",
        "section": "General Awareness",
        "question_text": "What is the full form of 'CPU' in a computer system?",
        "option_a": "Central Program Unit",
        "option_b": "Central Processing Unit",
        "option_c": "Control Power Unit",
        "option_d": "Core Processor Utility",
        "correct_option": "B",
        "explanation": "CPU stands for Central Processing Unit."
      },
      {
        "id": "ntpc-7",
        "section": "General Awareness",
        "question_text": "Which Railway Zone has its headquarters in Prayagraj (Uttar Pradesh)?",
        "option_a": "Northern Railway",
        "option_b": "North Central Railway",
        "option_c": "North Eastern Railway",
        "option_d": "East Central Railway",
        "correct_option": "B",
        "explanation": "North Central Railway (NCR) is headquartered at Prayagraj."
      },
      {
        "id": "ntpc-8",
        "section": "Mathematics",
        "question_text": "If A can complete a work in 10 days and B in 15 days, how many days will they take together?",
        "option_a": "5 days",
        "option_b": "6 days",
        "option_c": "7 days",
        "option_d": "8 days",
        "correct_option": "B",
        "explanation": "Combined rate = 1/10 + 1/15 = 5/30 = 1/6 => 6 days."
      }
    ]
  },
  {
    "id": "rrb-groupd-cbt",
    "category": "Railways",
    "exam_code": "RRB Group D",
    "title": "Railway Group D (Level-1 CBT)",
    "mode": "CBT",
    "total_questions": 100,
    "duration_minutes": 90,
    "positive_marks": 1,
    "negative_marks": 0.33,
    "negative_rule_label": "-0.33 (1/3rd) per wrong",
    "marking_summary": "+1 Correct • -0.33 Wrong • 100 Marks",
    "guidelines": "Railway Level-1 CBT: General Science (25), Mathematics (25), Reasoning (30), General Awareness & Current Affairs (20). 1/3rd negative marking.",
    "questions": [
      {
        "id": "grpd-1",
        "section": "General Science",
        "question_text": "What is the SI unit of Electric Resistance?",
        "option_a": "Ampere",
        "option_b": "Volt",
        "option_c": "Ohm",
        "option_d": "Watt",
        "correct_option": "C",
        "explanation": "Electric resistance is measured in Ohms (Ω)."
      },
      {
        "id": "grpd-2",
        "section": "General Science",
        "question_text": "Which metal is stored in kerosene oil because it reacts vigorously with air and water?",
        "option_a": "Copper",
        "option_b": "Sodium",
        "option_c": "Silver",
        "option_d": "Zinc",
        "correct_option": "B",
        "explanation": "Sodium (and Potassium) are highly reactive alkali metals stored under kerosene."
      },
      {
        "id": "grpd-3",
        "section": "General Science",
        "question_text": "Which blood group is known as the 'Universal Donor' (RBCs)?",
        "option_a": "AB Positive",
        "option_b": "O Negative",
        "option_c": "A Positive",
        "option_d": "B Negative",
        "correct_option": "B",
        "explanation": "O Negative red blood cells lack A, B, and Rh antigens."
      },
      {
        "id": "grpd-4",
        "section": "Mathematics",
        "question_text": "Find the value of (15² - 13²):",
        "option_a": "46",
        "option_b": "52",
        "option_c": "56",
        "option_d": "64",
        "correct_option": "C",
        "explanation": "(15 - 13)(15 + 13) = 2 × 28 = 56."
      },
      {
        "id": "grpd-5",
        "section": "General Science",
        "question_text": "Newton’s First Law of Motion is also known as the Law of:",
        "option_a": "Momentum",
        "option_b": "Inertia",
        "option_c": "Gravitation",
        "option_d": "Action-Reaction",
        "correct_option": "B",
        "explanation": "Newton's First Law defines inertia—the tendency of a body to resist changes in motion."
      },
      {
        "id": "grpd-6",
        "section": "Reasoning",
        "question_text": "Find the missing term: B, E, H, K, N, ?",
        "option_a": "P",
        "option_b": "Q",
        "option_c": "R",
        "option_d": "S",
        "correct_option": "B",
        "explanation": "Positions +3 each step: 2(B), 5(E), 8(H), 11(K), 14(N), 17(Q)."
      },
      {
        "id": "grpd-7",
        "section": "General Awareness",
        "question_text": "Which planet is known as the 'Red Planet'?",
        "option_a": "Venus",
        "option_b": "Mars",
        "option_c": "Jupiter",
        "option_d": "Saturn",
        "correct_option": "B",
        "explanation": "Mars appears reddish due to iron oxide on its surface."
      },
      {
        "id": "grpd-8",
        "section": "Mathematics",
        "question_text": "The perimeter of a square is 48 cm. What is its area?",
        "option_a": "120 cm²",
        "option_b": "132 cm²",
        "option_c": "144 cm²",
        "option_d": "169 cm²",
        "correct_option": "C",
        "explanation": "Side = 48/4 = 12 cm => Area = 12² = 144 cm²."
      }
    ]
  },
  {
    "id": "rrb-alp-cbt",
    "category": "Railways",
    "exam_code": "RRB ALP",
    "title": "RRB ALP (Assistant Loco Pilot CBT-1)",
    "mode": "CBT",
    "total_questions": 75,
    "duration_minutes": 60,
    "positive_marks": 1,
    "negative_marks": 0.33,
    "negative_rule_label": "-0.33 (1/3rd) per wrong",
    "marking_summary": "+1 Correct • -0.33 Wrong • 75 Marks",
    "guidelines": "RRB ALP CBT-1 (60 Mins, 75 Qs): Mathematics (20), Reasoning (25), General Science (20), General Awareness (10). 1/3rd negative marking.",
    "questions": [
      {
        "id": "alp-1",
        "section": "General Science",
        "question_text": "According to Ohm’s Law, if Voltage is 12 V and Resistance is 4 Ω, what is the Electric Current?",
        "option_a": "2 A",
        "option_b": "3 A",
        "option_c": "4 A",
        "option_d": "48 A",
        "correct_option": "B",
        "explanation": "I = V / R = 12 / 4 = 3 Amperes."
      },
      {
        "id": "alp-2",
        "section": "General Science",
        "question_text": "Which mirror is used as a rear-view mirror in vehicles to provide a wider field of view?",
        "option_a": "Plane mirror",
        "option_b": "Concave mirror",
        "option_c": "Convex mirror",
        "option_d": "Parabolic mirror",
        "correct_option": "C",
        "explanation": "A convex mirror always produces a virtual, erect, diminished image with a wide field of view."
      },
      {
        "id": "alp-3",
        "section": "General Science",
        "question_text": "What is the SI unit of Power?",
        "option_a": "Joule",
        "option_b": "Newton",
        "option_c": "Watt",
        "option_d": "Pascal",
        "correct_option": "C",
        "explanation": "Power = Work / Time, measured in Watts (1 W = 1 J/s)."
      },
      {
        "id": "alp-4",
        "section": "Mathematics",
        "question_text": "Find the value of sin²(30°) + cos²(30°):",
        "option_a": "0",
        "option_b": "0.5",
        "option_c": "1",
        "option_d": "2",
        "correct_option": "C",
        "explanation": "By the Pythagorean trigonometric identity, sin²θ + cos²θ = 1 for any angle θ."
      },
      {
        "id": "alp-5",
        "section": "Reasoning",
        "question_text": "A man walks 4 km North and then turns right and walks 3 km East. How far is he from the starting point?",
        "option_a": "5 km",
        "option_b": "6 km",
        "option_c": "7 km",
        "option_d": "4 km",
        "correct_option": "A",
        "explanation": "By Pythagoras theorem: √(4² + 3²) = √25 = 5 km."
      },
      {
        "id": "alp-6",
        "section": "General Science",
        "question_text": "What is the atomic number of Carbon?",
        "option_a": "4",
        "option_b": "6",
        "option_c": "8",
        "option_d": "12",
        "correct_option": "B",
        "explanation": "Carbon has 6 protons in its nucleus, so its atomic number is 6."
      },
      {
        "id": "alp-7",
        "section": "General Awareness",
        "question_text": "Where is Chittaranjan Locomotive Works (CLW) situated?",
        "option_a": "Varanasi",
        "option_b": "West Bengal",
        "option_c": "Tamil Nadu",
        "option_d": "Punjab",
        "correct_option": "B",
        "explanation": "Chittaranjan Locomotive Works is an electric locomotive manufacturer in West Bengal."
      },
      {
        "id": "alp-8",
        "section": "Mathematics",
        "question_text": "If 3x - 7 = 14, then x equals:",
        "option_a": "5",
        "option_b": "6",
        "option_c": "7",
        "option_d": "8",
        "correct_option": "C",
        "explanation": "3x = 21 => x = 7."
      }
    ]
  },
  {
    "id": "ibps-po-clerk-cbt",
    "category": "Banking",
    "exam_code": "IBPS PO/Clerk",
    "title": "IBPS PO / Clerk (Prelims CBT)",
    "mode": "CBT",
    "total_questions": 100,
    "duration_minutes": 60,
    "positive_marks": 1,
    "negative_marks": 0.25,
    "negative_rule_label": "-0.25 (1/4th) per wrong",
    "marking_summary": "+1 Correct • -0.25 Wrong • 100 Marks",
    "guidelines": "IBPS Prelims CBT: English Language (30), Quantitative Aptitude (35), Reasoning Ability (35). Sectional timing applies in real exam; 0.25 negative marking.",
    "questions": [
      {
        "id": "ibps-1",
        "section": "Quantitative Aptitude",
        "question_text": "Find the missing number in the series: 12, 24, 72, 288, ?",
        "option_a": "1152",
        "option_b": "1440",
        "option_c": "1240",
        "option_d": "1520",
        "correct_option": "B",
        "explanation": "Pattern is ×2, ×3, ×4, ×5 => 288 × 5 = 1440."
      },
      {
        "id": "ibps-2",
        "section": "Quantitative Aptitude",
        "question_text": "What is the compound interest on ₹10,000 at 10% per annum for 2 years compounded annually?",
        "option_a": "₹2,000",
        "option_b": "₹2,100",
        "option_c": "₹2,200",
        "option_d": "₹1,900",
        "correct_option": "B",
        "explanation": "Amount = 10000 × (1.1)² = 12,100 => CI = ₹2,100."
      },
      {
        "id": "ibps-3",
        "section": "Reasoning Ability",
        "question_text": "Statements: All pens are books. Some books are tables. Conclusion I: Some tables are books. Conclusion II: All pens are tables.",
        "option_a": "Only I follows",
        "option_b": "Only II follows",
        "option_c": "Both I and II follow",
        "option_d": "Neither follows",
        "correct_option": "A",
        "explanation": "'Some books are tables' directly implies 'Some tables are books'; no definite link exists between pens and tables."
      },
      {
        "id": "ibps-4",
        "section": "English Language",
        "question_text": "Spot the grammatically correct sentence:",
        "option_a": "Each of the players have a jersey.",
        "option_b": "Each of the players has a jersey.",
        "option_c": "Each of the player have a jersey.",
        "option_d": "Each of players are having jersey.",
        "correct_option": "B",
        "explanation": "'Each of + plural noun' always takes a singular verb ('has')."
      },
      {
        "id": "ibps-5",
        "section": "Banking & Quant",
        "question_text": "In Banking terminology, what does 'IFSC' stand for?",
        "option_a": "Indian Fund Settlement Code",
        "option_b": "Indian Financial System Code",
        "option_c": "International Finance Service Code",
        "option_d": "Indian Fiscal System Code",
        "correct_option": "B",
        "explanation": "IFSC is an 11-character alphanumeric Indian Financial System Code used for NEFT/RTGS/IMPS."
      },
      {
        "id": "ibps-6",
        "section": "Quantitative Aptitude",
        "question_text": "Solve: 35% of 200 + 45% of 400 = ?",
        "option_a": "240",
        "option_b": "250",
        "option_c": "260",
        "option_d": "270",
        "correct_option": "B",
        "explanation": "70 + 180 = 250."
      },
      {
        "id": "ibps-7",
        "section": "Reasoning Ability",
        "question_text": "In a row of 30 people, Priya is 10th from the left. What is her position from the right end?",
        "option_a": "20th",
        "option_b": "21st",
        "option_c": "19th",
        "option_d": "22nd",
        "correct_option": "B",
        "explanation": "Position from right = Total - Left + 1 = 30 - 10 + 1 = 21st."
      },
      {
        "id": "ibps-8",
        "section": "English Language",
        "question_text": "Choose the word closest in meaning to 'PRUDENT':",
        "option_a": "Careless",
        "option_b": "Wise & cautious",
        "option_c": "Arrogant",
        "option_d": "Stubborn",
        "correct_option": "B",
        "explanation": "Prudent means showing care, wisdom, and foresight."
      }
    ]
  },
  {
    "id": "sbi-po-clerk-cbt",
    "category": "Banking",
    "exam_code": "SBI PO/Clerk",
    "title": "SBI PO / Clerk (Prelims CBT)",
    "mode": "CBT",
    "total_questions": 100,
    "duration_minutes": 60,
    "positive_marks": 1,
    "negative_marks": 0.25,
    "negative_rule_label": "-0.25 (1/4th) per wrong",
    "marking_summary": "+1 Correct • -0.25 Wrong • 100 Marks",
    "guidelines": "State Bank of India Prelims CBT: English Language (30), Quantitative Aptitude (35), Reasoning Ability (35). 1/4th negative marking.",
    "questions": [
      {
        "id": "sbi-1",
        "section": "Quantitative Aptitude",
        "question_text": "What should come in place of (?) in the number series: 5, 11, 23, 47, 95, ?",
        "option_a": "189",
        "option_b": "191",
        "option_c": "193",
        "option_d": "195",
        "correct_option": "B",
        "explanation": "Each term is (previous × 2) + 1 => 95 × 2 + 1 = 191."
      },
      {
        "id": "sbi-2",
        "section": "Banking Awareness",
        "question_text": "State Bank of India (SBI) was established on 1 July 1955 by nationalizing which bank?",
        "option_a": "Bank of Hindustan",
        "option_b": "Imperial Bank of India",
        "option_c": "Allahabad Bank",
        "option_d": "Punjab National Bank",
        "correct_option": "B",
        "explanation": "The Imperial Bank of India was nationalized in 1955 to form the State Bank of India."
      },
      {
        "id": "sbi-3",
        "section": "Reasoning Ability",
        "question_text": "If P > Q, R < Q, and S > P, who is the greatest among P, Q, R, and S?",
        "option_a": "P",
        "option_b": "Q",
        "option_c": "R",
        "option_d": "S",
        "correct_option": "D",
        "explanation": "Order from greatest to smallest: S > P > Q > R."
      },
      {
        "id": "sbi-4",
        "section": "English Language",
        "question_text": "Fill in the blank: The committee has ___ its final report to the board.",
        "option_a": "submit",
        "option_b": "submitted",
        "option_c": "submitting",
        "option_d": "submits",
        "correct_option": "B",
        "explanation": "Present perfect tense uses 'has + past participle (submitted)'."
      },
      {
        "id": "sbi-5",
        "section": "Quantitative Aptitude",
        "question_text": "A boat’s speed in still water is 12 km/h and the stream speed is 3 km/h. How long will it take to travel 45 km downstream?",
        "option_a": "2.5 hours",
        "option_b": "3 hours",
        "option_c": "3.5 hours",
        "option_d": "4 hours",
        "correct_option": "B",
        "explanation": "Downstream speed = 12 + 3 = 15 km/h => Time = 45 / 15 = 3 hours."
      },
      {
        "id": "sbi-6",
        "section": "Banking Awareness",
        "question_text": "What does 'KYC' stand for in banking norms?",
        "option_a": "Keep Your Cash",
        "option_b": "Know Your Customer",
        "option_c": "Key Yield Credit",
        "option_d": "Know Your Credit",
        "correct_option": "B",
        "explanation": "KYC stands for Know Your Customer, mandatory for customer identity verification."
      },
      {
        "id": "sbi-7",
        "section": "Quantitative Aptitude",
        "question_text": "Solve for x: x² - 9x + 20 = 0 (positive roots):",
        "option_a": "3 and 6",
        "option_b": "4 and 5",
        "option_c": "2 and 10",
        "option_d": "1 and 20",
        "correct_option": "B",
        "explanation": "(x - 4)(x - 5) = 0 => x = 4, 5."
      },
      {
        "id": "sbi-8",
        "section": "English Language",
        "question_text": "Choose the antonym of 'MITIGATE':",
        "option_a": "Alleviate",
        "option_b": "Aggravate",
        "option_c": "Reduce",
        "option_d": "Soften",
        "correct_option": "B",
        "explanation": "Mitigate means to lessen severity; aggravate means to make worse."
      }
    ]
  },
  {
    "id": "dsssb-cbt",
    "category": "Other CBT",
    "exam_code": "DSSSB",
    "title": "DSSSB (LDC / PRT / TGT / Patwari CBT)",
    "mode": "CBT",
    "total_questions": 200,
    "duration_minutes": 120,
    "positive_marks": 1,
    "negative_marks": 0.25,
    "negative_rule_label": "-0.25 (1/4th) per wrong",
    "marking_summary": "+1 Correct • -0.25 Wrong • 200 Marks",
    "guidelines": "Delhi Subordinate Services Selection Board CBT covering GA, Reasoning, Arithmetic, Hindi, English & Subject Section.",
    "questions": [
      {
        "id": "dsssb-1",
        "section": "Hindi Language",
        "question_text": "'विद्यालय' शब्द का सही संधि-विच्छेद क्या है?",
        "option_a": "विद्य + आलय",
        "option_b": "विद्या + आलय",
        "option_c": "विद्या + लय",
        "option_d": "विद + आलय",
        "correct_option": "B",
        "explanation": "विद्या + आलय = विद्यालय (दीर्घ स्वर संधि)।"
      },
      {
        "id": "dsssb-2",
        "section": "General Awareness",
        "question_text": "Which Constitutional Amendment granted National Capital Territory (NCT) status with a Legislative Assembly to Delhi?",
        "option_a": "65th Amendment",
        "option_b": "69th Amendment",
        "option_c": "71st Amendment",
        "option_d": "74th Amendment",
        "correct_option": "B",
        "explanation": "The 69th Constitutional Amendment Act, 1991 added Articles 239AA and 239AB."
      },
      {
        "id": "dsssb-3",
        "section": "Computer Awareness",
        "question_text": "In Computer Networks, what does 'HTTP' stand for?",
        "option_a": "HyperText Transmission Program",
        "option_b": "HyperText Transfer Protocol",
        "option_c": "High Transfer Text Process",
        "option_d": "Hyperlink Terminal Path",
        "correct_option": "B",
        "explanation": "HTTP stands for HyperText Transfer Protocol."
      },
      {
        "id": "dsssb-4",
        "section": "Arithmetical Ability",
        "question_text": "What is 15% of 400 + 25% of 200?",
        "option_a": "100",
        "option_b": "110",
        "option_c": "120",
        "option_d": "130",
        "correct_option": "B",
        "explanation": "60 + 50 = 110."
      },
      {
        "id": "dsssb-5",
        "section": "English Language",
        "question_text": "Choose the correctly spelt word:",
        "option_a": "Accomodation",
        "option_b": "Acommodation",
        "option_c": "Accommodation",
        "option_d": "Accommadation",
        "correct_option": "C",
        "explanation": "'Accommodation' has double 'c' and double 'm'."
      },
      {
        "id": "dsssb-6",
        "section": "Reasoning",
        "question_text": "Which figure does NOT belong to the group?",
        "option_a": "Triangle",
        "option_b": "Square",
        "option_c": "Circle",
        "option_d": "Cube",
        "correct_option": "D",
        "explanation": "Triangle, Square, and Circle are 2D shapes; Cube is a 3D solid."
      }
    ]
  }
];

export const OMR_EXAMS = [
  {
    "id": "upsc-cse-pre",
    "category": "UPSC OMR",
    "exam_code": "UPSC CSE",
    "title": "UPSC Civil Services Prelims (IAS, IPS, IFS)",
    "mode": "OMR BASED",
    "total_questions": 100,
    "duration_minutes": 120,
    "positive_marks": 2,
    "negative_marks": 0.66,
    "negative_rule_label": "-0.66 (1/3rd) per wrong",
    "marking_summary": "+2 Correct • -0.66 (1/3rd) Wrong • 200 Marks",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "UPSC CSE GS Paper-I OMR Examination. 100 Objective Questions, 200 Marks, 2 Hours, 1/3rd negative marking. Use Black Ballpoint Pen only.",
    "questions": [
      {
        "sec": "Indian Polity",
        "q": "Who has the final authority to decide whether a Bill introduced in Parliament is a Money Bill or not?",
        "o": [
          "President of India",
          "Union Finance Minister",
          "Speaker of the Lok Sabha",
          "Chairman of the Rajya Sabha"
        ],
        "a": "C",
        "exp": "Under Article 110(3), the Speaker of the Lok Sabha has final authority to certify a Money Bill."
      },
      {
        "sec": "Environment",
        "q": "The 'Ramsar Convention' is an intergovernmental treaty dedicated to the conservation and wise use of:",
        "o": [
          "Tropical Rainforests",
          "Wetlands of International Importance",
          "Migratory Marine Mammals",
          "Stratospheric Ozone"
        ],
        "a": "B",
        "exp": "Signed in Ramsar, Iran in 1971, it provides the framework for wetland conservation."
      },
      {
        "sec": "Indian Economy",
        "q": "When the Reserve Bank of India (RBI) raises the Repo Rate, its primary impact on the economy is:",
        "o": [
          "Increase in market liquidity",
          "Costlier bank borrowing and contraction of liquidity",
          "Immediate rise in inflation",
          "Reduction of Cash Reserve Ratio to zero"
        ],
        "a": "B",
        "exp": "Higher Repo Rate raises commercial banks' borrowing cost from RBI, curbing excess money supply."
      },
      {
        "sec": "Modern History",
        "q": "The Ilbert Bill Controversy (1883) during Lord Ripon's Viceroyalty was associated with:",
        "o": [
          "Reducing upper age limit for ICS",
          "Empowering Indian magistrates to try European British subjects",
          "Partition of Bengal",
          "Vernacular press censorship"
        ],
        "a": "B",
        "exp": "The Ilbert Bill sought to abolish judicial racial disqualification against Indian judges."
      },
      {
        "sec": "Geography",
        "q": "Which of the following water channels separates the Andaman Islands from the Nicobar Islands?",
        "o": [
          "Eight Degree Channel",
          "Nine Degree Channel",
          "Ten Degree Channel",
          "Duncan Passage"
        ],
        "a": "C",
        "exp": "The Ten Degree Channel (10°N) separates Little Andaman from Car Nicobar."
      },
      {
        "sec": "Indian Polity",
        "q": "Which Constitutional Amendment Act lowered the voting age in India from 21 years to 18 years?",
        "o": [
          "42nd Amendment Act",
          "44th Amendment Act",
          "61st Amendment Act",
          "73rd Amendment Act"
        ],
        "a": "C",
        "exp": "The 61st Amendment Act (1988) amended Article 326 to reduce voting age to 18."
      },
      {
        "sec": "Ancient History",
        "q": "The 'Aihole Inscription' composed by court poet Ravikirti eulogizes which Chalukya ruler?",
        "o": [
          "Pulakeshin I",
          "Pulakeshin II",
          "Vikramaditya II",
          "Kirtivarman I"
        ],
        "a": "B",
        "exp": "Ravikirti's Aihole Prashasti describes Pulakeshin II's victory over Harshavardhana."
      },
      {
        "sec": "Science & Tech",
        "q": "In the context of Indian space exploration, what is the primary objective of the 'Aditya-L1' mission?",
        "o": [
          "Soft landing on Lunar South Pole",
          "Studying the Sun from the Sun-Earth Lagrange Point L1",
          "Mapping Venusian atmosphere",
          "Asteroid sample return"
        ],
        "a": "B",
        "exp": "Aditya-L1 is India's first solar observatory stationed in a halo orbit around L1."
      }
    ]
  },
  {
    "id": "upsc-nda-na",
    "category": "UPSC OMR",
    "exam_code": "NDA & NA",
    "title": "NDA & NA Examination (UPSC OMR)",
    "mode": "OMR BASED",
    "total_questions": 150,
    "duration_minutes": 150,
    "positive_marks": 4,
    "negative_marks": 1.33,
    "negative_rule_label": "-1.33 (1/3rd) per wrong",
    "marking_summary": "+4 Correct • -1.33 Wrong (GAT Paper) • 600 Marks",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "UPSC NDA & NA OMR Exam: Paper-I Mathematics (120 Qs, 300 Marks) & Paper-II General Ability Test — GAT (150 Qs, 600 Marks). 1/3rd negative marking.",
    "questions": [
      {
        "sec": "Physics",
        "q": "Which law states that the pressure of a given mass of an ideal gas is inversely proportional to its volume at constant temperature?",
        "o": [
          "Charles's Law",
          "Boyle's Law",
          "Avogadro's Law",
          "Gay-Lussac's Law"
        ],
        "a": "B",
        "exp": "Boyle's Law states P ∝ 1/V (or PV = constant) at constant temperature."
      },
      {
        "sec": "Mathematics",
        "q": "What is the derivative of sin(x) with respect to x?",
        "o": [
          "-cos(x)",
          "cos(x)",
          "tan(x)",
          "-sin(x)"
        ],
        "a": "B",
        "exp": "d/dx [sin(x)] = cos(x)."
      },
      {
        "sec": "Chemistry",
        "q": "Which acid is naturally present in ant stings and nettle leaves?",
        "o": [
          "Acetic Acid",
          "Citric Acid",
          "Methanoic (Formic) Acid",
          "Tartaric Acid"
        ],
        "a": "C",
        "exp": "Ant stings inject methanoic (formic) acid, HCOOH."
      },
      {
        "sec": "Defence GK",
        "q": "Where is the National Defence Academy (NDA) campus situated?",
        "o": [
          "Dehradun",
          "Khadakwasla (Pune)",
          "Ezhimala",
          "Dundigal"
        ],
        "a": "B",
        "exp": "The tri-services National Defence Academy is located at Khadakwasla, Pune."
      },
      {
        "sec": "English",
        "q": "Choose the antonym of the word 'VALIANT':",
        "o": [
          "Brave",
          "Courageous",
          "Cowardly",
          "Heroic"
        ],
        "a": "C",
        "exp": "Valiant means brave and determined; its antonym is cowardly."
      },
      {
        "sec": "Geography",
        "q": "Which ocean current is a cold current flowing along the western coast of South America?",
        "o": [
          "Gulf Stream",
          "Kuroshio Current",
          "Humboldt (Peru) Current",
          "Agulhas Current"
        ],
        "a": "C",
        "exp": "The Humboldt (Peru) Current is a cold ocean current off Chile and Peru."
      },
      {
        "sec": "Physics",
        "q": "The phenomenon responsible for the blue colour of the clear daytime sky is:",
        "o": [
          "Dispersion",
          "Total Internal Reflection",
          "Rayleigh Scattering",
          "Diffraction"
        ],
        "a": "C",
        "exp": "Shorter blue wavelengths scatter much more strongly by atmospheric molecules (Rayleigh scattering)."
      },
      {
        "sec": "Mathematics",
        "q": "What is the value of log₁₀(1000)?",
        "o": [
          "2",
          "3",
          "4",
          "10"
        ],
        "a": "B",
        "exp": "Since 10³ = 1000, log₁₀(1000) = 3."
      }
    ]
  },
  {
    "id": "upsc-cds",
    "category": "UPSC OMR",
    "exam_code": "UPSC CDS",
    "title": "CDS Examination (IMA / INA / AFA / OTA)",
    "mode": "OMR BASED",
    "total_questions": 120,
    "duration_minutes": 120,
    "positive_marks": 0.83,
    "negative_marks": 0.27,
    "negative_rule_label": "-1/3rd negative marking",
    "marking_summary": "120 Qs • 100 Marks (GK/English) • -1/3rd Wrong",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "UPSC Combined Defence Services OMR Exam. English (120 Qs), General Knowledge (120 Qs), Elementary Maths (100 Qs for IMA/INA/AFA). 1/3rd negative marking.",
    "questions": [
      {
        "sec": "General Knowledge",
        "q": "The 'Kargil Vijay Diwas' is observed in India every year on:",
        "o": [
          "15 January",
          "26 July",
          "4 December",
          "16 December"
        ],
        "a": "B",
        "exp": "26 July commemorates India's victory in Operation Vijay (1999)."
      },
      {
        "sec": "Polity",
        "q": "Under which Article of the Indian Constitution can the President proclaim a National Emergency?",
        "o": [
          "Article 352",
          "Article 356",
          "Article 360",
          "Article 368"
        ],
        "a": "A",
        "exp": "Article 352 empowers the President to proclaim National Emergency on grounds of war, external aggression, or armed rebellion."
      },
      {
        "sec": "History",
        "q": "Who among the following led the Revolt of 1857 in Kanpur?",
        "o": [
          "Begum Hazrat Mahal",
          "Kunwar Singh",
          "Nana Saheb",
          "Rani Lakshmibai"
        ],
        "a": "C",
        "exp": "Nana Saheb (assisted by Tantia Tope) led the 1857 uprising in Kanpur."
      },
      {
        "sec": "Geography",
        "q": "Which mountain pass connects Srinagar with Leh in Ladakh?",
        "o": [
          "Nathu La",
          "Zoji La",
          "Shipki La",
          "Bomdi La"
        ],
        "a": "B",
        "exp": "Zoji La is a high mountain pass in the Himalayas linking Kashmir Valley to Dras and Leh."
      },
      {
        "sec": "Science",
        "q": "Which instrument is used to measure atmospheric pressure?",
        "o": [
          "Hygrometer",
          "Barometer",
          "Anemometer",
          "Lactometer"
        ],
        "a": "B",
        "exp": "A barometer measures atmospheric pressure."
      },
      {
        "sec": "English",
        "q": "Identify the correct passive voice: 'The commander issued the orders.'",
        "o": [
          "The orders are issued by the commander.",
          "The orders were issued by the commander.",
          "The orders had been issued by the commander.",
          "The orders were being issued by the commander."
        ],
        "a": "B",
        "exp": "Simple past active ('issued') converts to 'were + past participle (were issued)'."
      },
      {
        "sec": "Mathematics",
        "q": "If the angles of a triangle are in the ratio 2 : 3 : 4, what is the largest angle?",
        "o": [
          "60°",
          "75°",
          "80°",
          "90°"
        ],
        "a": "C",
        "exp": "2x + 3x + 4x = 180° => 9x = 180° => x = 20° => Largest = 4 × 20° = 80°."
      },
      {
        "sec": "Defence GK",
        "q": "Indian Military Academy (IMA) is located in which city?",
        "o": [
          "Pune",
          "Dehradun",
          "Chennai",
          "Gaya"
        ],
        "a": "B",
        "exp": "IMA is located in Dehradun, Uttarakhand."
      }
    ]
  },
  {
    "id": "upsc-capf-ac",
    "category": "UPSC OMR",
    "exam_code": "CAPF AC",
    "title": "CAPF Assistant Commandant (Paper-I OMR)",
    "mode": "OMR BASED",
    "total_questions": 125,
    "duration_minutes": 120,
    "positive_marks": 2,
    "negative_marks": 0.66,
    "negative_rule_label": "-0.66 (1/3rd) per wrong",
    "marking_summary": "+2 Correct • -0.66 Wrong • 250 Marks",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "UPSC CAPF (AC) Paper-I OMR: General Ability & Intelligence (125 Qs, 250 Marks, 2 Hours) for BSF, CRPF, CISF, ITBP & SSB. 1/3rd negative marking.",
    "questions": [
      {
        "sec": "Internal Security",
        "q": "Which Central Armed Police Force (CAPF) is primarily tasked with guarding the Indo-Nepal and Indo-Bhutan borders?",
        "o": [
          "BSF",
          "ITBP",
          "SSB (Sashastra Seema Bal)",
          "CISF"
        ],
        "a": "C",
        "exp": "Sashastra Seema Bal (SSB) guards India's borders with Nepal and Bhutan."
      },
      {
        "sec": "Polity",
        "q": "The Anti-Defection Law is contained in which Schedule of the Indian Constitution?",
        "o": [
          "Eighth Schedule",
          "Ninth Schedule",
          "Tenth Schedule",
          "Eleventh Schedule"
        ],
        "a": "C",
        "exp": "The Tenth Schedule was inserted by the 52nd Amendment Act (1985)."
      },
      {
        "sec": "General Science",
        "q": "Which gas is mainly responsible for acid rain when dissolved in atmospheric water?",
        "o": [
          "Methane & Argon",
          "Sulphur Dioxide & Nitrogen Oxides",
          "Helium & Neon",
          "Hydrogen & Oxygen"
        ],
        "a": "B",
        "exp": "SO₂ and NOₓ react with atmospheric moisture to form sulphuric and nitric acids."
      },
      {
        "sec": "History",
        "q": "The 'Poona Pact' (1932) was signed between Mahatma Gandhi and:",
        "o": [
          "Muhammad Ali Jinnah",
          "Dr. B. R. Ambedkar",
          "Lord Irwin",
          "Subhas Chandra Bose"
        ],
        "a": "B",
        "exp": "Signed in Yerwada Jail (1932), replacing separate electorates for depressed classes with reserved seats."
      },
      {
        "sec": "Geography",
        "q": "Which Indian state has the longest coastline?",
        "o": [
          "Maharashtra",
          "Andhra Pradesh",
          "Gujarat",
          "Tamil Nadu"
        ],
        "a": "C",
        "exp": "Gujarat has India's longest coastline (~1,600 km)."
      },
      {
        "sec": "Reasoning",
        "q": "If a clock shows 4:00, what is the acute/obtuse angle between the hour and minute hands?",
        "o": [
          "90°",
          "110°",
          "120°",
          "150°"
        ],
        "a": "C",
        "exp": "Each hour represents 30°; 4 × 30° = 120°."
      },
      {
        "sec": "Economy",
        "q": "Which body publishes the Consumer Price Index (CPI - Combined) for retail inflation in India?",
        "o": [
          "RBI",
          "NSO (MoSPI)",
          "SEBI",
          "NITI Aayog"
        ],
        "a": "B",
        "exp": "The National Statistical Office (NSO) under MoSPI releases CPI (Rural, Urban, Combined)."
      },
      {
        "sec": "General Science",
        "q": "Which blood cells are primarily responsible for fighting infections in the human body?",
        "o": [
          "Red Blood Cells",
          "White Blood Cells (Leukocytes)",
          "Platelets",
          "Plasma proteins"
        ],
        "a": "B",
        "exp": "White Blood Cells (WBCs) form the core of the body's immune defence."
      }
    ]
  },
  {
    "id": "upsc-ifos-pre",
    "category": "UPSC OMR",
    "exam_code": "UPSC IFoS",
    "title": "Indian Forest Service (IFoS) Prelims OMR",
    "mode": "OMR BASED",
    "total_questions": 100,
    "duration_minutes": 120,
    "positive_marks": 2,
    "negative_marks": 0.66,
    "negative_rule_label": "-0.66 (1/3rd) per wrong",
    "marking_summary": "+2 Correct • -0.66 Wrong • Common UPSC Pre OMR",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "Indian Forest Service (IFoS) shares the common UPSC Preliminary OMR Screening Exam (GS-I + CSAT) with higher cut-off focus on Environment, Ecology & Biodiversity.",
    "questions": [
      {
        "sec": "Forestry & Ecology",
        "q": "Which National Park in India is the only known natural habitat of the critically endangered Hangul (Kashmir Stag)?",
        "o": [
          "Jim Corbett National Park",
          "Dachigam National Park",
          "Kaziranga National Park",
          "Silent Valley National Park"
        ],
        "a": "B",
        "exp": "Dachigam National Park in Jammu & Kashmir is the prime habitat of the Kashmir Stag."
      },
      {
        "sec": "Environment Laws",
        "q": "The Wildlife (Protection) Act in India was enacted in which year?",
        "o": [
          "1972",
          "1980",
          "1986",
          "2002"
        ],
        "a": "A",
        "exp": "The Wildlife (Protection) Act was enacted in 1972 to protect wild animals, birds, and plants."
      },
      {
        "sec": "Biodiversity",
        "q": "Which of the following is India's first Biosphere Reserve established in 1986?",
        "o": [
          "Nanda Devi",
          "Sundarbans",
          "Nilgiri Biosphere Reserve",
          "Gulf of Mannar"
        ],
        "a": "C",
        "exp": "The Nilgiri Biosphere Reserve (Western Ghats) was India's first biosphere reserve (1986)."
      },
      {
        "sec": "Forestry",
        "q": "The 'India State of Forest Report (ISFR)' is published biennially by:",
        "o": [
          "NITI Aayog",
          "Forest Survey of India (FSI), Dehradun",
          "Zoological Survey of India",
          "Bombay Natural History Society"
        ],
        "a": "B",
        "exp": "Forest Survey of India (FSI), headquartered in Dehradun, publishes ISFR every two years."
      },
      {
        "sec": "Climate Change",
        "q": "The 'Montreal Protocol' (1987) was signed to phase out substances responsible for:",
        "o": [
          "Desertification",
          "Ozone Layer Depletion",
          "Marine Oil Spills",
          "Acid Rain"
        ],
        "a": "B",
        "exp": "Montreal Protocol phases out chlorofluorocarbons (CFCs) and other ozone-depleting substances."
      },
      {
        "sec": "Geography",
        "q": "Mangrove forests in India are most extensively spread in which delta?",
        "o": [
          "Godavari Delta",
          "Mahanadi Delta",
          "Sundarbans (Ganga-Brahmaputra Delta)",
          "Kaveri Delta"
        ],
        "a": "C",
        "exp": "Sundarbans in West Bengal forms the largest single block of tidal halophytic mangrove forest in the world."
      },
      {
        "sec": "Ecology",
        "q": "Project Tiger was launched by the Government of India in 1973 from which National Park?",
        "o": [
          "Ranthambore",
          "Jim Corbett National Park",
          "Kanha",
          "Bandipur"
        ],
        "a": "B",
        "exp": "Project Tiger was inaugurated on 1 April 1973 at Jim Corbett National Park, Uttarakhand."
      },
      {
        "sec": "Polity & Env",
        "q": "Which Article of the Indian Constitution directs the State to protect and improve the environment and safeguard forests and wildlife?",
        "o": [
          "Article 44",
          "Article 48A",
          "Article 50",
          "Article 51"
        ],
        "a": "B",
        "exp": "Article 48A (added by the 42nd Amendment, 1976) mandates environmental and wildlife protection."
      }
    ]
  },
  {
    "id": "upsc-ese-pre",
    "category": "UPSC OMR",
    "exam_code": "UPSC ESE",
    "title": "Engineering Services (ESE) Prelims OMR",
    "mode": "OMR BASED",
    "total_questions": 100,
    "duration_minutes": 120,
    "positive_marks": 2,
    "negative_marks": 0.66,
    "negative_rule_label": "-0.66 (1/3rd) per wrong",
    "marking_summary": "+2 Correct • -0.66 Wrong • Paper-I (200 Marks)",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "UPSC ESE (IES) Stage-I OMR Paper-I: General Studies & Engineering Aptitude (100 Qs, 200 Marks, 2 Hours). 1/3rd negative marking.",
    "questions": [
      {
        "sec": "Project Management",
        "q": "In Project Management (CPM/PERT), the Critical Path represents:",
        "o": [
          "The shortest path through the network",
          "The longest duration path determining minimum project completion time",
          "Activities with maximum free float",
          "The cheapest sequence of tasks"
        ],
        "a": "B",
        "exp": "The Critical Path is the longest path with zero slack/float, defining the shortest possible project duration."
      },
      {
        "sec": "Engineering Ethics",
        "q": "In professional engineering ethics, 'Whistleblowing' is considered ethically justified primarily when:",
        "o": [
          "An employee wants a salary hike",
          "Serious public safety or environmental harm is being concealed",
          "A competitor releases a cheaper product",
          "A project deadline is extended"
        ],
        "a": "B",
        "exp": "Engineering codes hold public safety, health, and welfare paramount."
      },
      {
        "sec": "ICT & Computing",
        "q": "In the OSI Network Model, which layer is responsible for logical addressing (IP) and routing?",
        "o": [
          "Data Link Layer",
          "Network Layer",
          "Transport Layer",
          "Session Layer"
        ],
        "a": "B",
        "exp": "Layer 3 (Network Layer) handles IP addressing and packet routing."
      },
      {
        "sec": "Material Science",
        "q": "Which property enables a metal to be drawn into thin wires without fracturing?",
        "o": [
          "Brittleness",
          "Hardness",
          "Ductility",
          "Stiffness"
        ],
        "a": "C",
        "exp": "Ductility is the capacity of a material to undergo tensile plastic deformation (drawing into wires)."
      },
      {
        "sec": "Quality Standards",
        "q": "The ISO 9001 standard is internationally recognized for:",
        "o": [
          "Environmental Management",
          "Quality Management Systems (QMS)",
          "Information Security",
          "Food Safety"
        ],
        "a": "B",
        "exp": "ISO 9001 specifies requirements for a Quality Management System."
      },
      {
        "sec": "Energy & Environment",
        "q": "Which renewable energy device directly converts sunlight into electrical energy via the photovoltaic effect?",
        "o": [
          "Solar Thermal Collector",
          "Solar Photovoltaic (PV) Cell",
          "Geothermal Turbine",
          "Biogas Digester"
        ],
        "a": "B",
        "exp": "Photovoltaic cells convert photons directly into DC electricity."
      },
      {
        "sec": "Engineering Maths",
        "q": "For a 2×2 identity matrix I, what is the value of its determinant |I|?",
        "o": [
          "0",
          "1",
          "2",
          "-1"
        ],
        "a": "B",
        "exp": "The determinant of any n×n identity matrix is always 1."
      },
      {
        "sec": "Design & Safety",
        "q": "Factor of Safety (FoS) for ductile materials is generally defined as the ratio of:",
        "o": [
          "Working Stress to Yield Stress",
          "Yield Stress to Allowable Working Stress",
          "Strain to Stress",
          "Ultimate Load to Zero Load"
        ],
        "a": "B",
        "exp": "FoS = Yield Strength / Working (Allowable) Stress (> 1 for safe design)."
      }
    ]
  },
  {
    "id": "upsc-geoscientist",
    "category": "UPSC OMR",
    "exam_code": "Geo-Scientist",
    "title": "Combined Geo-Scientist Prelims (Paper-I)",
    "mode": "OMR BASED",
    "total_questions": 100,
    "duration_minutes": 120,
    "positive_marks": 1,
    "negative_marks": 0.33,
    "negative_rule_label": "-0.33 (1/3rd) per wrong",
    "marking_summary": "+1 Correct • -0.33 Wrong • 100 Marks (GS Paper-I)",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "UPSC Combined Geo-Scientist Preliminary Stage-I Paper-I: General Studies (100 Marks, 2 Hours, 1/3rd negative marking). Practice in OMR mode.",
    "questions": [
      {
        "sec": "Earth Science",
        "q": "Which discontinuity separates the Earth's Crust from the Mantle?",
        "o": [
          "Gutenberg Discontinuity",
          "Mohorovičić (Moho) Discontinuity",
          "Lehmann Discontinuity",
          "Conrad Discontinuity"
        ],
        "a": "B",
        "exp": "The Mohorovičić discontinuity marks the boundary between Earth's crust and mantle."
      },
      {
        "sec": "Geology",
        "q": "On the Mohs Scale of Mineral Hardness, which mineral has a hardness rating of 10 (hardest)?",
        "o": [
          "Quartz",
          "Topaz",
          "Corundum",
          "Diamond"
        ],
        "a": "D",
        "exp": "Diamond ranks 10 on the Mohs hardness scale; Talc ranks 1."
      },
      {
        "sec": "Geology",
        "q": "Basalt and Granite are primary examples of which category of rocks?",
        "o": [
          "Sedimentary Rocks",
          "Igneous Rocks",
          "Metamorphic Rocks",
          "Evaporite Rocks"
        ],
        "a": "B",
        "exp": "Basalt (extrusive) and Granite (intrusive) are both igneous rocks formed from magma/lava."
      },
      {
        "sec": "Indian Geography",
        "q": "The Deccan Traps of Peninsular India were primarily formed by:",
        "o": [
          "Glacial deposition",
          "Fissure-type volcanic basaltic lava flows",
          "Coral reef accumulation",
          "Wind erosion"
        ],
        "a": "B",
        "exp": "Massive Cretaceous-Paleogene fissure volcanic eruptions created the basaltic Deccan Traps."
      },
      {
        "sec": "Geophysics",
        "q": "Which seismic waves can travel through solids, liquids, and gases alike?",
        "o": [
          "P-waves (Primary waves)",
          "S-waves (Secondary waves)",
          "Love waves",
          "Rayleigh waves"
        ],
        "a": "A",
        "exp": "Compressional P-waves travel through all media; S-waves cannot pass through the liquid outer core."
      },
      {
        "sec": "Institutions",
        "q": "Where is the headquarters of the Geological Survey of India (GSI) located?",
        "o": [
          "New Delhi",
          "Kolkata",
          "Hyderabad",
          "Nagpur"
        ],
        "a": "B",
        "exp": "Founded in 1851, GSI has its headquarters in Kolkata."
      },
      {
        "sec": "Chemistry",
        "q": "Which element is the most abundant metal in the Earth's crust?",
        "o": [
          "Iron",
          "Aluminium",
          "Calcium",
          "Sodium"
        ],
        "a": "B",
        "exp": "Aluminium (~8.1% by weight) is the most abundant metal in Earth's crust (Oxygen and Silicon are non-metals/metalloids)."
      },
      {
        "sec": "Hydrogeology",
        "q": "An underground geological formation capable of storing and transmitting significant quantities of groundwater is called an:",
        "o": [
          "Aquiclude",
          "Aquifer",
          "Alluvial fan",
          "Anticline"
        ],
        "a": "B",
        "exp": "An aquifer is a permeable rock/sediment layer that yields usable groundwater."
      }
    ]
  },
  {
    "id": "upsssc-pet-omr",
    "category": "UP Exams",
    "exam_code": "UPSSSC PET",
    "title": "UPSSSC PET (Preliminary Eligibility Test)",
    "mode": "OMR BASED",
    "total_questions": 100,
    "duration_minutes": 120,
    "positive_marks": 1,
    "negative_marks": 0.25,
    "negative_rule_label": "-0.25 (1/4th) per wrong",
    "marking_summary": "+1 Correct • -0.25 Wrong • 100 Marks",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "UPSSSC PET OMR Examination (100 Qs, 100 Marks, 2 Hours, -0.25 negative marking). Includes verified PYQ questions from real PET papers.",
    "questions": [
      {
        "sec": "Indian Economy (PYQ)",
        "q": "Match List-I with List-II: (a) ISI Mark, (b) Hallmark, (c) Eco Mark, (d) BIS Standard Mark with (i) Purity of precious metals, (ii) Conformity with specified Indian Standards, (iii) Environment-friendly products, (iv) Product conformity certification:",
        "o": [
          "a-i, b-ii, c-iv, d-iii",
          "a-iii, b-iv, c-i, d-ii",
          "a-iv, b-iii, c-ii, d-i",
          "a-ii, b-i, c-iii, d-iv"
        ],
        "a": "D",
        "exp": "ISI → Specified Indian Standards (ii), Hallmark → Precious metals purity (i), Eco Mark → Eco-friendly (iii), BIS → Product conformity (iv)."
      },
      {
        "sec": "Indian Economy (PYQ)",
        "q": "सुधार के बाद की अवधि के दौरान किस समिति ने व्यापक कर सुधार और कर प्रणाली के पुनर्गठन की सिफारिश की थी? (Which committee recommended comprehensive tax reforms during the post-reform period?)",
        "o": [
          "नरसिंहम समिति (Narasimham Committee)",
          "राजा चेलैया समिति (Raja Chelliah Committee)",
          "बलवंत राय मेहता समिति (Balwant Rai Mehta Committee)",
          "सरकारिया आयोग (Sarkaria Commission)"
        ],
        "a": "B",
        "exp": "Raja Chelliah Committee (1991) recommended comprehensive direct and indirect tax reforms in India."
      },
      {
        "sec": "Indian Economy (PYQ)",
        "q": "2004 में शुरू किया गया कौन-सा रोजगार कार्यक्रम भारत के सबसे पिछड़े जिलों में अतिरिक्त मजदूरी रोजगार प्रदान करता था? (Which employment programme launched in 2004 provided wage employment in backward districts?)",
        "o": [
          "सम्पूण ग्रामीण रोजगार योजना (SGRY)",
          "प्रधानमंत्री रोजगार योजना (PMRY)",
          "राष्ट्रीय खाद्य-कार्य कार्यक्रम (National Food for Work Programme)",
          "स्वर्णजयंती ग्राम स्वरोजगार योजना (SGSY)"
        ],
        "a": "C",
        "exp": "National Food for Work Programme (NFFWP) was launched in November 2004 across 150 most backward districts."
      },
      {
        "sec": "Indian History",
        "q": "Which Indus Valley Civilization site is famous for its ancient tidal dockyard?",
        "o": [
          "Harappa",
          "Mohenjo-daro",
          "Lothal",
          "Kalibangan"
        ],
        "a": "C",
        "exp": "Lothal in Gujarat had an advanced brick-built tidal dockyard."
      },
      {
        "sec": "General Hindi",
        "q": "'स्थावर' शब्द का सही विलोम क्या है?",
        "o": [
          "जंगम",
          "चंचल",
          "चेतन",
          "सचल"
        ],
        "a": "A",
        "exp": "'स्थावर' (स्थिर) का विलोम 'जंगम' (चलने-फिरने वाला) होता है।"
      },
      {
        "sec": "Indian Constitution",
        "q": "Panchayati Raj system was granted constitutional status through which Amendment Act?",
        "o": [
          "42nd Amendment",
          "73rd Amendment",
          "74th Amendment",
          "86th Amendment"
        ],
        "a": "B",
        "exp": "The 73rd Constitutional Amendment Act (1992) added Part IX and the 11th Schedule."
      },
      {
        "sec": "Elementary Arithmetic",
        "q": "If 40% of a number is 120, what is 75% of that same number?",
        "o": [
          "200",
          "225",
          "250",
          "240"
        ],
        "a": "B",
        "exp": "Number = 120 / 0.40 = 300; 75% of 300 = 225."
      },
      {
        "sec": "General Science",
        "q": "Which organelle is called the 'Powerhouse of the Cell'?",
        "o": [
          "Ribosome",
          "Nucleus",
          "Mitochondria",
          "Golgi Apparatus"
        ],
        "a": "C",
        "exp": "Mitochondria generate ATP through cellular respiration."
      },
      {
        "sec": "Geography",
        "q": "The Tropic of Cancer (23.5°N) passes through how many Indian states?",
        "o": [
          "6",
          "7",
          "8",
          "9"
        ],
        "a": "C",
        "exp": "Passes through 8 states: Gujarat, Rajasthan, MP, Chhattisgarh, Jharkhand, West Bengal, Tripura, and Mizoram."
      },
      {
        "sec": "Graph & Table",
        "q": "Monthly Budget (₹): Food 6000, Rent 8000, Books 2000, Travel 2000, Savings 2000. Rent is what percentage of total income?",
        "o": [
          "30%",
          "35%",
          "40%",
          "45%"
        ],
        "a": "C",
        "exp": "Total = ₹20,000; Rent % = (8000 / 20000) × 100 = 40%."
      }
    ]
  },
  {
    "id": "uppsc-pcs-pre",
    "category": "UP Exams",
    "exam_code": "UPPSC PCS",
    "title": "UPPSC PCS Prelims (GS Paper-I OMR)",
    "mode": "OMR BASED",
    "total_questions": 150,
    "duration_minutes": 120,
    "positive_marks": 1.33,
    "negative_marks": 0.44,
    "negative_rule_label": "-0.44 (1/3rd) per wrong",
    "marking_summary": "+1.33 Correct • -0.44 Wrong • 200 Marks",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "UPPSC Combined State / Upper Subordinate Services (PCS) Prelims OMR. 150 Qs, 200 Marks, 2 Hours, 1/3rd negative marking.",
    "questions": [
      {
        "sec": "UP Special GK",
        "q": "Which district of Uttar Pradesh shares its borders with the maximum number of states (4 states)?",
        "o": [
          "Saharanpur",
          "Sonbhadra",
          "Lalitpur",
          "Mathura"
        ],
        "a": "B",
        "exp": "Sonbhadra touches Madhya Pradesh, Chhattisgarh, Jharkhand, and Bihar."
      },
      {
        "sec": "UP Special GK",
        "q": "Dudhwa National Park is situated in which district of Uttar Pradesh?",
        "o": [
          "Pilibhit",
          "Bahraich",
          "Lakhimpur Kheri",
          "Bijnor"
        ],
        "a": "C",
        "exp": "Dudhwa National Park lies in Lakhimpur Kheri district in the Terai belt."
      },
      {
        "sec": "Modern History",
        "q": "The Chauri Chaura incident (February 1922) occurred in which district of Uttar Pradesh?",
        "o": [
          "Gorakhpur",
          "Varanasi",
          "Prayagraj",
          "Deoria"
        ],
        "a": "A",
        "exp": "Chauri Chaura is in Gorakhpur district; it led to the withdrawal of Non-Cooperation Movement."
      },
      {
        "sec": "UP Polity",
        "q": "How many Lok Sabha constituencies are allocated to Uttar Pradesh?",
        "o": [
          "75",
          "80",
          "85",
          "78"
        ],
        "a": "B",
        "exp": "Uttar Pradesh sends 80 MPs to the Lok Sabha and 31 MPs to the Rajya Sabha."
      },
      {
        "sec": "UP Culture",
        "q": "Which district of Uttar Pradesh is globally famous for 'Chikankari' embroidery?",
        "o": [
          "Varanasi",
          "Lucknow",
          "Moradabad",
          "Agra"
        ],
        "a": "B",
        "exp": "Lucknow is renowned for traditional Chikankari textile embroidery."
      },
      {
        "sec": "General Science",
        "q": "Which vitamin is essential for normal blood clotting in humans?",
        "o": [
          "Vitamin A",
          "Vitamin C",
          "Vitamin D",
          "Vitamin K"
        ],
        "a": "D",
        "exp": "Vitamin K is essential for synthesizing clotting factors like prothrombin."
      },
      {
        "sec": "Geography",
        "q": "Rihand Dam (Govind Ballabh Pant Sagar) is constructed on which river?",
        "o": [
          "Yamuna",
          "Rihand (tributary of Son)",
          "Betwa",
          "Gomti"
        ],
        "a": "B",
        "exp": "Built on the Rihand River at Pipri in Sonbhadra district, UP."
      },
      {
        "sec": "UP Special",
        "q": "Under UP's 'One District One Product (ODOP)', Mathura is famous for:",
        "o": [
          "Brassware",
          "Sanitary Fittings & Thakurji Poshak",
          "Glass Bangles",
          "Locks & Hardware"
        ],
        "a": "B",
        "exp": "Mathura's ODOP includes Sanitary Fittings (and Thakurji Poshak/Shringar)."
      }
    ]
  },
  {
    "id": "uppsc-ro-aro",
    "category": "UP Exams",
    "exam_code": "UPPSC RO/ARO",
    "title": "UPPSC RO / ARO (Samiksha Adhikari OMR)",
    "mode": "OMR BASED",
    "total_questions": 140,
    "duration_minutes": 120,
    "positive_marks": 1,
    "negative_marks": 0.33,
    "negative_rule_label": "-0.33 (1/3rd) per wrong",
    "marking_summary": "+1 Correct • -0.33 Wrong • GS (140 Qs) + Hindi (60 Qs)",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "UPPSC RO/ARO Prelims OMR Pattern: Paper-I General Studies (140 Qs, 2 Hrs) & Paper-II General Hindi (60 Qs, 1 Hr). 1/3rd negative marking as per notification.",
    "questions": [
      {
        "sec": "Samanya Hindi (Tatsam-Tadbhav)",
        "q": "'अग्नि' का तद्भव शब्द क्या है?",
        "o": [
          "अनल",
          "आग",
          "ज्वाला",
          "दहन"
        ],
        "a": "B",
        "exp": "'अग्नि' तत्सम शब्द है जिसका तद्भव रूप 'आग' होता है।"
      },
      {
        "sec": "Samanya Hindi (Vilom)",
        "q": "'तिमिर' शब्द का सही विलोम कौन-सा है?",
        "o": [
          "अंधकार",
          "आलोक",
          "रात्रि",
          "निशा"
        ],
        "a": "B",
        "exp": "'तिमिर' (अंधकार) का विलोम 'आलोक' (प्रकाश) होता है।"
      },
      {
        "sec": "Samanya Hindi (Vakyansh)",
        "q": "'जिसके पास कुछ न हो' — वाक्यांश के लिए एक शब्द है:",
        "o": [
          "अकिंचन",
          "अज्ञ",
          "अक्षम",
          "अनाथ"
        ],
        "a": "A",
        "exp": "जिसके पास कुछ न हो उसे 'अकिंचन' कहा जाता है।"
      },
      {
        "sec": "Samanya Hindi (Shuddh Vartani)",
        "q": "निम्नलिखित में से शुद्ध वर्तनी वाला शब्द चुनिए:",
        "o": [
          "कवियत्री",
          "कवयित्री",
          "कविइत्री",
          "कवइत्री"
        ],
        "a": "B",
        "exp": "शुद्ध वर्तनी 'कवयित्री' है।"
      },
      {
        "sec": "UP Special GS",
        "q": "Central Drug Research Institute (CDRI) is located in which city of Uttar Pradesh?",
        "o": [
          "Kanpur",
          "Lucknow",
          "Varanasi",
          "Agra"
        ],
        "a": "B",
        "exp": "CSIR-CDRI is located in Lucknow, Uttar Pradesh."
      },
      {
        "sec": "History",
        "q": "Where was the 1916 Lucknow Session of the Indian National Congress presided over by Ambica Charan Mazumdar famous for?",
        "o": [
          "Poorna Swaraj resolution",
          "Lucknow Pact & Congress-League unity",
          "Quit India resolution",
          "Surat Split"
        ],
        "a": "B",
        "exp": "The 1916 Lucknow Session saw the reunion of Moderates & Extremists and the Lucknow Pact."
      },
      {
        "sec": "Polity",
        "q": "Who appoints the Advocate General of a State in India?",
        "o": [
          "Chief Minister",
          "Governor of the State",
          "President of India",
          "Chief Justice of High Court"
        ],
        "a": "B",
        "exp": "Under Article 165, the Governor appoints the Advocate General of the State."
      },
      {
        "sec": "Geography",
        "q": "Which river does NOT flow through Uttar Pradesh?",
        "o": [
          "Gomti",
          "Ghaghara",
          "Narmada",
          "Betwa"
        ],
        "a": "C",
        "exp": "Narmada flows through Madhya Pradesh, Maharashtra, and Gujarat."
      }
    ]
  },
  {
    "id": "up-police-constable",
    "category": "UP Exams",
    "exam_code": "UPP Constable",
    "title": "UP Police Constable (UPPRPB OMR)",
    "mode": "OMR BASED",
    "total_questions": 150,
    "duration_minutes": 120,
    "positive_marks": 2,
    "negative_marks": 0.5,
    "negative_rule_label": "-0.50 (1/4th) per wrong",
    "marking_summary": "+2 Correct • -0.50 Wrong • 300 Marks",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "UP Police Constable OMR Exam (150 Qs, 300 Marks, 120 Mins): GK (38), General Hindi (37), Numerical & Mental Ability (38), Reasoning & Police Aptitude (37).",
    "questions": [
      {
        "sec": "UP Police GK",
        "q": "उत्तर प्रदेश पुलिस का मुख्यालय (Signature Building) किस शहर में स्थित है?",
        "o": [
          "प्रयागराज",
          "लखनऊ",
          "कानपुर",
          "आगरा"
        ],
        "a": "B",
        "exp": "उत्तर प्रदेश पुलिस मुख्यालय गोमती नगर विस्तार, लखनऊ में स्थित है।"
      },
      {
        "sec": "UP GK",
        "q": "उत्तर प्रदेश का राजकीय वृक्ष (State Tree) कौन-सा है?",
        "o": [
          "बरगद",
          "पीपल",
          "अशोक",
          "नीम"
        ],
        "a": "C",
        "exp": "उत्तर प्रदेश का राजकीय वृक्ष अशोक, राजकीय पक्षी सारस, और राजकीय पुष्प पलाश है।"
      },
      {
        "sec": "General Hindi",
        "q": "'पर्यायवाची' की दृष्टि से 'चन्द्रमा' का सही पर्यायवाची शब्द कौन-सा है?",
        "o": [
          "दिवाकर",
          "शशि",
          "भास्कर",
          "मार्तण्ड"
        ],
        "a": "B",
        "exp": "'शशि' चन्द्रमा का पर्यायवाची है; बाकी तीनों सूर्य के पर्यायवाची हैं।"
      },
      {
        "sec": "Numerical Ability",
        "q": "एक वस्तु ₹500 में खरीदकर ₹600 में बेची गई। लाभ प्रतिशत कितना होगा?",
        "o": [
          "15%",
          "20%",
          "25%",
          "10%"
        ],
        "a": "B",
        "exp": "लाभ % = (100 / 500) × 100 = 20%।"
      },
      {
        "sec": "Mental Aptitude",
        "q": "आपातकालीन पुलिस सहायता के लिए उत्तर प्रदेश में कौन-सा एकीकृत हेल्पलाइन नंबर लागू है?",
        "o": [
          "100",
          "112",
          "108",
          "1098"
        ],
        "a": "B",
        "exp": "UP-112 पुलिस, अग्निशमन और आपातकालीन सेवाओं का एकीकृत नंबर है।"
      },
      {
        "sec": "General Hindi",
        "q": "'हिमालय' शब्द में कौन-सी संधि है?",
        "o": [
          "गुण संधि",
          "दीर्घ स्वर संधि",
          "वृद्धि संधि",
          "यण संधि"
        ],
        "a": "B",
        "exp": "हिम + आलय = हिमालय (अ + आ = आ, दीर्घ स्वर संधि)।"
      },
      {
        "sec": "Reasoning",
        "q": "श्रृंखला पूरी करें: 2, 6, 12, 20, 30, ?",
        "o": [
          "40",
          "42",
          "44",
          "46"
        ],
        "a": "B",
        "exp": "अंतर +4, +6, +8, +10, +12 => 30 + 12 = 42।"
      },
      {
        "sec": "General Knowledge",
        "q": "उत्तर प्रदेश में कुल कितने जिले (Districts) हैं?",
        "o": [
          "70",
          "72",
          "75",
          "80"
        ],
        "a": "C",
        "exp": "उत्तर प्रदेश में कुल 75 जिले और 18 मंडल हैं।"
      }
    ]
  },
  {
    "id": "up-police-si",
    "category": "UP Exams",
    "exam_code": "UP Police SI",
    "title": "UP Police SI (Daroga — Moolvidhi & GK)",
    "mode": "OMR BASED",
    "total_questions": 160,
    "duration_minutes": 120,
    "positive_marks": 2.5,
    "negative_marks": 0,
    "negative_rule_label": "No Negative Marking (0)",
    "marking_summary": "+2.50 Correct • No Negative Marking • 400 Marks",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "UP Police Sub-Inspector (160 Qs, 400 Marks, 120 Mins, No Negative Marking): General Hindi (40), Moolvidhi/Constitution/GK (40), Maths (40), Reasoning (40).",
    "questions": [
      {
        "sec": "Moolvidhi (Law)",
        "q": "भारत में नए आपराधिक कानूनों के अंतर्गत भारतीय दंड संहिता (IPC 1860) का स्थान किस संहिता ने लिया है?",
        "o": [
          "भारतीय नागरिक सुरक्षा संहिता (BNSS)",
          "भारतीय न्याय संहिता (BNS)",
          "भारतीय साक्ष्य अधिनियम (BSA)",
          "सिविल प्रक्रिया संहिता"
        ],
        "a": "B",
        "exp": "1 जुलाई 2024 से भारतीय न्याय संहिता (BNS) ने IPC 1860 का स्थान लिया है।"
      },
      {
        "sec": "Constitution",
        "q": "मौलिक कर्तव्यों (Fundamental Duties) को किस समिति की सिफारिश पर संविधान में जोड़ा गया था?",
        "o": [
          "सरकारिया समिति",
          "स्वर्ण सिंह समिति",
          "बलवंत राय मेहता समिति",
          "अशोक मेहता समिति"
        ],
        "a": "B",
        "exp": "42वें संविधान संशोधन (1976) द्वारा स्वर्ण सिंह समिति की सिफारिश पर अनुच्छेद 51A जोड़ा गया।"
      },
      {
        "sec": "Moolvidhi (Law)",
        "q": "सूचना का अधिकार अधिनियम (RTI Act) भारत में किस वर्ष लागू हुआ?",
        "o": [
          "2002",
          "2005",
          "2008",
          "2010"
        ],
        "a": "B",
        "exp": "RTI Act 12 अक्टूबर 2005 को पूरे भारत में प्रभावी हुआ।"
      },
      {
        "sec": "General Hindi",
        "q": "'गोदान' उपन्यास के लेखक कौन हैं?",
        "o": [
          "जयशंकर प्रसाद",
          "मुंशी प्रेमचंद",
          "महादेवी वर्मा",
          "सूर्यकांत त्रिपाठी 'निराला'"
        ],
        "a": "B",
        "exp": "'गोदान' (1936) मुंशी प्रेमचंद का प्रसिद्ध महाकाव्यात्मक उपन्यास है।"
      },
      {
        "sec": "Constitution",
        "q": "बंदी प्रत्यक्षीकरण (Habeas Corpus) रिट किस अनुच्छेद के तहत सर्वोच्च न्यायालय द्वारा जारी की जा सकती है?",
        "o": [
          "अनुच्छेद 19",
          "अनुच्छेद 21",
          "अनुच्छेद 32",
          "अनुच्छेद 124"
        ],
        "a": "C",
        "exp": "अनुच्छेद 32 (संवैधानिक उपचारों का अधिकार) के तहत सुप्रीम कोर्ट 5 प्रकार की रिट जारी करता है।"
      },
      {
        "sec": "Numerical Ability",
        "q": "यदि किसी संख्या का 30% = 90 है, तो उस संख्या का 120% क्या होगा?",
        "o": [
          "300",
          "320",
          "360",
          "400"
        ],
        "a": "C",
        "exp": "संख्या = 90 / 0.30 = 300; 120% = 300 × 1.2 = 360।"
      },
      {
        "sec": "Moolvidhi",
        "q": "राष्ट्रीय मानवाधिकार आयोग (NHRC) के अध्यक्ष का कार्यकाल (संशोधन 2019 के बाद) कितना होता है?",
        "o": [
          "5 वर्ष या 70 वर्ष आयु",
          "3 वर्ष या 70 वर्ष आयु",
          "6 वर्ष या 65 वर्ष आयु",
          "4 वर्ष या 65 वर्ष आयु"
        ],
        "a": "B",
        "exp": "2019 संशोधन के बाद NHRC अध्यक्ष का कार्यकाल 3 वर्ष या 70 वर्ष आयु (जो पहले हो) है।"
      },
      {
        "sec": "Reasoning",
        "q": "यदि 'EAST' को 'WEST' कहा जाए और 'NORTH' को 'SOUTH', तो सूर्योदय किस दिशा में होगा?",
        "o": [
          "EAST",
          "WEST",
          "NORTH",
          "SOUTH"
        ],
        "a": "B",
        "exp": "सूर्योदय पूर्व (EAST) में होता है, और कोड के अनुसार EAST को WEST कहा गया है।"
      }
    ]
  },
  {
    "id": "upsssc-lekhpal",
    "category": "UP Exams",
    "exam_code": "UP Lekhpal",
    "title": "UPSSSC Lekhpal (Rajasva Lekhpal OMR)",
    "mode": "OMR BASED",
    "total_questions": 100,
    "duration_minutes": 120,
    "positive_marks": 1,
    "negative_marks": 0.25,
    "negative_rule_label": "-0.25 (1/4th) per wrong",
    "marking_summary": "+1 Correct • -0.25 Wrong • 100 Marks",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "UPSSSC Rajasva Lekhpal OMR Examination (100 Qs, 100 Marks, 120 Mins, -0.25 negative marking) covering Hindi, Maths, GK, UP Special, Computer & Rural Development.",
    "questions": [
      {
        "sec": "Gramin Parivesh",
        "q": "उत्तर प्रदेश में भूमि मापन की इकाई '1 पक्का बीघा' कितने वर्ग गज (Square Yards) के बराबर होता है?",
        "o": [
          "1000 वर्ग गज",
          "2025 वर्ग गज",
          "3025 वर्ग गज",
          "4840 वर्ग गज"
        ],
        "a": "C",
        "exp": "1 पक्का बीघा = 55 × 55 गज = 3025 वर्ग गज (या 20 बिस्वा) होता है।"
      },
      {
        "sec": "Gramin Parivesh",
        "q": "गांव की भूमि और फसल का वार्षिक विवरण किस रजिस्टर में लेखपाल द्वारा दर्ज किया जाता है?",
        "o": [
          "खतौनी",
          "खसरा",
          "जमाबंदी",
          "सजरा"
        ],
        "a": "B",
        "exp": "खसरा (Khasra) एक कृषि संबंधी कानूनी दस्तावेज है जिसमें खेत और फसल का वार्षिक विवरण होता है।"
      },
      {
        "sec": "UP Special",
        "q": "उत्तर प्रदेश में 'चकबंदी योजना' (Consolidation of Holdings) की शुरुआत 1954 में किस तहसील से हुई थी?",
        "o": [
          "मुजफ्फरनगर की कैराना तहसील",
          "लखनऊ की मोहनलालगंज तहसील",
          "आगरा की बाह तहसील",
          "मथुरा की छाता तहसील"
        ],
        "a": "A",
        "exp": "1954 में कैराना (मुजफ्फरनगर) और मुसाफिरखाना (सुल्तानपुर) से चकबंदी की शुरुआत हुई।"
      },
      {
        "sec": "General Hindi",
        "q": "'कनक-कनक ते सौ गुनी, मादकता अधिकाय' में कौन-सा अलंकार है?",
        "o": [
          "अनुप्रास अलंकार",
          "यमक अलंकार",
          "श्लेष अलंकार",
          "रूपक अलंकार"
        ],
        "a": "B",
        "exp": "एक ही शब्द 'कनक' दो बार आया है और उसके दो अर्थ (सोना और धतूरा) हैं, अतः यमक अलंकार है।"
      },
      {
        "sec": "Mathematics",
        "q": "एक आयत की लंबाई 15 मी. और चौड़ाई 10 मी. है। इसका क्षेत्रफल क्या होगा?",
        "o": [
          "50 वर्ग मी.",
          "125 वर्ग मी.",
          "150 वर्ग मी.",
          "250 वर्ग मी."
        ],
        "a": "C",
        "exp": "आयत का क्षेत्रफल = लंबाई × चौड़ाई = 15 × 10 = 150 वर्ग मी.।"
      },
      {
        "sec": "Computer",
        "q": "MS Excel में किसी फॉर्मूले की शुरुआत किस चिह्न (Symbol) से होती है?",
        "o": [
          "+",
          "=",
          "#",
          "@"
        ],
        "a": "B",
        "exp": "MS Excel में प्रत्येक फॉर्मूला '=' (Equal sign) से शुरू होता है।"
      },
      {
        "sec": "Rural Schemes",
        "q": "प्रधानमंत्री ग्राम सड़क योजना (PMGSY) किस वर्ष शुरू की गई थी?",
        "o": [
          "1998",
          "2000",
          "2005",
          "2014"
        ],
        "a": "B",
        "exp": "PMGSY की शुरुआत 25 दिसंबर 2000 को हुई थी।"
      },
      {
        "sec": "UP Special",
        "q": "उत्तर प्रदेश का सबसे बड़ा जिला क्षेत्रफल (Area) की दृष्टि से कौन-सा है?",
        "o": [
          "प्रयागराज",
          "लखीमपुर खीरी",
          "सोनभद्र",
          "हरदोई"
        ],
        "a": "B",
        "exp": "क्षेत्रफल के अनुसार लखीमपुर खीरी सबसे बड़ा और हापुड़ सबसे छोटा जिला है।"
      }
    ]
  },
  {
    "id": "upsssc-vdo",
    "category": "UP Exams",
    "exam_code": "UPSSSC VDO",
    "title": "UPSSSC VDO (Gram Vikas Adhikari OMR)",
    "mode": "OMR BASED",
    "total_questions": 150,
    "duration_minutes": 120,
    "positive_marks": 2,
    "negative_marks": 1,
    "negative_rule_label": "-1.00 (1/2) per wrong",
    "marking_summary": "+2 Correct • -1.00 (1/2) Wrong • 300 Marks",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "UPSSSC VDO OMR Exam Pattern: Hindi (50), General Intelligence (50), General Knowledge (50). Strict 1/2 (50%) negative marking (-1 for every wrong answer of 2 marks).",
    "questions": [
      {
        "sec": "Hindi Parigyan",
        "q": "'अत्याचार' शब्द में कौन-सा उपसर्ग लगा है?",
        "o": [
          "अ",
          "अत",
          "अति",
          "अत्य"
        ],
        "a": "C",
        "exp": "अति + आचार = अत्याचार (यण संधि), इसमें 'अति' उपसर्ग है।"
      },
      {
        "sec": "General Knowledge",
        "q": "ग्राम पंचायत का गठन भारतीय संविधान के किस अनुच्छेद से संबंधित है?",
        "o": [
          "अनुच्छेद 38",
          "अनुच्छेद 40",
          "अनुच्छेद 44",
          "अनुच्छेद 48"
        ],
        "a": "B",
        "exp": "अनुच्छेद 40 (नीति निदेशक तत्व) ग्राम पंचायतों के संगठन से संबंधित है।"
      },
      {
        "sec": "General Intelligence",
        "q": "यदि किसी कूट भाषा में 'VDO' को 22-4-15 लिखा जाता है, तो 'PET' को कैसे लिखा जाएगा?",
        "o": [
          "16-5-20",
          "15-5-20",
          "16-6-20",
          "16-5-19"
        ],
        "a": "A",
        "exp": "अंग्रेजी वर्णमाला क्रम: P=16, E=5, T=20।"
      },
      {
        "sec": "Hindi Parigyan",
        "q": "'नीलकमल' शब्द में कौन-सा समास है?",
        "o": [
          "द्वंद्व समास",
          "द्विगु समास",
          "कर्मधारय समास",
          "अव्ययीभाव समास"
        ],
        "a": "C",
        "exp": "नीला है जो कमल (विशेषण-विशेष्य संबंध) => कर्मधारय समास।"
      },
      {
        "sec": "UP GK",
        "q": "प्रसिद्ध 'ताज महोत्सव' प्रतिवर्ष उत्तर प्रदेश के किस शहर में आयोजित किया जाता है?",
        "o": [
          "लखनऊ",
          "आगरा",
          "मथुरा",
          "वाराणसी"
        ],
        "a": "B",
        "exp": "ताज महोत्सव फरवरी माह में आगरा के शिल्पग्राम में आयोजित होता है।"
      },
      {
        "sec": "General Knowledge",
        "q": "भारत में त्रिस्तरीय पंचायती राज व्यवस्था की सिफारिश किस समिति ने की थी?",
        "o": [
          "अशोक मेहता समिति",
          "बलवंत राय मेहता समिति",
          "एल. एम. सिंघवी समिति",
          "पी. के. थुंगन समिति"
        ],
        "a": "B",
        "exp": "बलवंत राय मेहता समिति (1957) ने ग्राम, ब्लॉक और जिला स्तर की त्रिस्तरीय व्यवस्था दी।"
      },
      {
        "sec": "General Intelligence",
        "q": "विषम शब्द चुनिए: कानपुर, लखनऊ, जयपुर, वाराणसी",
        "o": [
          "कानपुर",
          "लखनऊ",
          "जयपुर",
          "वाराणसी"
        ],
        "a": "C",
        "exp": "जयपुर राजस्थान में है जबकि अन्य तीनों शहर उत्तर प्रदेश में हैं।"
      },
      {
        "sec": "Computer & GK",
        "q": "इंटरनेट पर किसी वेबसाइट का विशिष्ट पता क्या कहलाता है?",
        "o": [
          "CPU",
          "URL",
          "RAM",
          "ALU"
        ],
        "a": "B",
        "exp": "URL (Uniform Resource Locator) किसी वेब पेज का विशिष्ट पता होता है।"
      }
    ]
  },
  {
    "id": "neet-ug-omr",
    "category": "Other & State PSC",
    "exam_code": "NEET UG",
    "title": "NEET UG (Medical Entrance OMR)",
    "mode": "OMR BASED",
    "total_questions": 180,
    "duration_minutes": 180,
    "positive_marks": 4,
    "negative_marks": 1,
    "negative_rule_label": "-1 (1/4th) per wrong",
    "marking_summary": "+4 Correct • -1 Wrong • 720 Marks",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "NTA NEET (UG) Pen-and-Paper OMR Exam: Physics (45), Chemistry (45), Biology — Botany & Zoology (90). 180 Qs, 720 Marks, 3 Hours, +4 / -1 marking.",
    "questions": [
      {
        "sec": "Biology (Zoology)",
        "q": "Which part of the human brain is primarily responsible for regulating body temperature, hunger, and thirst?",
        "o": [
          "Cerebellum",
          "Hypothalamus",
          "Medulla Oblongata",
          "Pons"
        ],
        "a": "B",
        "exp": "The hypothalamus is the thermoregulatory and homeostatic center of the brain."
      },
      {
        "sec": "Biology (Botany)",
        "q": "During photosynthesis, oxygen gas (O₂) is released directly from the photolysis of:",
        "o": [
          "Carbon Dioxide (CO₂)",
          "Water (H₂O)",
          "Glucose",
          "Chlorophyll"
        ],
        "a": "B",
        "exp": "Photolysis of water at Photosystem II splits H₂O to release O₂."
      },
      {
        "sec": "Biology (Genetics)",
        "q": "In DNA double helix structure, Adenine (A) always pairs with Thymine (T) via:",
        "o": [
          "Two hydrogen bonds",
          "Three hydrogen bonds",
          "One covalent bond",
          "Ionic bond"
        ],
        "a": "A",
        "exp": "A=T forms 2 hydrogen bonds, while G≡C forms 3 hydrogen bonds."
      },
      {
        "sec": "Chemistry",
        "q": "What is the hybridization of the central Carbon atom in Methane (CH₄)?",
        "o": [
          "sp",
          "sp²",
          "sp³",
          "sp³d"
        ],
        "a": "C",
        "exp": "Carbon in CH₄ forms 4 sigma bonds with tetrahedral geometry (sp³ hybridization)."
      },
      {
        "sec": "Chemistry",
        "q": "What is the pH of a 0.001 M aqueous solution of HCl (strong acid)?",
        "o": [
          "1",
          "2",
          "3",
          "4"
        ],
        "a": "C",
        "exp": "[H⁺] = 10⁻³ M => pH = -log₁₀(10⁻³) = 3."
      },
      {
        "sec": "Physics",
        "q": "What is the dimensional formula of Force (F = m × a)?",
        "o": [
          "[M L T⁻¹]",
          "[M L T⁻²]",
          "[M L² T⁻²]",
          "[M L⁻¹ T⁻²]"
        ],
        "a": "B",
        "exp": "Mass [M] × Acceleration [L T⁻²] = [M L T⁻²]."
      },
      {
        "sec": "Physics",
        "q": "Two resistors of 6 Ω and 3 Ω are connected in parallel. Their equivalent resistance is:",
        "o": [
          "9 Ω",
          "4.5 Ω",
          "2 Ω",
          "1.5 Ω"
        ],
        "a": "C",
        "exp": "1/Req = 1/6 + 1/3 = 3/6 = 1/2 => Req = 2 Ω."
      },
      {
        "sec": "Biology",
        "q": "Which hormone is secreted by the beta cells of Islets of Langerhans in the pancreas?",
        "o": [
          "Glucagon",
          "Insulin",
          "Adrenaline",
          "Thyroxine"
        ],
        "a": "B",
        "exp": "Beta cells secrete insulin to lower blood glucose levels."
      }
    ]
  },
  {
    "id": "ctet-omr",
    "category": "Other & State PSC",
    "exam_code": "CTET",
    "title": "CTET (Central Teacher Eligibility Test OMR)",
    "mode": "OMR BASED",
    "total_questions": 150,
    "duration_minutes": 150,
    "positive_marks": 1,
    "negative_marks": 0,
    "negative_rule_label": "No Negative Marking (0)",
    "marking_summary": "+1 Correct • No Negative Marking • 150 Marks",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "CBSE CTET Offline OMR Exam (150 Qs, 150 Mins, No Negative Marking): CDP, Language I, Language II, Mathematics & EVS / Science / Social Studies.",
    "questions": [
      {
        "sec": "Child Development (CDP)",
        "q": "According to Jean Piaget's theory of cognitive development, the 'Concrete Operational Stage' spans approximately:",
        "o": [
          "0 to 2 years",
          "2 to 7 years",
          "7 to 11 years",
          "11 years and above"
        ],
        "a": "C",
        "exp": "Piaget's 4 stages: Sensorimotor (0-2), Preoperational (2-7), Concrete Operational (7-11), Formal Operational (11+)."
      },
      {
        "sec": "Child Development (CDP)",
        "q": "Lev Vygotsky's concept of 'Zone of Proximal Development (ZPD)' refers to:",
        "o": [
          "Tasks a child can never learn",
          "The gap between what a learner can do alone and with guidance (scaffolding)",
          "Physical growth milestones",
          "Rote memorization speed"
        ],
        "a": "B",
        "exp": "ZPD represents skills a learner can master with temporary support (scaffolding) from a More Knowledgeable Other."
      },
      {
        "sec": "NEP 2020",
        "q": "The National Education Policy (NEP) 2020 replaces the 10+2 school structure with which new curricular structure?",
        "o": [
          "5 + 3 + 3 + 4",
          "4 + 4 + 4 + 3",
          "6 + 3 + 3 + 2",
          "5 + 4 + 3 + 3"
        ],
        "a": "A",
        "exp": "NEP 2020 introduces the 5+3+3+4 structure (Foundational, Preparatory, Middle, Secondary)."
      },
      {
        "sec": "Inclusive Education",
        "q": "Dyslexia is a specific learning disability primarily associated with difficulty in:",
        "o": [
          "Mathematical calculation",
          "Reading and phonological decoding",
          "Physical movement",
          "Hearing acuity"
        ],
        "a": "B",
        "exp": "Dyslexia affects reading fluency and decoding; Dyscalculia affects math; Dysgraphia affects writing."
      },
      {
        "sec": "EVS Pedagogy",
        "q": "Which of the following is one of the 6 core themes of the NCERT Primary EVS syllabus?",
        "o": [
          "Nuclear Physics",
          "Family and Friends",
          "World Wars",
          "Macroeconomics"
        ],
        "a": "B",
        "exp": "The 6 EVS themes are Family & Friends, Food, Water, Shelter, Travel, and Things We Make & Do."
      },
      {
        "sec": "Hindi Pedagogy",
        "q": "प्राथमिक स्तर पर भाषा शिक्षण का मुख्य उद्देश्य क्या होना चाहिए?",
        "o": [
          "केवल व्याकरण के नियम रटवाना",
          "बच्चों को सहज अभिव्यक्ति और संप्रेषण में सक्षम बनाना",
          "कठिन शब्दों का श्रुतलेख",
          "केवल पाठ याद कराना"
        ],
        "a": "B",
        "exp": "प्राथमिक स्तर पर भाषा शिक्षण का लक्ष्य सहज अभिव्यक्ति और प्रभावी संप्रेषण क्षमता विकसित करना है।"
      },
      {
        "sec": "Mathematics",
        "q": "According to Van Hiele's model of geometric thinking, Level 0 is called:",
        "o": [
          "Analysis",
          "Visualization",
          "Deduction",
          "Rigor"
        ],
        "a": "B",
        "exp": "Level 0 is Visualization (recognizing shapes by overall appearance)."
      },
      {
        "sec": "Assessment",
        "q": "Continuous and Comprehensive Evaluation (CCE) emphasizes:",
        "o": [
          "Only end-of-year board exams",
          "Holistic assessment of both scholastic and co-scholastic aspects",
          "Ranking students publicly",
          "Eliminating classroom activities"
        ],
        "a": "B",
        "exp": "CCE assesses continuous progress across academic and co-scholastic domains."
      }
    ]
  },
  {
    "id": "clat-ug-omr",
    "category": "Other & State PSC",
    "exam_code": "CLAT UG",
    "title": "CLAT UG (Common Law Admission Test OMR)",
    "mode": "OMR BASED",
    "total_questions": 120,
    "duration_minutes": 120,
    "positive_marks": 1,
    "negative_marks": 0.25,
    "negative_rule_label": "-0.25 (1/4th) per wrong",
    "marking_summary": "+1 Correct • -0.25 Wrong • 120 Marks",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "Consortium of NLUs CLAT UG Offline OMR Exam (120 Qs, 120 Mins, -0.25 negative marking): English, Current Affairs/GK, Legal Reasoning, Logical Reasoning & Quantitative Techniques.",
    "questions": [
      {
        "sec": "Legal Reasoning",
        "q": "Principle: An agreement without consideration is void. Fact: A promises to gift ₹50,000 to his friend B orally without any return promise. Is this agreement enforceable?",
        "o": [
          "Yes, oral promises to friends are binding",
          "No, because it lacks consideration and is not a registered written gift",
          "Yes, because B accepted it",
          "Only if witnessed by a neighbour"
        ],
        "a": "B",
        "exp": "Under Section 25 of the Indian Contract Act, an agreement without consideration is void unless falling under specific written/registered exceptions."
      },
      {
        "sec": "Legal Maxims",
        "q": "What does the Latin legal maxim 'Ignorantia juris non excusat' mean?",
        "o": [
          "Let the buyer beware",
          "Ignorance of the law is no excuse",
          "No one can be a judge in his own cause",
          "Hear the other side"
        ],
        "a": "B",
        "exp": "'Ignorantia juris non excusat' means a person cannot escape legal liability merely by claiming unawareness of the law."
      },
      {
        "sec": "Constitutional Law",
        "q": "The 'Basic Structure Doctrine' of the Indian Constitution was propounded by the Supreme Court in which landmark case?",
        "o": [
          "Golaknath Case (1967)",
          "Kesavananda Bharati Case (1973)",
          "Maneka Gandhi Case (1978)",
          "Minerva Mills Case (1980)"
        ],
        "a": "B",
        "exp": "In Kesavananda Bharati v. State of Kerala (1973), a 13-judge bench established the Basic Structure Doctrine."
      },
      {
        "sec": "Legal Reasoning",
        "q": "The principle of 'Audi alteram partem' under Natural Justice mandates that:",
        "o": [
          "Trials must be completed in 30 days",
          "No person should be condemned unheard (both sides must be heard)",
          "Evidence must be electronic",
          "Fines must exceed imprisonment"
        ],
        "a": "B",
        "exp": "'Audi alteram partem' literally means 'listen to the other side'."
      },
      {
        "sec": "Current Affairs / GK",
        "q": "Where is the International Court of Justice (ICJ) headquartered?",
        "o": [
          "Geneva",
          "New York",
          "The Hague (Netherlands)",
          "Vienna"
        ],
        "a": "C",
        "exp": "The ICJ is seated at the Peace Palace in The Hague, Netherlands."
      },
      {
        "sec": "Logical Reasoning",
        "q": "Premise 1: All advocates are law graduates. Premise 2: Meera is an advocate. Which conclusion is logically valid?",
        "o": [
          "All law graduates are advocates",
          "Meera is a law graduate",
          "Meera is a judge",
          "No advocate is a graduate"
        ],
        "a": "B",
        "exp": "By direct deductive syllogism, if Meera is an advocate and all advocates are law graduates, Meera must be a law graduate."
      },
      {
        "sec": "English Comprehension",
        "q": "In legal writing, what does the word 'PRECEDENT' mean?",
        "o": [
          "A future legislative bill",
          "An earlier judicial decision serving as a guiding rule for later similar cases",
          "A courtroom adjournment",
          "A police charge-sheet"
        ],
        "a": "B",
        "exp": "Judicial precedent (stare decisis) refers to prior court rulings binding or persuasive in subsequent cases."
      },
      {
        "sec": "Quantitative Techniques",
        "q": "Out of 240 law applicants, 65% qualified the written test. How many applicants did NOT qualify?",
        "o": [
          "76",
          "84",
          "92",
          "156"
        ],
        "a": "B",
        "exp": "35% did not qualify => 0.35 × 240 = 84."
      }
    ]
  },
  {
    "id": "bpsc-pre-omr",
    "category": "Other & State PSC",
    "exam_code": "BPSC Pre",
    "title": "BPSC Prelims (Bihar PSC OMR)",
    "mode": "OMR BASED",
    "total_questions": 150,
    "duration_minutes": 120,
    "positive_marks": 1,
    "negative_marks": 0.33,
    "negative_rule_label": "-0.33 (1/3rd) per wrong",
    "marking_summary": "+1 Correct • -0.33 (1/3rd) Wrong • 150 Marks",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "Bihar Public Service Commission (BPSC) Combined Competitive Prelims OMR (150 Qs, 2 Hours, 4 Options A–D, 1/3rd negative marking). Includes Bihar Special GK.",
    "questions": [
      {
        "sec": "Bihar History",
        "q": "Where was the First Buddhist Council held shortly after Gautam Buddha's Mahaparinirvana?",
        "o": [
          "Vaishali",
          "Rajagriha (Rajgir)",
          "Pataliputra",
          "Kundalvana"
        ],
        "a": "B",
        "exp": "The First Buddhist Council was held at Saptaparni Cave in Rajagriha under King Ajatashatru."
      },
      {
        "sec": "Modern History",
        "q": "Mahatma Gandhi's first Satyagraha in India (1917) took place in which district of Bihar?",
        "o": [
          "Patna",
          "Champaran",
          "Gaya",
          "Bhagalpur"
        ],
        "a": "B",
        "exp": "Champaran Satyagraha (1917) protested the oppressive Tinkathia indigo plantation system."
      },
      {
        "sec": "Bihar Special",
        "q": "Which river is traditionally called the 'Sorrow of Bihar' due to frequent course shifts and floods?",
        "o": [
          "Son",
          "Gandak",
          "Kosi",
          "Punpun"
        ],
        "a": "C",
        "exp": "The Kosi River frequently shifts its channel in northern Bihar causing severe flooding."
      },
      {
        "sec": "Bihar History",
        "q": "Who founded the ancient Vikramshila University in Bhagalpur, Bihar?",
        "o": [
          "Kumaragupta I",
          "Dharmapala",
          "Gopala",
          "Devapala"
        ],
        "a": "B",
        "exp": "Pala ruler Dharmapala founded Vikramshila University in the late 8th century."
      },
      {
        "sec": "Modern History",
        "q": "Who led the Revolt of 1857 from Jagdishpur (Arrah) in Bihar?",
        "o": [
          "Tantia Tope",
          "Babu Kunwar Singh",
          "Birsa Munda",
          "Peer Ali"
        ],
        "a": "B",
        "exp": "80-year-old zamindar Veer Kunwar Singh led the 1857 uprising in Bihar."
      },
      {
        "sec": "Bihar Geography",
        "q": "Valmiki National Park & Tiger Reserve is located in which district of Bihar?",
        "o": [
          "West Champaran",
          "Rohtas",
          "Nalanda",
          "Jamui"
        ],
        "a": "A",
        "exp": "Valmiki National Park is Bihar's only National Park, situated in West Champaran."
      },
      {
        "sec": "Polity",
        "q": "Dr. Rajendra Prasad, the first President of India, hailed from which district of Bihar?",
        "o": [
          "Siwan (Ziradei)",
          "Muzaffarpur",
          "Darbhanga",
          "Purnia"
        ],
        "a": "A",
        "exp": "Dr. Rajendra Prasad was born in Ziradei village in Siwan district, Bihar."
      },
      {
        "sec": "General Science",
        "q": "Which vitamin is synthesized in human skin upon exposure to sunlight?",
        "o": [
          "Vitamin A",
          "Vitamin B12",
          "Vitamin D",
          "Vitamin E"
        ],
        "a": "C",
        "exp": "UV-B rays trigger synthesis of Vitamin D (cholecalciferol) in human skin."
      }
    ]
  },
  {
    "id": "mppsc-pre-omr",
    "category": "Other & State PSC",
    "exam_code": "MPPSC Pre",
    "title": "MPPSC Prelims (Madhya Pradesh PSC OMR)",
    "mode": "OMR BASED",
    "total_questions": 100,
    "duration_minutes": 120,
    "positive_marks": 2,
    "negative_marks": 0,
    "negative_rule_label": "No Negative Marking (0)",
    "marking_summary": "+2 Correct • No Negative Marking • 200 Marks",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "Madhya Pradesh PSC State Service Prelims OMR Paper-I GS (100 Qs, 200 Marks, 2 Hours, No Negative Marking). Heavy weightage on MP Special GK.",
    "questions": [
      {
        "sec": "MP Geography",
        "q": "Which is the highest peak in Madhya Pradesh (located in the Mahadeo Hills, Satpura Range)?",
        "o": [
          "Amarkantak",
          "Dhupgarh",
          "Siddhbaba",
          "Chauragarh"
        ],
        "a": "B",
        "exp": "Dhupgarh (1,350 m) near Pachmarhi is the highest peak of Madhya Pradesh."
      },
      {
        "sec": "MP Heritage",
        "q": "The world-famous Khajuraho Group of Monuments (UNESCO World Heritage Site) was built by which dynasty?",
        "o": [
          "Paramara Dynasty",
          "Chandela Dynasty",
          "Scindia Dynasty",
          "Holkar Dynasty"
        ],
        "a": "B",
        "exp": "The Chandelas of Jejakabhukti built the Khajuraho temples (950–1050 CE)."
      },
      {
        "sec": "MP Environment",
        "q": "Kuno National Park in Madhya Pradesh is globally in the news for the reintroduction of:",
        "o": [
          "One-Horned Rhinoceros",
          "African Cheetahs",
          "Snow Leopards",
          "Asiatic Wild Ass"
        ],
        "a": "B",
        "exp": "Under Project Cheetah, African cheetahs were reintroduced at Kuno National Park, Sheopur."
      },
      {
        "sec": "MP Special",
        "q": "Panna district of Madhya Pradesh is India's only major active producer of which mineral?",
        "o": [
          "Gold",
          "Diamond",
          "Uranium",
          "Lithium"
        ],
        "a": "B",
        "exp": "Panna is renowned for its diamond mines (Majhgawan mine)."
      },
      {
        "sec": "MP Geography",
        "q": "Dhuandhar Waterfall is formed by which river at Bhedaghat (Jabalpur)?",
        "o": [
          "Chambal",
          "Narmada",
          "Tapti",
          "Betwa"
        ],
        "a": "B",
        "exp": "The Narmada River plunges over marble rocks at Bhedaghat forming Dhuandhar Falls."
      },
      {
        "sec": "MP History",
        "q": "The Great Stupa at Sanchi (Raisen district, MP) was originally commissioned by which Mauryan emperor?",
        "o": [
          "Chandragupta Maurya",
          "Bindusara",
          "Emperor Ashoka",
          "Brihadratha"
        ],
        "a": "C",
        "exp": "Emperor Ashoka commissioned the Great Stupa at Sanchi in the 3rd century BCE."
      },
      {
        "sec": "MP Special",
        "q": "Which city of Madhya Pradesh has repeatedly been ranked India's cleanest city in Swachh Survekshan?",
        "o": [
          "Bhopal",
          "Indore",
          "Gwalior",
          "Ujjain"
        ],
        "a": "B",
        "exp": "Indore has consistently topped the Swachh Survekshan rankings."
      },
      {
        "sec": "Polity & ICT",
        "q": "Where is the principal seat of the Madhya Pradesh High Court located?",
        "o": [
          "Bhopal",
          "Indore",
          "Jabalpur",
          "Gwalior"
        ],
        "a": "C",
        "exp": "MP High Court's principal seat is at Jabalpur, with benches at Indore and Gwalior."
      }
    ]
  },
  {
    "id": "rpsc-ras-pre-omr",
    "category": "Other & State PSC",
    "exam_code": "RPSC RAS",
    "title": "RPSC RAS Prelims (Rajasthan PSC — 5-Option OMR)",
    "mode": "OMR BASED",
    "total_questions": 150,
    "duration_minutes": 180,
    "positive_marks": 1.33,
    "negative_marks": 0.44,
    "negative_rule_label": "-0.44 (1/3rd) • 5th Option (E) Mandatory",
    "marking_summary": "+1.33 Correct • -0.44 Wrong • 5 Options (A–E)",
    "options": [
      "A",
      "B",
      "C",
      "D",
      "E"
    ],
    "guidelines": "RPSC RAS Prelims OMR (150 Qs, 200 Marks, 3 Hours). Features RPSC's authentic 5th Option (E) 'Question Not Attempted' rule along with 1/3rd negative marking.",
    "questions": [
      {
        "sec": "Rajasthan Geography",
        "q": "Which is the highest peak of the Aravalli Range located in Mount Abu, Rajasthan?",
        "o": [
          "Ser",
          "Guru Shikhar",
          "Dilwara",
          "Achalgarh",
          "Question Not Attempted"
        ],
        "a": "B",
        "exp": "Guru Shikhar (1,722 m) in Sirohi district is the highest peak of the Aravalli Range."
      },
      {
        "sec": "Rajasthan History",
        "q": "The Battle of Haldighati (1576) was fought between Maharana Pratap and the Mughal army led by:",
        "o": [
          "Bairam Khan",
          "Raja Man Singh I",
          "Todar Mal",
          "Abul Fazl",
          "Question Not Attempted"
        ],
        "a": "B",
        "exp": "Raja Man Singh I of Amber led Akbar's forces against Maharana Pratap at Haldighati."
      },
      {
        "sec": "Rajasthan GK",
        "q": "Sambhar Lake, India's largest inland saltwater lake, is situated near which city of Rajasthan?",
        "o": [
          "Jodhpur",
          "Jaipur",
          "Udaipur",
          "Bikaner",
          "Question Not Attempted"
        ],
        "a": "B",
        "exp": "Sambhar Lake lies southwest of Jaipur and produces a major share of Rajasthan's salt."
      },
      {
        "sec": "Rajasthan Heritage",
        "q": "Kalibangan, an important Indus Valley site known for ploughed fields, is located in which Rajasthan district?",
        "o": [
          "Hanumangarh",
          "Jaisalmer",
          "Barmer",
          "Alwar",
          "Question Not Attempted"
        ],
        "a": "A",
        "exp": "Kalibangan lies on the banks of the ancient Ghaggar River in Hanumangarh district."
      },
      {
        "sec": "Rajasthan Culture",
        "q": "'Ghoomar' is the famous traditional folk dance of which state?",
        "o": [
          "Gujarat",
          "Rajasthan",
          "Haryana",
          "Punjab",
          "Question Not Attempted"
        ],
        "a": "B",
        "exp": "Ghoomar is Rajasthan's iconic folk dance originally developed by the Bhil tribe."
      },
      {
        "sec": "Environment",
        "q": "Keoladeo National Park (Bharatpur Bird Sanctuary) in Rajasthan is a UNESCO site renowned for:",
        "o": [
          "Desert foxes",
          "Migratory waterfowl and birds",
          "Asiatic lions",
          "Marine turtles",
          "Question Not Attempted"
        ],
        "a": "B",
        "exp": "Keoladeo Ghana National Park in Bharatpur is one of the world's premier bird sanctuaries."
      },
      {
        "sec": "Polity",
        "q": "Panchayati Raj in independent India was first inaugurated on 2 October 1959 in which Rajasthan district?",
        "o": [
          "Ajmer",
          "Nagaur",
          "Kota",
          "Sikar",
          "Question Not Attempted"
        ],
        "a": "B",
        "exp": "PM Jawaharlal Nehru inaugurated Panchayati Raj at Bagdari village, Nagaur district."
      },
      {
        "sec": "Rajasthan Economy",
        "q": "The Indira Gandhi Canal (Rajasthan Canal) draws water primarily from which barrage in Punjab?",
        "o": [
          "Bhakra Dam",
          "Harike Barrage (Sutlej-Beas confluence)",
          "Pong Dam",
          "Ranjit Sagar Dam",
          "Question Not Attempted"
        ],
        "a": "B",
        "exp": "The Indira Gandhi Canal originates at Harike Barrage in Punjab to irrigate the Thar Desert."
      }
    ]
  },
  {
    "id": "ukpsc-pre-omr",
    "category": "Other & State PSC",
    "exam_code": "UKPSC Pre",
    "title": "UKPSC Prelims (Uttarakhand PSC OMR)",
    "mode": "OMR BASED",
    "total_questions": 150,
    "duration_minutes": 120,
    "positive_marks": 1,
    "negative_marks": 0.25,
    "negative_rule_label": "-0.25 (1/4th) per wrong",
    "marking_summary": "+1 Correct • -0.25 Wrong • 150 Marks",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "guidelines": "Uttarakhand PSC Combined State Civil / Upper Subordinate Prelims OMR Paper-I GS (150 Qs, 150 Marks, 2 Hours, 1/4th negative marking).",
    "questions": [
      {
        "sec": "Uttarakhand Geography",
        "q": "At which Prayag in Uttarakhand do the Alaknanda and Bhagirathi rivers meet to form the River Ganga?",
        "o": [
          "Rudraprayag",
          "Karnaprayag",
          "Devprayag",
          "Vishnuprayag"
        ],
        "a": "C",
        "exp": "At Devprayag (Tehri Garhwal), Bhagirathi and Alaknanda merge to form the Ganga."
      },
      {
        "sec": "Uttarakhand GK",
        "q": "On which date was Uttarakhand (originally Uttaranchal) carved out of Uttar Pradesh as the 27th state of India?",
        "o": [
          "1 November 2000",
          "9 November 2000",
          "15 November 2000",
          "26 January 2001"
        ],
        "a": "B",
        "exp": "Uttarakhand was formed on 9 November 2000."
      },
      {
        "sec": "Environment",
        "q": "The famous 'Chipko Movement' (1973) for forest conservation began in which district of Uttarakhand?",
        "o": [
          "Nainital",
          "Chamoli",
          "Almora",
          "Haridwar"
        ],
        "a": "B",
        "exp": "Chipko Movement started in Mandal/Reni villages of Chamoli district (with Gaura Devi & Sunderlal Bahuguna)."
      },
      {
        "sec": "Uttarakhand Heritage",
        "q": "'Valley of Flowers National Park' (UNESCO World Heritage Site) is situated in:",
        "o": [
          "Chamoli district",
          "Pithoragarh district",
          "Dehradun district",
          "Uttarkashi district"
        ],
        "a": "A",
        "exp": "Valley of Flowers lies in the West Himalaya region of Chamoli district."
      },
      {
        "sec": "Uttarakhand Geography",
        "q": "Tehri Dam, India's tallest dam, is built across which river?",
        "o": [
          "Alaknanda",
          "Bhagirathi",
          "Yamuna",
          "Kali"
        ],
        "a": "B",
        "exp": "Tehri Dam (260.5 m high) is constructed on the Bhagirathi River."
      },
      {
        "sec": "Uttarakhand Institutions",
        "q": "Where is the Forest Research Institute (FRI) located in Uttarakhand?",
        "o": [
          "Haldwani",
          "Dehradun",
          "Roorkee",
          "Rishikesh"
        ],
        "a": "B",
        "exp": "FRI is a premier forestry institution situated in Dehradun."
      },
      {
        "sec": "Uttarakhand Geography",
        "q": "Which is the highest mountain peak located entirely within Uttarakhand?",
        "o": [
          "Kamet",
          "Nanda Devi",
          "Trishul",
          "Chaukhamba"
        ],
        "a": "B",
        "exp": "Nanda Devi (7,816 m) is the highest peak in Uttarakhand."
      },
      {
        "sec": "Uttarakhand Polity",
        "q": "Where is the High Court of Uttarakhand situated?",
        "o": [
          "Dehradun",
          "Nainital",
          "Haridwar",
          "Gairsain"
        ],
        "a": "B",
        "exp": "The High Court of Uttarakhand is located at Nainital."
      }
    ]
  }
];
