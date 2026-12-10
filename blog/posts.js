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
    "title": "Who gains when a bank's AI learns from its clients?",
    "date": "2026-12-10",
    "url": "who-gains-when-a-banks-ai-learns-from-its-clients.html",
    "summary": "JPMorgan is training foundation models on market data to forecast prices for its trading desks, and it places its advantage in the trading data of its own clients, which no trading firm can buy. This column argues that the returns to such models rise with the size of a dealer's client franchise, so artificial intelligence may strengthen the largest intermediaries.",
    "keywords": [
      "Artificial intelligence",
      "Market making",
      "Order flow",
      "Dealer banks",
      "Tokenised stocks",
      "Financial stability"
    ]
  },
  {
    "title": "Should stock markets ever close?",
    "date": "2026-12-08",
    "url": "should-stock-markets-ever-close.html",
    "summary": "US exchanges began trading stocks 23 hours a day on 6 December 2026, and exchanges in London and Hong Kong are preparing longer sessions of their own. This column argues that a daily close does economic work, because it pools liquidity and gives slower investors time to process the news that firms release after hours.",
    "keywords": [
      "24-hour trading",
      "Market design",
      "Tokenised stocks",
      "Earnings announcements",
      "Retail investors",
      "Liquidity"
    ]
  },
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
