/* ==========================================================================
   EDIT THIS FILE to update the website.
   Save it, upload it again, and the pages change by themselves.
   If you leave something empty (""), it stays hidden on the site.
   ========================================================================== */
window.CLINIC = {

  /* THE TEAM
     name   : shown in all languages. nameKu / nameAr are optional spellings.
     photo  : the file name of a picture in this folder, for example "sarkar.jpg"
     phone  : for example "0770 000 0000"
     A person with no name is not shown. */
  team: {
    doc1:   { name: "Dr. Sarkar", nameKu: "د. سەرکار", nameAr: "", photo: "", phone: "" },
    doc2:   { name: "Dr. Dawan",  nameKu: "", nameAr: "", photo: "dawan.webp", phone: "" },
    doc3:   { name: "Dr. Zhina",  nameKu: "", nameAr: "", photo: "", phone: "" },
    doc4:   { name: "Dr. Przha",  nameKu: "", nameAr: "", photo: "", phone: "" },
    doc5:   { name: "",           nameKu: "", nameAr: "", photo: "", phone: "" },
    groom1: { name: "Baban",      nameKu: "بابان", nameAr: "بابان", photo: "baban-face.webp", phone: "" },
    groom2: { name: "Shkar",      nameKu: "", nameAr: "", photo: "", phone: "" }
  },

  /* TEETH BEFORE AND AFTER (Our Work page)
     The story appears when both photos are filled in. */
  teeth: { before: "", after: "" },

  /* ADDRESS. Empty = the site just says Sulaymaniyah. */
  address: { ku: "", ar: "", en: "" },

  /* OPENING HOURS, 24-hour clock. Used for the hours list and the Open / Closed sign.
     A closed day is "". To test the sign, open contact.html?now=2027-01-01T14:00 */
  hours: {
    sat: "9:00-22:00",
    sun: "9:00-22:00",
    mon: "9:00-22:00",
    tue: "9:00-22:00",
    wed: "9:00-22:00",
    thu: "9:00-22:00",
    fri: "13:00-17:00"
  },

  /* HOLIDAYS when the hospital is closed all day, for example ["2027-03-21", "2027-03-22"] */
  closedDates: [],

  /* SNOW: first and last day, month-day. It starts and stops by itself every year.
     To see it any time, open index.html?snow=1 */
  snow: { from: "12-01", to: "02-29" }
};
