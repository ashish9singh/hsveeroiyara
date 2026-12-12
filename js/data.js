/**
 * ============================================================================
 * Verified School Identity & Fallback Dataset (js/data.js)
 * ============================================================================
 * Preserves 100% of verified school records from the source website so the
 * portal remains functional offline or before Apps Script deployment.
 */
const DEFAULT_SCHOOL_SETTINGS = {
  schoolNameHi: "सरस्वती विद्या निकेतन, धनरुआ",
  schoolOfficialNameHi: "राजकीयकृत उच्च विद्यालय वीर ओइयारा, धनरुआ (पटना)",
  establishedYear: "1942",
  bsebSecondaryCode: "71109",
  bsebHigherSecondaryCode: "17194",
  udiseCode: "10281301505",
  addressHi: "वीर ओइयारा, धनरुआ, पटना (बिहार) — 804451",
  phoneWhatsApp: "+91 7257805724",
  whatsappDirectUrl: "https://api.whatsapp.com/send/?phone=917257805724&text=Hii",
  whatsappChannelUrl: "https://whatsapp.com/channel/0029Vb6pCEc72WU4Pax9CM35",
  schoolEmail: "hsveer1942@gmail.com",
  enquiryFormUrl: "https://forms.gle/EeJWVP8NGAUwygtr7",
  onlineAdmissionUrl: "https://script.google.com/macros/s/AKfycbxWiRSEJ3GYQxPRqf_Ca-E2i36vOgaYuS_9zLR3HJcKxAYiAk5KTZmbdkNNI5_VHLW2/exec",
  bonafidePortalUrl: "https://ashish9singh.github.io/bseb/",
  filoPortalUrl: "https://script.google.com/macros/s/AKfycbx2KTS5nD3ZwNTVSJon7-YNguJlYHYsPzhJSGjJh6Rf8ZzAdUeVnFrssixdv71u3JUwjQ/exec",
  apaarScriptUrl: "https://script.google.com/macros/s/AKfycbwBgDlMWpbThHqSBKw-tmp9B16S9qonrNb-y3Vd_r-Bo6N6deD9ckwD5So6-S1T-IEP/exec",
  tickerText: "★ कक्षा 9वीं एवं 11वीं (सत्र 2026–27) का बोर्ड पंजीकरण प्रारंभ हो चुका है • परीक्षा फल एवं नामांकन संबंधी सभी अद्यतन 'सूचना' पृष्ठ पर देखें • सितम्बर 2026 परीक्षा की समय-सारणी हेतु 'शैक्षिक → समय-सारणी' पर जाएं।",
  nccUnitInfo: "11 BHR बटालियन एनसीसी (ANO: डॉ. आशीष कुमार)",
  principalNameHi: "प्रधानाध्यापक / प्राचार्य",
  principalTitleHi: "राजकीयकृत उच्च विद्यालय वीर ओइयारा, धनरुआ (पटना)",
  principalMessageHi: "प्रिय विद्यार्थियों एवं अभिभावकों, वर्ष 1942 से स्थापित हमारा विद्यालय केवल पाठ्यपुस्तकों तक सीमित नहीं है, बल्कि संस्कार, अनुशासन, 11 BHR एनसीसी एवं आधुनिक डिजिटल-AI शिक्षा के माध्यम से विद्यार्थियों के सर्वांगीण विकास हेतु संकल्पित है। आइए हम सभी मिलकर उज्ज्वल एवं सशक्त भविष्य का निर्माण करें।",
  schoolTimingHi: "सोमवार – शनिवार: प्रातः 09:30 AM – अपराह्न 04:00 PM (रविवार व राजपत्रित अवकाश बंद)",
  enr9Boys: "176",
  enr9Girls: "198",
  enr10Boys: "169",
  enr10Girls: "161",
  enr11Boys: "129",
  enr11Girls: "144",
  enr12Boys: "174",
  enr12Girls: "133",
  enrollmentStats: {
    boys: 648,
    girls: 636,
    total: 1284
  }
};

const DEFAULT_NOTICES = [
  {
    Notice_ID: "notice-6",
    Notice_Category: "Examination",
    Notice_Title: "कक्षा 9वीं एवं 11वीं के पंजीकरण (Registration) के संबंध में",
    Publish_Date: "2026-09-07",
    Display_Date: "7 सितम्बर 2026",
    Notice_Description:
      "कक्षा 9वीं एवं 11वीं के सभी छात्र-छात्राओं को सूचित किया जाता है कि बोर्ड परीक्षा हेतु आपका पंजीकरण (Registration) प्रारंभ हो चुका है।\nइसके लिए सभी विद्यार्थी अपने संबंधित वर्ग शिक्षक (Class Teacher) से संपर्क कर आवश्यक प्रक्रिया पूरी करें तथा पंजीकरण प्रपत्र प्राप्त करें। अंतिम तिथि का इंतजार न करें।\n\nआज्ञा से,\nप्राचार्य / विद्यालय प्रशासन",
    Attachment_URL: "",
    Is_Published: true,
    Is_Important: true,
    Display_Order: 1
  },
  {
    Notice_ID: "notice-5",
    Notice_Category: "Examination",
    Notice_Title: "कक्षा 10वीं एवं 12वीं की परीक्षा प्रपत्र भरने के संबंध में",
    Publish_Date: "2026-09-03",
    Display_Date: "3 सितम्बर 2026",
    Notice_Description:
      "कक्षा 10वीं एवं 12वीं के सभी छात्र-छात्राओं को सूचित किया जाता है कि उन्हें अपना परीक्षा प्रपत्र (Examination Form) यथाशीघ्र भरना है। सभी विद्यार्थी अपने संबंधित वर्ग शिक्षक से संपर्क कर दिनांक 10 सितम्बर 2026 तक अनिवार्य रूप से परीक्षा प्रपत्र भरना सुनिश्चित करें।\n\nआज्ञा से,\nप्राचार्य",
    Attachment_URL: "",
    Is_Published: true,
    Is_Important: true,
    Display_Order: 2
  },
  {
    Notice_ID: "notice-4",
    Notice_Category: "Examination",
    Notice_Title: "कक्षा 11वीं की इंटरमीडिएट त्रैमासिक परीक्षा के संबंध में",
    Publish_Date: "2026-08-05",
    Display_Date: "5 अगस्त 2026",
    Notice_Description:
      "एतद्द्वारा कक्षा 11वीं के सभी छात्र-छात्राओं को सूचित किया जाता है कि उनकी इंटरमीडिएट त्रैमासिक परीक्षा (सैद्धांतिक), 2026 का आयोजन सितम्बर 2026 में निर्धारित कार्यक्रम के अनुसार किया जाएगा। विस्तृत जानकारी हेतु अपने वर्ग शिक्षक से संपर्क करें।\n\nआज्ञा से,\nपरीक्षा नियंत्रक / प्राचार्य",
    Attachment_URL: "",
    Is_Published: true,
    Is_Important: false,
    Display_Order: 3
  },
  {
    Notice_ID: "notice-3",
    Notice_Category: "Holiday",
    Notice_Title: "चेहल्लुम के अवसर पर विद्यालय में अवकाश सूचना",
    Publish_Date: "2026-08-01",
    Display_Date: "1 अगस्त 2026",
    Notice_Description:
      "सभी विद्यार्थियों, अभिभावकों, शिक्षकों एवं कर्मचारियों को सूचित किया जाता है कि 'चेहल्लुम' के अवसर पर विद्यालय पूर्ण रूप से बंद रहेगा। अगले कार्यदिवस से विद्यालय की सभी कक्षाएं अपने पूर्व निर्धारित समय के अनुसार सुचारू रूप से चलेंगी।\n\nआज्ञा से,\nप्रधानाचार्य",
    Attachment_URL: "",
    Is_Published: true,
    Is_Important: false,
    Display_Order: 4
  },
  {
    Notice_ID: "notice-2",
    Notice_Category: "Urgent",
    Notice_Title: "कक्षा 10वीं एवं 12वीं के घोषणा पत्र (Declaration Form) के संबंध में",
    Publish_Date: "2026-07-24",
    Display_Date: "24 जुलाई 2026",
    Notice_Description:
      "प्रिय कक्षा 10वीं एवं 12वीं के सभी छात्र-छात्राओं, सूचित किया जाता है कि आपका घोषणा पत्र (Declaration Form) विद्यालय में आपके कक्षा शिक्षक/शिक्षिका के पास उपलब्ध है। सभी छात्र-छात्राएँ समय पर घोषणा पत्र प्राप्त कर एवं भरकर जमा करना सुनिश्चित करें।\n– विद्यालय प्रशासन",
    Attachment_URL: "",
    Is_Published: true,
    Is_Important: true,
    Display_Order: 5
  },
  {
    Notice_ID: "notice-1",
    Notice_Category: "General",
    Notice_Title: "हमारे आधिकारिक व्हाट्सएप चैनल से जुड़ें",
    Publish_Date: "2026-07-15",
    Display_Date: "15 जुलाई 2026",
    Notice_Description:
      "अवकाश, परीक्षा समय-सारणी, परीक्षा परिणाम और विद्यालय की सभी महत्वपूर्ण सूचनाओं की त्वरित जानकारी सीधे अपने मोबाइल पर प्राप्त करने के लिए हमारे आधिकारिक व्हाट्सएप चैनल को फॉलो करें।",
    Attachment_URL: "https://whatsapp.com/channel/0029Vb6pCEc72WU4Pax9CM35",
    Action_Label: "चैनल से जुड़ें",
    Is_Published: true,
    Is_Important: false,
    Display_Order: 6
  }
];

const DEFAULT_TEACHERS_AND_CLASSES = [
  { Assignment_ID: "CT-01", Teacher_ID: "TCH-01", Class: "XI",  Stream: "SCIENCE", Stream_Hi: "विज्ञान (Science)", Section: "A",     Class_Teacher_Name: "MD. MUSTAK ANSARI",      Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-02", Teacher_ID: "TCH-02", Class: "XI",  Stream: "SCIENCE", Stream_Hi: "विज्ञान (Science)", Section: "B",     Class_Teacher_Name: "SANJAY KUMAR PRAJAPATI", Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-03", Teacher_ID: "TCH-03", Class: "XI",  Stream: "SCIENCE", Stream_Hi: "विज्ञान (Science)", Section: "C",     Class_Teacher_Name: "PAPPU KUMAR DHARI",      Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-04", Teacher_ID: "TCH-04", Class: "XI",  Stream: "SCIENCE", Stream_Hi: "विज्ञान (Science)", Section: "D&E",   Class_Teacher_Name: "NUSRAT JAHAN",           Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-05", Teacher_ID: "TCH-05", Class: "XI",  Stream: "ARTS",    Stream_Hi: "कला (Arts)",        Section: "Boys",  Class_Teacher_Name: "SANDIP KUMAR PANDIT",    Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-06", Teacher_ID: "TCH-06", Class: "XI",  Stream: "ARTS",    Stream_Hi: "कला (Arts)",        Section: "Girls", Class_Teacher_Name: "PRITY KUMARI",           Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-07", Teacher_ID: "TCH-07", Class: "XII", Stream: "SCIENCE", Stream_Hi: "विज्ञान (Science)", Section: "A",     Class_Teacher_Name: "ANITA KUMARI",           Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-08", Teacher_ID: "TCH-08", Class: "XII", Stream: "SCIENCE", Stream_Hi: "विज्ञान (Science)", Section: "B",     Class_Teacher_Name: "MD. MINHAJUDDIN ANSARI", Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-09", Teacher_ID: "TCH-09", Class: "XII", Stream: "SCIENCE", Stream_Hi: "विज्ञान (Science)", Section: "C",     Class_Teacher_Name: "USHA KIRAN",             Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-10", Teacher_ID: "TCH-10", Class: "XII", Stream: "SCIENCE", Stream_Hi: "विज्ञान (Science)", Section: "D&E",   Class_Teacher_Name: "TRIPTI GUPTA",           Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-11", Teacher_ID: "TCH-11", Class: "XII", Stream: "ARTS",    Stream_Hi: "कला (Arts)",        Section: "Boys",  Class_Teacher_Name: "SANJEEV KUMAR",          Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-12", Teacher_ID: "TCH-12", Class: "XII", Stream: "ARTS",    Stream_Hi: "कला (Arts)",        Section: "Girls", Class_Teacher_Name: "PRIYANKA KUMARI",        Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-13", Teacher_ID: "TCH-13", Class: "X",   Stream: "General", Stream_Hi: "सामान्य (General)", Section: "A",     Class_Teacher_Name: "PRITHVI RAJ CHAUHAN",    Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-14", Teacher_ID: "TCH-14", Class: "X",   Stream: "General", Stream_Hi: "सामान्य (General)", Section: "B",     Class_Teacher_Name: "KUMARI PRIYANKA",        Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-15", Teacher_ID: "TCH-15", Class: "X",   Stream: "General", Stream_Hi: "सामान्य (General)", Section: "C",     Class_Teacher_Name: "AFTAB AHMED",            Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-16", Teacher_ID: "TCH-16", Class: "X",   Stream: "General", Stream_Hi: "सामान्य (General)", Section: "D",     Class_Teacher_Name: "KAVITA KUMARI",          Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-17", Teacher_ID: "TCH-17", Class: "X",   Stream: "General", Stream_Hi: "सामान्य (General)", Section: "E",     Class_Teacher_Name: "SURAJ KUMAR",            Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-18", Teacher_ID: "TCH-18", Class: "IX",  Stream: "General", Stream_Hi: "सामान्य (General)", Section: "A",     Class_Teacher_Name: "ROHIT KUMAR",            Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-19", Teacher_ID: "TCH-19", Class: "IX",  Stream: "General", Stream_Hi: "सामान्य (General)", Section: "B",     Class_Teacher_Name: "NIDHI RANI",             Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-20", Teacher_ID: "TCH-20", Class: "IX",  Stream: "General", Stream_Hi: "सामान्य (General)", Section: "C",     Class_Teacher_Name: "RAVI KUMAR",             Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-21", Teacher_ID: "TCH-21", Class: "IX",  Stream: "General", Stream_Hi: "सामान्य (General)", Section: "D",     Class_Teacher_Name: "ANUPRIYA KUMARI",        Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-22", Teacher_ID: "TCH-22", Class: "IX",  Stream: "General", Stream_Hi: "सामान्य (General)", Section: "E",     Class_Teacher_Name: "ABHA KUMARI",            Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-23", Teacher_ID: "TCH-23", Class: "IX",  Stream: "General", Stream_Hi: "सामान्य (General)", Section: "F",     Class_Teacher_Name: "SWETA BHARTI",           Academic_Year: "2026-27", Is_Active: true },
  { Assignment_ID: "CT-24", Teacher_ID: "TCH-24", Class: "IX",  Stream: "General", Stream_Hi: "सामान्य (General)", Section: "Model", Class_Teacher_Name: "MADHURI KUMARI",         Academic_Year: "2026-27", Is_Active: true }
];

const DEFAULT_TIMETABLE = [
  { Timetable_ID: "TT-01", Class: "IX", Stream: "General", Date_Or_Day: "21.09.2026 (सोमवार)", First_Sitting: "मातृभाषा: 101-हिन्दी, 102-बांग्ला, 103-उर्दू, 104-मैथिली", Second_Sitting: "द्वितीय भारतीय भाषा: 105-संस्कृत, 106-हिन्दी, 107-अरबी, 108-फारसी, 109-भोजपुरी", Is_Active: true },
  { Timetable_ID: "TT-02", Class: "IX", Stream: "General", Date_Or_Day: "22.09.2026 (मंगलवार)", First_Sitting: "112-विज्ञान (09:30 AM – 12:15 PM)", Second_Sitting: "111-सामाजिक विज्ञान (02:00 PM – 04:45 PM)", Is_Active: true },
  { Timetable_ID: "TT-03", Class: "IX", Stream: "General", Date_Or_Day: "23.09.2026 (बुधवार)", First_Sitting: "110-गणित (09:30 AM – 12:45 PM)", Second_Sitting: "113-अंग्रेजी सामान्य (02:00 PM – 05:15 PM)", Is_Active: true },

  { Timetable_ID: "TT-04", Class: "X", Stream: "General", Date_Or_Day: "21.09.2026 (सोमवार)", First_Sitting: "मातृभाषा: 101-हिन्दी, 102-बांग्ला, 103-उर्दू एवं 104-मैथिली", Second_Sitting: "द्वितीय भारतीय भाषा: 105-संस्कृत, 106-हिन्दी, 107-अरबी, 108-फारसी", Is_Active: true },
  { Timetable_ID: "TT-05", Class: "X", Stream: "General", Date_Or_Day: "22.09.2026 (मंगलवार)", First_Sitting: "112-विज्ञान एवं 125-संगीत (दृष्टिबाधित परीक्षार्थियों हेतु)", Second_Sitting: "111-सामाजिक विज्ञान (02:00 PM – 04:45 PM)", Is_Active: true },
  { Timetable_ID: "TT-06", Class: "X", Stream: "General", Date_Or_Day: "23.09.2026 (बुधवार)", First_Sitting: "110-गणित एवं 126-गृह विज्ञान (दृष्टिबाधित परीक्षार्थियों हेतु)", Second_Sitting: "113-अंग्रेजी सामान्य (02:00 PM – 05:15 PM)", Is_Active: true },

  { Timetable_ID: "TT-07", Class: "XI", Stream: "All", Date_Or_Day: "18.09.2026 (शुक्रवार)", First_Sitting: "I.Sc: Physics | I.Com: Entrepreneurship | I.A: Philosophy", Second_Sitting: "I.Sc: Chemistry | I.Com: Accountancy | I.A: Political Science", Is_Active: true },
  { Timetable_ID: "TT-08", Class: "XI", Stream: "All", Date_Or_Day: "19.09.2026 (शनिवार)", First_Sitting: "I.Sc: Mathematics | I.A: Mathematics", Second_Sitting: "I.Sc: Biology | I.Com: Business Studies | I.A: Geography", Is_Active: true },
  { Timetable_ID: "TT-09", Class: "XI", Stream: "All", Date_Or_Day: "21.09.2026 (सोमवार)", First_Sitting: "अनिवार्य भाषा: English (I.Sc / I.Com / I.A)", Second_Sitting: "अनिवार्य भाषा: Hindi (I.Sc / I.Com / I.A)", Is_Active: true },
  { Timetable_ID: "TT-10", Class: "XI", Stream: "All", Date_Or_Day: "22.09.2026 (मंगलवार)", First_Sitting: "चयनित भाषा समूह: Urdu, Maithili, Sanskrit, Pali, Bangla आदि", Second_Sitting: "I.A: Psychology", Is_Active: true },
  { Timetable_ID: "TT-11", Class: "XI", Stream: "All", Date_Or_Day: "23.09.2026 (बुधवार)", First_Sitting: "I.Sc: Agriculture | I.Com: Economics | I.A: Economics", Second_Sitting: "I.A: Sociology", Is_Active: true },

  { Timetable_ID: "TT-12", Class: "XII", Stream: "All", Date_Or_Day: "18.09.2026 (शुक्रवार)", First_Sitting: "I.Sc: Physics | I.Com: Entrepreneurship | I.A: Philosophy", Second_Sitting: "I.Sc: Chemistry | I.Com: Accountancy | I.A: Political Science", Is_Active: true },
  { Timetable_ID: "TT-13", Class: "XII", Stream: "All", Date_Or_Day: "19.09.2026 (शनिवार)", First_Sitting: "I.Sc: Mathematics | I.A: Mathematics", Second_Sitting: "I.Sc: Biology | I.Com: Business Studies | I.A: Geography", Is_Active: true },
  { Timetable_ID: "TT-14", Class: "XII", Stream: "All", Date_Or_Day: "21.09.2026 (सोमवार)", First_Sitting: "अनिवार्य भाषा: English (I.Sc / I.Com / I.A)", Second_Sitting: "अनिवार्य भाषा: Hindi (I.Sc / I.Com / I.A)", Is_Active: true },
  { Timetable_ID: "TT-15", Class: "XII", Stream: "All", Date_Or_Day: "22.09.2026 (मंगलवार)", First_Sitting: "चयनित भाषा समूह: Urdu, Maithili, Sanskrit, Magahi, Bhojpuri", Second_Sitting: "I.A: Psychology", Is_Active: true },
  { Timetable_ID: "TT-16", Class: "XII", Stream: "All", Date_Or_Day: "23.09.2026 (बुधवार)", First_Sitting: "I.Sc: Agriculture | I.Com: Economics | I.A: Economics", Second_Sitting: "I.A: Sociology", Is_Active: true },
  { Timetable_ID: "TT-17", Class: "XII", Stream: "Arts", Date_Or_Day: "24.09.2026 (गुरुवार)", First_Sitting: "I.A: History", Second_Sitting: "I.A: Music", Is_Active: true },
  { Timetable_ID: "TT-18", Class: "XII", Stream: "Arts", Date_Or_Day: "26.09.2026 (शनिवार)", First_Sitting: "I.A: Home Science", Second_Sitting: "— द्वितीय पाली में कोई परीक्षा नहीं —", Is_Active: true }
];

const DEFAULT_FORMS = [
  { Form_ID: "FRM-01", Category: "Class 9", Form_Name: "पंजीकरण प्रपत्र (Registration Form 2026-27)", Form_Description: "PDF डाउनलोड", File_URL: "https://drive.google.com/uc?export=download&id=1dyph6o41OUiEcskaxIvc2em8GzClzYN0", Is_Active: true },
  { Form_ID: "FRM-02", Category: "Class 9", Form_Name: "नामांकन प्रपत्र (Admission Form - Blank)", Form_Description: "आधिकारिक रिक्त प्रपत्र PDF", File_URL: "https://drive.google.com/uc?export=download&id=18ovB0HXtu9zp6m_yQlR8qLZaxo2V0_e8", Is_Active: true },
  { Form_ID: "FRM-03", Category: "Class 10", Form_Name: "परीक्षा प्रपत्र विज्ञप्ति (Exam Form Advt. 2027)", Form_Description: "PDF डाउनलोड", File_URL: "https://drive.google.com/uc?export=download&id=1opCJJx8e1v8eiLkakPpi-boCk4_YIBIY", Is_Active: true },
  { Form_ID: "FRM-04", Category: "Class 10", Form_Name: "पूर्ववर्ती परीक्षा प्रपत्र (Exam Form Ex 2026-27)", Form_Description: "PDF डाउनलोड", File_URL: "https://drive.google.com/uc?export=download&id=1L_B5TrWOh_VCeqYkLJFecjiDVU6X__zj", Is_Active: true },
  { Form_ID: "FRM-05", Category: "Class 11", Form_Name: "पंजीकरण विज्ञप्ति (Registration Advt. 2026-28)", Form_Description: "PDF डाउनलोड", File_URL: "https://drive.google.com/uc?export=download&id=1Zvbr2v6P4O8pEadCqG9Ec3nZlVWWchl0", Is_Active: true },
  { Form_ID: "FRM-06", Category: "Class 11", Form_Name: "पंजीकरण प्रपत्र (कला एवं वाणिज्य - स्वतंत्र)", Form_Description: "PDF डाउनलोड", File_URL: "https://drive.google.com/uc?export=download&id=1RQs9od8JbYXbjd1B1J3eAGzX_LFv_1Rf", Is_Active: true },
  { Form_ID: "FRM-07", Category: "Class 12", Form_Name: "विज्ञान संकाय परीक्षा प्रपत्र (Science Exam Form Ex)", Form_Description: "PDF डाउनलोड", File_URL: "https://drive.google.com/uc?export=download&id=1NMB9Sgp7n4Diwy74gTQSeNPP7xcELRy2", Is_Active: true },
  { Form_ID: "FRM-08", Category: "Class 12", Form_Name: "कला संकाय परीक्षा प्रपत्र (Arts Exam Form Ex)", Form_Description: "PDF डाउनलोड", File_URL: "https://drive.google.com/uc?export=download&id=1dHmeG-FDImtuy2FiL0VdVZ2WRAjaNe9O", Is_Active: true },
  { Form_ID: "FRM-09", Category: "Class 12", Form_Name: "वाणिज्य संकाय परीक्षा प्रपत्र (Commerce Exam Form Ex)", Form_Description: "PDF डाउनलोड", File_URL: "https://drive.google.com/uc?export=download&id=1WauU_zlVibTAgvJeQ2ELXAvRg2MzzIW4", Is_Active: true },
  { Form_ID: "FRM-10", Category: "Office", Form_Name: "FORM SO2: नया छात्र पंजीकरण (कार्यालय)", Form_Description: "PDF डाउनलोड", File_URL: "https://drive.google.com/uc?export=download&id=1c7ZzhclOrnttfhn6LqQnY-vGSRZqmnRY", Is_Active: true }
];

const DEFAULT_QUICK_LINKS = [
  { Link_ID: "QL-01", Link_Title: "BSEB Wala पोर्टल (bsebwala.in)", Link_URL: "https://bsebwala.in/", Link_Description: "बिहार बोर्ड छात्र सेवाएं, बोनाफाइड प्रमाण पत्र एवं शैक्षणिक संसाधन", Category: "School", Icon: "ph-star", Is_Active: true },
  { Link_ID: "QL-02", Link_Title: "बोनाफाइड प्रमाण पत्र पोर्टल", Link_URL: "https://ashish9singh.github.io/bseb/", Link_Description: "तत्काल ऑनलाइन बोनाफाइड प्रमाण पत्र निर्गमन एवं PDF डाउनलोड", Category: "School", Icon: "ph-certificate", Is_Active: true },
  { Link_ID: "QL-03", Link_Title: "APAAR आईडी खोज पोर्टल", Link_URL: "#apaar", Internal_View: "apaar", Link_Description: "12-अंकीय एक राष्ट्र एक छात्र पहचान पत्र खोज एवं सत्यापन", Category: "School", Icon: "ph-identification-card", Is_Active: true },
  { Link_ID: "QL-04", Link_Title: "Filo ऐप छात्र सहायता पोर्टल", Link_URL: "https://script.google.com/macros/s/AKfycbx2KTS5nD3ZwNTVSJon7-YNguJlYHYsPzhJSGjJh6Rf8ZzAdUeVnFrssixdv71u3JUwjQ/exec", Link_Description: "60 सेकंड में लाइव विशेषज्ञ शिक्षक व AI अध्ययन सहायता", Category: "School", Icon: "ph-device-mobile", Is_Active: true },
  { Link_ID: "QL-05", Link_Title: "ऑनलाइन नामांकन आवेदन पोर्टल", Link_URL: "https://script.google.com/macros/s/AKfycbxWiRSEJ3GYQxPRqf_Ca-E2i36vOgaYuS_9zLR3HJcKxAYiAk5KTZmbdkNNI5_VHLW2/exec", Link_Description: "सरस्वती विद्या निकेतन / वीर ओइयारा ऑनलाइन प्रवेश आवेदन", Category: "School", Icon: "ph-user-plus", Is_Active: true },
  { Link_ID: "QL-06", Link_Title: "ई-शिक्षाकोश (e-Shikshakosh)", Link_URL: "https://eshikshakosh.bihar.gov.in/", Link_Description: "बिहार शिक्षा विभाग छात्र एवं शिक्षक उपस्थिति व अभिलेख पोर्टल", Category: "Government", Icon: "ph-database", Is_Active: true },
  { Link_ID: "QL-07", Link_Title: "बिहार विद्यालय परीक्षा समिति (BSEB)", Link_URL: "http://biharboardonline.bihar.gov.in/", Link_Description: "बिहार बोर्ड पटना की आधिकारिक वेबसाइट", Category: "Government", Icon: "ph-bank", Is_Active: true },
  { Link_ID: "QL-08", Link_Title: "OFSS बिहार (कक्षा 11वीं नामांकन)", Link_URL: "https://www.ofssbihar.net/", Link_Description: "इंटरमीडिएट कक्षा 11वीं ऑनलाइन नामांकन पोर्टल", Category: "Government", Icon: "ph-graduation-cap", Is_Active: true },
  { Link_ID: "QL-09", Link_Title: "मेधासॉफ्ट बिहार (छात्रवृत्ति / DBT)", Link_URL: "https://medhasoft.bihar.gov.in/", Link_Description: "साइकिल, पोशाक, छात्रवृत्ति एवं प्रोत्साहन योजना लाभार्थी पोर्टल", Category: "Government", Icon: "ph-currency-inr", Is_Active: true },
  { Link_ID: "QL-10", Link_Title: "e-LOTS डिजिटल पुस्तकालय (SCERT)", Link_URL: "https://scert.bihar.gov.in/", Link_Description: "कक्षा 1 से 12 तक बिहार बोर्ड की ई-पुस्तकें एवं डिजिटल सामग्री", Category: "Government", Icon: "ph-books", Is_Active: true },
  { Link_ID: "QL-11", Link_Title: "राष्ट्रीय छात्रवृत्ति पोर्टल (NSP)", Link_URL: "https://scholarships.gov.in/", Link_Description: "केंद्र एवं राज्य सरकार की छात्रवृत्ति आवेदन वेबसाइट", Category: "Government", Icon: "ph-medal", Is_Active: true }
];

const STUDENT_DEMO_RESULTS = [
  {
    examName: "प्रथम त्रैमासिक परीक्षा प्रगति पत्र (2026)",
    nameHindi: "आरव शर्मा",
    nameEnglish: "AARAV SHARMA",
    verificationCode: "1001",
    rollNo: "05",
    classCode: "IX",
    stream: "General",
    classNameHindi: "कक्षा 9वीं (सेक्शन - A)",
    fatherNameHindi: "श्री मोहन शर्मा",
    dob: "12-04-2011",
    eskId: "ESK98765432",
    penNumber: "PEN12345678",
    marks: { hindi: 88, maths: 95, science: 91, social_science: 84, sanskrit: 89, english: 78 }
  },
  {
    examName: "प्रथम त्रैमासिक परीक्षा प्रगति पत्र (2026)",
    nameHindi: "प्रिया पटेल",
    nameEnglish: "PRIYA PATEL",
    verificationCode: "1002",
    rollNo: "12",
    classCode: "X",
    stream: "General",
    classNameHindi: "कक्षा 10वीं (सेक्शन - B)",
    fatherNameHindi: "श्री राजेश पटेल",
    dob: "25-08-2010",
    eskId: "ESK98765499",
    penNumber: "PEN12345699",
    marks: { hindi: 92, maths: 76, science: 85, social_science: 90, sanskrit: 94, english: 88 }
  },
  {
    examName: "इंटरमीडिएट त्रैमासिक परीक्षा प्रगति पत्र (2026)",
    nameHindi: "रोहित कुमार",
    nameEnglish: "ROHIT KUMAR",
    verificationCode: "1003",
    rollNo: "08",
    classCode: "XI",
    stream: "Science",
    classNameHindi: "कक्षा 11वीं (विज्ञान / I.Sc) सेक्शन - A",
    fatherNameHindi: "श्री दिनेश प्रसाद",
    dob: "14-01-2009",
    eskId: "ESK98765521",
    penNumber: "PEN12345721",
    marks: { hindi: 86, sanskrit: 84, maths: 91, social_science: 88, science: 82, english: 79 }
  }
];

const SYLLABUS_DATABASE = [
  { stream: "9-10", code: "101 / 106", subject: "हिन्दी (मातृभाषा / द्वितीय भाषा)", marks: "100 सैद्धांतिक", units: "गोधूलि भाग 1 व 2 (गद्य एवं काव्य खंड), वर्णिका पूरक पाठ्यपुस्तक तथा हिन्दी व्याकरण" },
  { stream: "9-10", code: "105", subject: "संस्कृत (द्वितीय भारतीय भाषा)", marks: "100 सैद्धांतिक", units: "पीयूषम् भाग 1 व 2, अनुवाद, पत्र-लेखन, अपठित गद्यांश तथा संस्कृत व्याकरण" },
  { stream: "9-10", code: "110", subject: "गणित (Mathematics)", marks: "100 सैद्धांतिक", units: "संख्या पद्धति, बीजगणित, निर्देशांक ज्यामिति, ज्यामिति, त्रिकोणमिति, क्षेत्रमिति एवं सांख्यिकी" },
  { stream: "9-10", code: "112", subject: "विज्ञान (Science)", marks: "80 सैद्धांतिक + 20 प्रायोगिक", units: "भौतिकी (प्रकाश, विद्युत, चुंबकत्व), रसायनशास्त्र (अम्ल-क्षार, धातु, कार्बन), जीवविज्ञान (जैव प्रक्रम, आनुवंशिकता)" },
  { stream: "9-10", code: "111", subject: "सामाजिक विज्ञान (Social Science)", marks: "80 सैद्धांतिक + 20 आंतरिक", units: "इतिहास, भूगोल, राजनीति विज्ञान, अर्थशास्त्र एवं आपदा प्रबंधन" },
  { stream: "9-10", code: "113", subject: "अंग्रेजी (English - अनिवार्य)", marks: "100 सैद्धांतिक", units: "Panorama Part I & II गद्य एवं पद्य, Reading Comprehension, Grammar एवं रचना" },

  { stream: "11-12-sc", code: "117", subject: "भौतिकी (Physics - I.Sc)", marks: "70 सैद्धांतिक + 30 प्रायोगिक", units: "स्थिरवैद्युतिकी, धारा विद्युत, चुंबकत्व, विद्युतचुंबकीय तरंगें, प्रकाशिकी एवं आधुनिक भौतिकी" },
  { stream: "11-12-sc", code: "118", subject: "रसायनशास्त्र (Chemistry - I.Sc)", marks: "70 सैद्धांतिक + 30 प्रायोगिक", units: "भौतिक रसायन (विलयन, वैद्युतरसायन), अकार्बनिक रसायन एवं कार्बनिक रसायन" },
  { stream: "11-12-sc", code: "121", subject: "गणित (Mathematics - I.Sc)", marks: "100 सैद्धांतिक", units: "संबंध एवं फलन, बीजगणित (आव्यूह व सारणिक), कलन (Calculus), सदिश एवं त्रिविमीय ज्यामिति, प्रायिकता" },
  { stream: "11-12-sc", code: "119", subject: "जीवविज्ञान (Biology - I.Sc)", marks: "70 सैद्धांतिक + 30 प्रायोगिक", units: "जनन, आनुवंशिकी एवं विकास, मानव कल्याण में जीवविज्ञान, जैव प्रौद्योगिकी एवं पारिस्थितिकी" },
  { stream: "11-12-sc", code: "105 / 106", subject: "अनिवार्य भाषा (अंग्रेजी एवं हिन्दी)", marks: "100 + 100 सैद्धांतिक", units: "Rainbow Part I/II (अंग्रेजी) एवं दिगंत भाग 1/2 (हिन्दी)" },

  { stream: "11-12-art", code: "321", subject: "इतिहास (History - I.A)", marks: "100 सैद्धांतिक", units: "प्राचीन भारतीय इतिहास, मध्यकालीन भारत तथा आधुनिक भारतीय इतिहास एवं स्वतंत्रता संग्राम" },
  { stream: "11-12-art", code: "322", subject: "राजनीति विज्ञान (Political Science - I.A)", marks: "100 सैद्धांतिक", units: "भारतीय संविधान, समकालीन विश्व राजनीति तथा स्वतंत्र भारत में राजनीति" },
  { stream: "11-12-art", code: "323", subject: "भूगोल (Geography - I.A)", marks: "70 सैद्धांतिक + 30 प्रायोगिक", units: "भौतिक भूगोल के मूल सिद्धांत, भारत: लोग और अर्थव्यवस्था तथा प्रायोगिक मानचित्र कला" },
  { stream: "11-12-art", code: "326", subject: "अर्थशास्त्र (Economics - I.A)", marks: "100 सैद्धांतिक", units: "व्यष्टि अर्थशास्त्र एवं समष्टि अर्थशास्त्र का परिचय" },
  { stream: "11-12-art", code: "324 / 325", subject: "मनोविज्ञान एवं समाजशास्त्र (I.A)", marks: "70/100 सैद्धांतिक", units: "मनोविज्ञान (70 सैद्धांतिक + 30 प्रायोगिक) तथा समाजशास्त्र (100 सैद्धांतिक)" },

  { stream: "11-12-com", code: "220", subject: "लेखाशास्त्र (Accountancy - I.Com)", marks: "100 सैद्धांतिक", units: "वित्तीय लेखांकन, साझेदारी खाते, कंपनी लेखे एवं वित्तीय विवरणों का विश्लेषण" },
  { stream: "11-12-com", code: "219", subject: "व्यावसायिक अध्ययन (Business Studies - I.Com)", marks: "100 सैद्धांतिक", units: "प्रबंध के सिद्धांत, नियोजन, संगठन, निर्देशन, वित्तीय प्रबंध एवं विपणन प्रबंधन" },
  { stream: "11-12-com", code: "218", subject: "उद्यमिता (Entrepreneurship - I.Com)", marks: "70 सैद्धांतिक + 30 प्रायोगिक", units: "उद्यमी अवसर, परियोजना निर्माण, संसाधन मूल्यांकन एवं व्यवसाय प्रबंधन" },
  { stream: "11-12-com", code: "221", subject: "अर्थशास्त्र (Economics - I.Com)", marks: "100 सैद्धांतिक", units: "व्यष्टि एवं समष्टि अर्थशास्त्र, राष्ट्रीय आय, मुद्रा एवं बैंकिंग प्रणाली" },
  { stream: "11-12-com", code: "105 / 106", subject: "अनिवार्य भाषा (अंग्रेजी एवं हिन्दी)", marks: "100 + 100 सैद्धांतिक", units: "Rainbow Part I/II (अंग्रेजी) एवं दिगंत भाग 1/2 (हिन्दी)" }
];

const DEFAULT_TEACHER_PROFILES = [
  { Teacher_ID: "TCH-01", Teacher_Name: "MD. MUSTAK ANSARI", Designation: "उच्च माध्यमिक शिक्षक (+2)", Subject: "भौतिकी / विज्ञान (I.Sc)", Qualification: "M.Sc, B.Ed", Photo_URL: "", Is_Active: true },
  { Teacher_ID: "TCH-02", Teacher_Name: "SANJAY KUMAR PRAJAPATI", Designation: "उच्च माध्यमिक शिक्षक (+2)", Subject: "गणित / विज्ञान (I.Sc)", Qualification: "M.Sc, B.Ed", Photo_URL: "", Is_Active: true },
  { Teacher_ID: "TCH-03", Teacher_Name: "PAPPU KUMAR DHARI", Designation: "उच्च माध्यमिक शिक्षक (+2)", Subject: "रसायनशास्त्र (I.Sc)", Qualification: "M.Sc, B.Ed", Photo_URL: "", Is_Active: true },
  { Teacher_ID: "TCH-04", Teacher_Name: "NUSRAT JAHAN", Designation: "उच्च माध्यमिक शिक्षिका (+2)", Subject: "जीवविज्ञान / विज्ञान (I.Sc)", Qualification: "M.Sc, B.Ed", Photo_URL: "", Is_Active: true },
  { Teacher_ID: "TCH-05", Teacher_Name: "SANDIP KUMAR PANDIT", Designation: "उच्च माध्यमिक शिक्षक (+2)", Subject: "कला संकाय (I.A)", Qualification: "M.A, B.Ed", Photo_URL: "", Is_Active: true },
  { Teacher_ID: "TCH-06", Teacher_Name: "PRITY KUMARI", Designation: "उच्च माध्यमिक शिक्षिका (+2)", Subject: "कला संकाय (I.A)", Qualification: "M.A, B.Ed", Photo_URL: "", Is_Active: true },
  { Teacher_ID: "TCH-07", Teacher_Name: "ANITA KUMARI", Designation: "उच्च माध्यमिक शिक्षिका (+2)", Subject: "विज्ञान संकाय (XII)", Qualification: "M.Sc, B.Ed", Photo_URL: "", Is_Active: true },
  { Teacher_ID: "TCH-08", Teacher_Name: "MD. MINHAJUDDIN ANSARI", Designation: "उच्च माध्यमिक शिक्षक (+2)", Subject: "विज्ञान संकाय (XII)", Qualification: "M.Sc, B.Ed", Photo_URL: "", Is_Active: true },
  { Teacher_ID: "TCH-11", Teacher_Name: "SANJEEV KUMAR", Designation: "उच्च माध्यमिक शिक्षक (+2)", Subject: "कला संकाय (XII)", Qualification: "M.A, B.Ed", Photo_URL: "", Is_Active: true },
  { Teacher_ID: "TCH-13", Teacher_Name: "PRITHVI RAJ CHAUHAN", Designation: "माध्यमिक शिक्षक (IX–X)", Subject: "माध्यमिक शिक्षण", Qualification: "B.Ed", Photo_URL: "", Is_Active: true },
  { Teacher_ID: "TCH-15", Teacher_Name: "AFTAB AHMED", Designation: "माध्यमिक शिक्षक (IX–X)", Subject: "माध्यमिक शिक्षण", Qualification: "B.Ed", Photo_URL: "", Is_Active: true },
  { Teacher_ID: "TCH-18", Teacher_Name: "ROHIT KUMAR", Designation: "माध्यमिक शिक्षक (IX–X)", Subject: "माध्यमिक शिक्षण", Qualification: "B.Ed", Photo_URL: "", Is_Active: true }
];

const DEFAULT_GALLERY = [
  {
    Image_ID: "GAL-01",
    Title: "विद्यालय मुख्य परिसर — वीर ओइयारा (1942)",
    Description: "वर्ष 1942 से स्थापित सरस्वती विद्या निकेतन / राजकीयकृत उच्च विद्यालय वीर ओइयारा का ऐतिहासिक परिसर एवं मुख्य शैक्षणिक भवन।",
    Image_URL: "",
    Category: "Campus",
    Display_Order: 1,
    Is_Active: true
  },
  {
    Image_ID: "GAL-02",
    Title: "11 BHR बटालियन एनसीसी परेड एवं ड्रिल",
    Description: "एएनओ डॉ. आशीष कुमार के नेतृत्व में एनसीसी कैडेट्स का अनुशासित परेड अभ्यास, राष्ट्रगान सलामी एवं कैंप प्रशिक्षण।",
    Image_URL: "",
    Category: "NCC",
    Display_Order: 2,
    Is_Active: true
  },
  {
    Image_ID: "GAL-03",
    Title: "डिजिटल एवं AI स्मार्ट क्लासरूम सत्र",
    Description: "कक्षा 9 से 12 के विद्यार्थियों के लिए इंटरैक्टिव डिजिटल बोर्ड, Filo AI अध्ययन सहायता एवं आधुनिक कंप्यूटर शिक्षण।",
    Image_URL: "",
    Category: "Smart Class",
    Display_Order: 3,
    Is_Active: true
  },
  {
    Image_ID: "GAL-04",
    Title: "स्वतंत्रता दिवस एवं गणतंत्र दिवस समारोह",
    Description: "ध्वजारोहण, सांस्कृतिक कार्यक्रम, भाषण प्रतियोगिता एवं मेधावी छात्र-छात्राओं का सम्मान समारोह।",
    Image_URL: "",
    Category: "Events",
    Display_Order: 4,
    Is_Active: true
  },
  {
    Image_ID: "GAL-05",
    Title: "विज्ञान प्रयोगशाला एवं प्रायोगिक अभ्यास",
    Description: "कक्षा 11वीं एवं 12वीं (I.Sc) के विद्यार्थियों हेतु भौतिकी, रसायनशास्त्र एवं जीवविज्ञान प्रयोगशाला सत्र।",
    Image_URL: "",
    Category: "Smart Class",
    Display_Order: 5,
    Is_Active: true
  },
  {
    Image_ID: "GAL-06",
    Title: "मेगा अभिभावक-शिक्षक बैठक (PTM) एवं सम्मान",
    Description: "त्रैमासिक परीक्षा परिणाम वितरण, छात्र प्रगति समीक्षा एवं अभिभावकों के साथ शैक्षणिक संवाद।",
    Image_URL: "",
    Category: "Events",
    Display_Order: 6,
    Is_Active: true
  }
];
