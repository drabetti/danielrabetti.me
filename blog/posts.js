/* ==========================================================================
   The list of blog articles, newest first. The blog page and the "All
   articles" list under every article are drawn from it.

   To add an article, add a block at the TOP of the list. Keep the list strict JSON (keys in
   double quotes, no comma after the last item): the email alerts script reads it as JSON.

     title    the article's name
     date     YYYY-MM-DD
     url      the article's page in this folder ("my-article.html"), or a full
              web address ("https://...") for an article published elsewhere
     summary  one or two sentences shown on the blog page
     keywords a short list of keywords, shown under the article's opening
              paragraph and on the blog page
   ========================================================================== */
window.POSTS = [
  {
    "title": "Is it really the end of Bitcoin?",
    "date": "2026-12-06",
    "url": "is-it-really-the-end-of-bitcoin.html",
    "summary": "Bitcoin lost more than a quarter of its value in three days in early December 2026, after the US government urged a faster move to post-quantum cryptography. This column argues that the fall is consistent with a rise of two to four percentage points in the perceived annual probability of failure, applied to an asset whose value lies entirely in the future.",
    "keywords": [
      "Bitcoin",
      "Quantum computing",
      "Post-quantum cryptography",
      "Blockchain governance",
      "Stablecoins",
      "Tokenisation"
    ]
  }
];
