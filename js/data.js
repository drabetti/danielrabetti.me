/* ==========================================================================
   danielrabetti.me — all site content lives in this file.
   To update the site, edit the lists below and save. No build step.

   Upcoming events move to the archive by themselves once their end date passes.
   ========================================================================== */
(function () {
  "use strict";

  // Academic / policy event:  e(year, title, city, country, { m, role, award, url, loc })
  //   m     = month label (optional)        role  = "Panelist", "Discussant", ...
  //   award = true for a best paper award, or the award's name in quotes
  //   url   = link to the event page
  //   loc   = free-text place when there is no city to put on the globe
  const e = (y, t, city, country, o) =>
    Object.assign({ y, t, city: city || null, country: country || null }, o || {});

  // Photos live in the /assets folder next to index.html.

  window.SITE = {
    profile: {
      name: "Daniel Rabetti",
      email: "rabetti@nus.edu.sg",
      linkedin: "https://www.linkedin.com/in/daniel-rabetti-a7034b1b/",
      scholar: "https://scholar.google.com/citations?user=NlXkQPMAAAAJ&hl=en&oi=ao",
      updated: "December 2026",
    },

    /* ---------------------------------------------------------------- about */
    themes: [
      "Tokenization and real-world assets",
      "Blockchain audit and assurance",
      "Crypto-enabled cybercrime",
      "Digital asset taxation",
      "Digital payments",
      "AI in finance and auditing",
    ],

    marquee: [
      "Financial Times", "Reuters", "Bloomberg", "The Washington Post", "The Straits Times",
      "CNA", "Harvard Business School", "CGTN", "Goldman Sachs", "Yahoo Finance",
      "Globes", "The Marker",
    ],

    /* --------------------------------------------------------------- papers */
    // Published papers, newest first, shown in the Research section of the CV page (after Highlights).
    // notes are optional short labels.
    papers: [
      {
        year: 2026, journal: "Journal of Accounting & Economics",
        title: "Auditing Smart Contracts",
        coauthors: "Wayne Landsman, Evgeny Lyandres, Edward Maydew, and Che Zhang",
        notes: ["JAE Conference Issue", "Presented at the 2025 JAE Conference"],
        url: "https://www.sciencedirect.com/science/article/abs/pii/S0165410126000546",
      },
      {
        year: 2025, journal: "Management Science",
        title: "Trading Volume Manipulation and Competition Among Centralized Crypto Exchanges",
        coauthors: "Dan Amiram and Evgeny Lyandres",
        url: "https://pubsonline.informs.org/doi/10.1287/mnsc.2021.02903",
      },
      {
        year: 2025, journal: "Management Science",
        title: "An Anatomy of Crypto-Enabled Cybercrimes",
        coauthors: "Lin William Cong, Campbell R. Harvey, and Zong-Yu Wu",
        notes: ["Featured in the Financial Times"],
        url: "https://pubsonline.informs.org/doi/abs/10.1287/mnsc.2023.03691",
      },
      {
        year: 2024, journal: "Journal of International Business Studies",
        title: "International Business and Decentralized Finance",
        coauthors: "Campbell R. Harvey",
        notes: ["Perspective, Editor’s Choice"],
        url: "https://link.springer.com/article/10.1057/s41267-024-00705-7",
      },
      {
        year: 2023, journal: "Journal of Accounting & Economics",
        title: "Tax-Loss Harvesting with Cryptocurrencies",
        coauthors: "Lin William Cong, Wayne Landsman, and Edward Maydew",
        notes: ["Presented at the 2022 JAE Conference", "Featured in The Tax Adviser (AICPA)"],
        url: "https://www.sciencedirect.com/science/article/pii/S0165410123000319",
      },
      {
        year: 2022, journal: "Management Science",
        title: "Initial Coin Offering (ICO) Success and Post-ICO Performance",
        coauthors: "Evgeny Lyandres and Berardino Palazzo",
        url: "https://pubsonline.informs.org/doi/abs/10.1287/mnsc.2022.4312",
      },
      {
        year: 2022, journal: "Journal of Accounting Research",
        title: "Coins for Bombs: The Predictive Ability of On-Chain Transfers for Terrorist Attacks",
        coauthors: "Dan Amiram and Bjorn Jorgensen",
        notes: ["Presented at the 2021 JAR Conference", "Top 10 most cited paper in JAR, 2022–2023"],
        url: "https://onlinelibrary.wiley.com/doi/full/10.1111/1475-679X.12430",
      },
    ],

    /* ----------------------------------------------------------- highlights */
    // span = card width on a 12-column grid (desktop)
    // feature: true = a full-width card at the top;  tag = a small label such as "New"
    highlights: [
      {
        // added 17 Dec 2026 as the first card; Yahoo Finance, 23 Sep 2026 (byline Jake FitzGerald, 24/7 Wall St.), names all three authors
        kind: "Press", org: "Yahoo Finance", feature: true,
        title: "Companies Beat Earnings 75.9% of the Time. Analysts Predicted 43.9%. Betting Against Them Would Have Won",
        note: "Yahoo Finance article on Beating the Earnings Game, with Jiaqi Shao and Che Zhang. Companies cleared Wall Street's earnings bar 76% of the time, against the 44% implied by the analyst consensus.",
        links: [
          ["Read the article", "https://finance.yahoo.com/markets/stocks/articles/companies-beat-earnings-75-9-221857773.html"],
          ["Paper", "https://papers.ssrn.com/sol3/papers.cfm?abstract_id=6649938"],
        ],
      },
      {
        // 29 Dec 2026 (he called it important): written question E-004015/2026 (6 Oct 2026, four ECR MEPs) cites the NBER
        // paper in its footnote; the Commission answered on 11 Dec 2026 (Commissioner Sikela). Both read on europarl.europa.eu.
        kind: "Policy", org: "European Parliament", feature: true, tag: "New",
        title: "Use of Cryptocurrency to Divert EU Development Aid",
        note: "In October 2026, four Members of the European Parliament based a formal inquiry to the European Commission on Crypto Capture of Foreign Aid. The Commission answered in December 2026 that blockchain analysis and other financial-forensic tools help trace EU funds and suspend or recover payments where there is evidence of diversion.",
        links: [
          ["Formal inquiry", "https://www.europarl.europa.eu/doceo/document/E-10-2026-004015_EN.html"],
          ["Commission answer", "https://www.europarl.europa.eu/doceo/document/E-10-2026-004015-ASW_EN.pdf"],
          ["Paper", "https://www.nber.org/papers/w35655"],
        ],
      },
      {
        // ARCHIVED (December 2026, for now): `archived: true` keeps this card off the page. Delete that line to bring it back.
        archived: true,
        kind: "Policy", org: "U.S. SEC", feature: true, tag: "New",
        title: "Comment Letter on 24-Hour Trading and Tokenized Stocks",
        note: "Submitted to the U.S. Securities and Exchange Commission in December 2026 with Wayne Landsman, Edward Maydew, and Che Zhang. The letter presents evidence from tokenized U.S. stocks on who gains and who pays when investors can trade around the clock.",
        links: [
          ["Read the letter", "https://www.sec.gov/comments/4-913/4913-1176259-4171606.pdf"],
          ["SEC comment file", "https://www.sec.gov/rules-regulations/public-comments/4-913"],
        ],
      },
      {
        kind: "Talk", org: "MIT", span: 7,
        title: "Financial Regulation in an Era of Innovation and Disruption",
        note: "Presented at MIT, Cambridge, Massachusetts, USA.",
        links: [
          ["Event", "https://mitsloan.mit.edu/events/2026-10-29-financial-regulation-era-innovation-and-disruption#featured-speakers"],
          ["YouTube", "https://www.youtube.com/watch?v=_A67UmJ8vZY"],
          ["LinkedIn", "https://www.linkedin.com/posts/daniel-rabetti-a7034b1b_mit-finance-tokenization-ugcPost-7530156523420061696-olHO/"],
          // 23 Dec: the MIT GCFP brief (17 Dec 2026) on this talk's paper, by Lin, Prasad, Rabetti and Zhang
          ["MIT brief", "https://mitsloan.mit.edu/centers-initiatives/mit-gcfp/does-monetary-policy-reach-chain-dollars-its-complicated"],
          ["NBER", "https://www.nber.org/papers/w35412"],
        ],
      },
      {
        kind: "Policy", org: "Wharton", span: 5,
        title: "Tokenizing Real-World Assets",
        note: "Policy roundtable at the Wharton Future of Finance Initiative.",
        links: [
          ["Webinar", "https://www.youtube.com/watch?v=rcFVqWyaC9I"],
          ["Paper", "https://wifpr.wharton.upenn.edu/wp-content/uploads/2026/05/WIFPR-Tokenizing-Real-World-Assets-Cong-Mayer-and-Rabetti.pdf"],
        ],
      },
      {
        kind: "Press", org: "Harvard Working Knowledge", span: 5,
        title: "Crypto Is Growing Up. Are Companies Ready?",
        note: "Harvard Working Knowledge article.",
        links: [["Read the article", "https://www.library.hbs.edu/working-knowledge/crypto-is-growing-up-are-companies-ready"]],
      },
      {
        kind: "Paper", org: "Journal of Accounting & Economics", span: 7, tag: "New",
        title: "Auditing Smart Contracts",
        note: "Now published in the Journal of Accounting & Economics, Conference Issue. Presented at the 2025 JAE Conference, Wharton, Pennsylvania, USA.",
        links: [
          ["Paper", "https://www.sciencedirect.com/science/article/abs/pii/S0165410126000546"],
          ["LinkedIn", "https://www.linkedin.com/feed/update/urn:li:activity:7534997701310992384/"],
          ["Conference", "https://accounting.wharton.upenn.edu/jae-2025/"],
          ["YouTube", "https://www.youtube.com/watch?v=lhPiPTtqKo0&t=450s"],
        ],
      },
      {
        kind: "Award", org: "SFS Cavalcade", span: 4,
        title: "Best Paper in Corporate Finance",
        note: "Award at the SFS Cavalcade.",
        links: [["SFS Cavalcade", "https://sfs.org/cavalcade-best-paper-in-corporate-finance/"]],
      },
      {
        kind: "Panel", org: "EAA · AAA", span: 4,
        title: "Panelist at the 2026 EAA and 2026 AAA",
        note: "EAR Digital Assets in Prague, Czech Republic, and Crypto Assets in Las Vegas, USA.",
        links: [
          ["2026 EAA", "https://eaa-online.org/congress-2026/"],
          ["2026 AAA", "https://aaahq.org/Meetings/2026/AAA-Global-Connect"],
        ],
      },
      {
        kind: "Teaching", org: "NUS Executive Education", span: 4,
        title: "AI for Finance Leaders",
        note: "Program Director, NUS Executive Education.",
        links: [
          ["Programme", "https://executive-education.nus.edu.sg/programmes/ai-agent-for-finance/"],
          ["LinkedIn", "https://www.linkedin.com/feed/update/urn:li:activity:7534601268183359489/"],
        ],
      },
      {
        kind: "Teaching", org: "PwC", span: 4,
        title: "Audit Analytics",
        note: "Joint lecture with PwC.",
        links: [["LinkedIn", "https://www.linkedin.com/feed/update/urn:li:activity:7447122454138847232/"]],
      },
      {
        kind: "Award", org: "Journal of Accounting Research", span: 4,
        title: "Top 10 Most Cited Papers",
        note: "Awarded by the Journal of Accounting Research.",
        links: [["LinkedIn", "https://www.linkedin.com/feed/update/urn:li:activity:7304229377645391873/"]],
      },
      {
        kind: "Policy", org: "U.S. Congress", span: 4,
        title: "Taxation of Digital Assets",
        note: "Scholars' response to the U.S. Congress's Request for Information.",
        links: [["Read the response", "https://scholarship.law.slu.edu/cgi/viewcontent.cgi?article=1708&context=faculty"]],
      },
    ],

    /* ---------------------------------------------------------------- media */
    press: [
      { outlet: "Yahoo Finance", title: "Companies Beat Earnings 75.9% of the Time. Analysts Predicted 43.9%. Betting Against Them Would Have Won", url: "https://finance.yahoo.com/markets/stocks/articles/companies-beat-earnings-75-9-221857773.html" },
      { outlet: "Financial Times", title: "Bitcoin is great (for systemic theft of aid money)", url: "https://www.ft.com/content/38d95298-8b9b-486a-96d3-0c6616972abb" },
      // 29 Dec: European Parliament written question E-004015/2026 (6 Oct 2026) cites the paper; the Commission answered on 11 Dec 2026
      { outlet: "European Parliament", kind: "Cited", title: "Formal inquiry by four MEPs, “Use of cryptocurrency to divert EU development aid” (E-004015/2026), cites Crypto Capture of Foreign Aid; the European Commission answered in December 2026", url: "https://www.europarl.europa.eu/doceo/document/E-10-2026-004015_EN.html" },
      // The Straits Times, 22 Dec 2026, Opinion (byline Daniel Rabetti); the paper's own Chinese edition is in coverage
      { outlet: "The Straits Times", kind: "Opinion", title: "Wall Street never sleeps. Neither will AI trading agents", url: "https://www.straitstimes.com/opinion/wall-street-never-sleeps-neither-will-ai-trading-agents" },
      // The Straits Times, 17 Oct 2026, Opinion pB2-B3 (byline Daniel Rabetti); linked to the NUS News copy of the print page
      { outlet: "The Straits Times", kind: "Opinion", title: "You can transfer money in seconds, so why do some house purchases still require paper?", url: "https://news.nus.edu.sg/you-can-transfer-money-in-seconds-so-why-do-some-house-purchases-still-require-paper/" },
      // 17 Feb 2026, quotes Daniel; the part of the page that is free to read stops before the quote
      { outlet: "South China Morning Post", title: "What is tokenised gold and why are financial institutions and investors looking at it?", url: "https://www.scmp.com/business/cryptocurrency/article/3343695/what-tokenised-gold-and-why-are-financial-institutions-and-investors-looking-it" },
      // added December 2026; each one checked against its own page
      { outlet: "Jackson Hole Economic Policy Symposium", kind: "Cited", title: "Darrell Duffie, “Tokenized Finance and The Perimeter of Central Banking”, cites Digital Safe Havens: The Economics of Tokenized Treasuries", url: "https://www.kansascityfed.org/documents/18556/duffie.pdf" },
      // 27 Dec: IMF Working Paper 25/185 (19 Sep 2025); its revised version cites four of the papers (references read on the IMF eLibrary)
      { outlet: "International Monetary Fund", kind: "Cited", title: "Itai Agur and Alexander Copestake, “Optimal Policy for Financial Market Tokenization” (Working Paper 25/185), cites Tokenized Stocks, Tokenized Gold, Digital Safe Havens and Centralized Governance in Decentralized Organizations", url: "https://www.imf.org/en/publications/wp/issues/2025/09/19/optimal-policy-for-financial-market-tokenization-570540" },
      { outlet: "European Central Bank, Financial Stability Review", kind: "Cited", title: "“Towards a framework for assessing systemic cyber risk” cites An Anatomy of Crypto-Enabled Cybercrimes", url: "https://www.ecb.europa.eu/press/financial-stability-publications/fsr/special/html/ecb.fsrart202211_03~9a8452e67a.en.html" },
      { outlet: "24/7 Wall St.", title: "Polymarket Bettors Called Earnings Right 78.5% of the Time. Wall Street Analysts Managed 43.7%", url: "https://247wallst.com/personal-finance/2026/09/21/polymarket-bettors-called-earnings-right-78-5-of-the-time-wall-street-analysts-managed-43-7/" },
      { outlet: "Financial Advisor Magazine", title: "Can Prediction Markets Beat Wall Street Analysts? The Evidence Says Yes", url: "https://www.fa-mag.com/news/can-prediction-markets-beat-wall-street-analysts--the-evidence-says-yes-and-by-a-lot-87889.html" },
      { outlet: "U.S. House Financial Services Committee", kind: "Testimony", title: "Tokenization and the Future of Securities: Blockchain Association testimony cites Tokenized Stocks", url: "https://docs.house.gov/meetings/BA/BA00/20260325/119103/HHRG-119-BA00-Wstate-MersingerS-20260325.pdf" },
      { outlet: "Ondo Finance, letter to the U.S. SEC", kind: "Cited", title: "Comment letter on Regulation NMS (File No. S7-2026-20) cites Tokenized Stocks and Tokenizing Real-World Assets", url: "https://www.sec.gov/comments/S7-2026-20/s7202620-999039-3151768.pdf" },
      // 2 Jan 2027: written submission to the SEC Crypto Task Force (paper dated 26 Oct 2025); cites the Management Science
      // paper on p. 3, again in its data section and in its references
      { outlet: "U.S. SEC Crypto Task Force", kind: "Cited", title: "Gustavo Schwenkler, Aakash Shah and Darren Yang, “Aggregate Confusion in Crypto Market Data” (written submission), cites Trading Volume Manipulation and Competition Among Centralized Crypto Exchanges", url: "https://www.sec.gov/about/crypto-task-force/written-submission/gustavo-schwenkler-santa-clara-university" },
      { outlet: "The Chosun Ilbo", kind: "Korean", title: "Gold coins grow fast as gold prices rise: “More convenient than ETFs, and traded 24 hours a day” (on Tokenized Gold)", url: "https://www.chosun.com/economy/economy_general/2026/01/07/CG57U6MYXRCRBEPXTBV46TMTI4/" },
      { outlet: "Accounting and Business (ACCA)", title: "Cryptocurrency challenges for accountants", url: "https://abmagazine.accaglobal.com/global/articles/2025/oct/business/cryptocurrency-challenges-for-accountants.html" },
      { outlet: "The Tax Adviser (AICPA)", title: "Academic research sheds light on important tax matters (on Tax-Loss Harvesting with Cryptocurrencies)", url: "https://www.thetaxadviser.com/issues/2024/aug/academic-research-sheds-light-on-important-tax-matters/" },
      { outlet: "The Straits Times", kind: "Opinion", title: "The Visa story is not about layoffs but about two revolutions", url: "https://www.straitstimes.com/opinion/the-visa-story-is-not-about-layoffs-but-about-two-revolutions" },
      { outlet: "Financial Times", title: "An anatomy of crypto-enabled cyber crime", url: "https://www.ft.com/content/52ba7c98-e7c2-4420-960b-6cb540138079" },
      { outlet: "Harvard Working Knowledge", title: "Crypto Is Growing Up. Are Companies Ready?", url: "https://www.library.hbs.edu/working-knowledge/crypto-is-growing-up-are-companies-ready" },
      { outlet: "The Straits Times", kind: "Opinion", title: "Cashless but confusing: Can Singapore fix its digital payments system?", url: "https://www.straitstimes.com/opinion/cashless-but-confusing-can-singapore-fix-its-digital-payments-system" },
      { outlet: "Bloomberg", kind: "Newsletter", title: "Bloomberg Crypto, highlights", url: "https://www.bloomberg.com/news/newsletters/2022-08-25/korea-no-longer-runs-on-terra" },
      { outlet: "The Washington Post", title: "Few crypto gains appear on tax returns. That’s changing — but not this year.", url: "https://www.washingtonpost.com/business/2022/12/29/cryptocurrency-taxes/" },
      { outlet: "The Straits Times", kind: "Opinion", title: "What PayNow’s alias removal really signals", url: "https://www.straitstimes.com/opinion/what-paynows-alias-removal-really-signals" },
      { outlet: "CNA", kind: "Commentary", title: "How financial influencers can make or break investment platforms like Chocolate Finance", url: "https://www.channelnewsasia.com/commentary/chocolate-finance-investment-digital-bank-run-influencer-5049141" },
      { outlet: "Harvard Working Knowledge", title: "Blockchain’s Promise to Democratize Investor Power Faces Its First Real Tests", url: "https://www.library.hbs.edu/working-knowledge/blockchains-promise-to-democratize-investor-power-faces-first-real-tests" },
      { outlet: "The Straits Times", kind: "Opinion", title: "Could Apple’s Tap to Pay be a game changer for hawkers?", url: "https://www.straitstimes.com/opinion/could-apples-tap-to-pay-be-a-game-changer-for-hawkers" },
      { outlet: "The Straits Times", kind: "Life", title: "The crypto bros are back: ‘The hubris never really left’", url: "https://www.straitstimes.com/life/the-crypto-bros-are-back-the-hubris-never-really-left" },
      { outlet: "CGTN", title: "Expert: Dialogue is the best solution for EU-China markets", url: "https://news.cgtn.com/news/2024-10-06/Expert-Dialogue-is-the-best-solution-for-EU-China-markets-1xtJiMbxtN6/p.html" },
    ],

    social: [
      { title: "Auditing Smart Contracts", note: "now published in the Journal of Accounting & Economics", links: [["LinkedIn", "https://www.linkedin.com/feed/update/urn:li:activity:7534997701310992384/"]] },
      { title: "AI for Finance Leaders", note: "the inaugural edition at NUS Business School", links: [["LinkedIn", "https://www.linkedin.com/feed/update/urn:li:activity:7534601268183359489/"]] },
      { title: "Which countries use Claude AI the most?", links: [["LinkedIn", "https://www.linkedin.com/feed/update/urn:li:activity:7439322457804656640/"]] },
      // 2 Jan 2027: LinkedIn 2 = Arman Khaledian's summary of the paper (3 Feb 2026, names all five authors, links SSRN)
      { title: "Tokenized Stocks", links: [["LinkedIn 1", "https://www.linkedin.com/feed/update/urn:li:activity:7438916528798060545/"], ["LinkedIn 2", "https://www.linkedin.com/posts/armankhaledian_%3F%3F%3F%3F%3F%3F%3F%3F%3F-%3F%3F%3F%3F%3F%3F-%3F%3F%3F%3F%3F-activity-7424400905317531648-6s2Q"]] },
      {
        title: "Tokenized Gold",
        links: [
          ["LinkedIn 1", "https://www.linkedin.com/posts/camharvey_while-traditional-exchanges-comex-were-activity-7434312163248406529-IcAz/"],
          ["LinkedIn 2", "https://www.linkedin.com/posts/camharvey_on-january-30-2026-gold-plunged-by-11-activity-7424114526188392448-xxPH/"],
          ["YouTube", "https://www.youtube.com/watch?v=Z-P8p2NeJDY&t=11s"],
          ["X", "https://x.com/Monetary_Metals/status/2031037970468180348"],
        ],
      },
      { title: "AI and the Future of Auditing", note: "with OCBC", links: [["LinkedIn", "https://www.linkedin.com/posts/daniel-rabetti-a7034b1b_fantastic-day-today-in-our-nus-audit-analytics-activity-7437091609256808448-6xk_/"]] },
      { title: "The Future of Digital Payments in Singapore", note: "with the CEO of NETS", links: [["LinkedIn", "https://www.linkedin.com/feed/update/urn:li:activity:7437389211915251712/"]] },
    ],

    chinese: [
      // 27 Dec: EventPriced (Taiwan, 14 Oct 2026) on Polymarket and TSMC earnings; cites Beating the Earnings Game (469 firm-quarters) and links SSRN 6649938
      { title: "Polymarket 能幫你判斷台股嗎？從台積電法說看事件機率與股價反應", url: "https://eventpriced.com/prediction-markets/taiwan-stocks/" },
      // 21 Dec: Weibo post (17 Jul 2026, on Sina) by the finance blogger 包特_ExpEcon on Tokenized Stocks, with the full citation
      { title: "股票链上token的信息效应", url: "https://www.sina.cn/news/detail/5321461227062041.html" },
      { title: "2025金融研究协会亚太会议成功举办", url: "https://news.qq.com/rain/a/20251215A02FZZ00" },
      { title: "MS最新论文 | 从诈骗到跑路：剖析层出不穷的加密货币网络犯罪", url: "https://mp.weixin.qq.com/s/GU2X_whXflpD4kjmq8XC1A" },
      { title: "块链取证：揭示加密货币的黑暗面", url: "https://mp.weixin.qq.com/s/4w2KzhZ6EJEZLS7RsTRJcQ" },
    ],

    // [name, url]  (url may be null)
    coverage: [
      // 2 Jan 2027: Global Risk Institute report "Privacy-Enhanced Payment Systems" (18 Feb 2026; Capponi, Lee of the
      // New York Fed, and Zhu) cites An Anatomy of Crypto-Enabled Cybercrimes on pp. 3 and 9; KMA Files, "Part 3: The
      // Future of Tokenisation" (Kavita Maharaj-Alexander, 5 Dec 2026), cites Tokenizing Real-World Assets throughout
      ["Global Risk Institute", "https://globalriskinstitute.org/publication/privacy-enhanced-payment-systems/"],
      ["KMA Files", "https://kmafiles.com/94"],
      // added December 2026
      // 16 Dec: TechFlow (English) and PANews (Chinese) reprint the Straits Times "crypto bros" article of 9 Aug 2025;
      // Global Business & Finance Magazine reprints the VoxEU column on Crypto Capture of Foreign Aid
      // 17 Dec: Yes No Odds (6 Oct 2026) examines Beating the Earnings Game against its beat-rate baseline (names all
      // three authors; critical in tone, so History only); AOL reprints the 24/7 Wall St. article of 21 Sep 2026
      // 18 Dec: industry pieces that discuss the papers (company blogs and a report, so History only): Ondo Finance blog
      // (9 Apr 2026) and Treasures Finance (SK Kim, 27 May and 6 Jun 2026) on Tokenized Stocks, naming all five authors;
      // GlobalStake and Kautz-Uible Cryptoeconomics Lab, Ethereum Report October 2025 (14 Nov 2025), on Trading Volume Manipulation
      // 19 Dec: BlockWeeks (12 Aug 2025) is a third reprint of the Straits Times "crypto bros" article, in the
      // TechFlow Chinese translation (quotes him by name); listed with TechFlow and PANews
      // 27 Dec: finexpert newsletter of 1 May 2026 lists Tokenized Gold (four authors, abstract, SSRN link); the older
      // "FinExpert" entry below is its Dec 2022 newsletter on Crypto-Enabled Cybercrimes
      ["FinExpert (2026)", "https://www.finexpert.info/newsletter/newsletter-may126"],
      // 25 Dec: the Straits Times' own Chinese edition (22 Dec 2026, machine translated with AI Singapore's SEA-LION) of his
      // column "Wall Street never sleeps"; Cryptela (21 Dec 2026) discusses the Wharton paper Tokenizing Real-World Assets
      // and links it (authors named only in the linked file)
      ["The Straits Times (Chinese edition)", "https://www.straitstimes.com/zh-hans/opinion/wall-street-never-sleeps-neither-will-ai-trading-agents"],
      ["Cryptela", "https://www.cryptela.com/blog/real-world-asset-tokenization"],
      ["BlockWeeks", "https://blockweeks.com/article/155122"],
      ["Ondo Finance", "https://ondo.finance/blog/extending-us-markets-reach"],
      ["Treasures Finance", "https://treasures.io/blog/tokenized-stocks-weekend-trading"],
      ["Treasures Finance (Ondo case study)", "https://treasures.io/blog/ondo-tokenized-stocks"],
      ["GlobalStake and Kautz-Uible Cryptoeconomics Lab", "https://globalstake.io/mini-reports/ethereum-report-october-2025/"],
      ["Yes No Odds", "https://www.yesnoodds.com/insights/polymarket-earnings-accuracy-versus-analysts"],
      ["AOL", "https://www.aol.com/articles/polymarket-bettors-called-earnings-78-221401000.html"],
      ["Global Business & Finance Magazine", "https://gbfinancemag.com/crypto-capture-of-foreign-aid/"],
      ["TechFlow", "https://techflowpost.com/en-US/article/27532"],
      ["PANews", "https://www.panewslab.com/zh/articles/e7f5e651-3bdc-48fc-96fe-699f9e992e9f"],
      ["TaxProf Blog (2023)", "https://taxprofblog.aals.org/2023/09/29/2023_10_3731_common-sense-recommendations-for-the-application-of-tax-law-to-digital-assets/"],
      ["The FinReg Blog (Duke)", "https://sites.duke.edu/thefinregblog/2024/04/24/recommendations-for-the-application-of-tax-law-to-digital-assets/"],
      ["Bank Policy Institute", "https://bpi.com/research-exchange-august-2026/"],
      ["Qatar Tribune", "https://www.qatar-tribune.com/article/220266/business/tokenised-gold-emerges-as-global-hedge-amid-market-volatility"],
      ["MONARK (letter to the U.S. SEC)", "https://www.sec.gov/comments/4-927/4927-1073299-3717506.pdf"],
      ["TaxProf Blog (2022)", "https://taxprofblog.aals.org/2022/04/28/tax-loss-harvesting-with-cryptocurrencies/"],
      ["Wealth Strategies Journal", "https://wealthstrategiesjournal.com/2022/05/03/lin-william-cong-wayne-r-landsman-edward-l-mayday-daniel-rabetti-tax-loss-harvesting-with-cryptocurrencies-february-17-2022/"],
      ["Financial Advisor Magazine", "https://www.fa-mag.com/news/can-prediction-markets-beat-wall-street-analysts--the-evidence-says-yes-88330.html"],
      ["Bob Pisani", "https://bobpisani.substack.com/p/wisdom-of-the-crowds-prediction-markets"],
      ["Larry Swedroe", "https://larryswedroe.substack.com/p/my-new-financial-advisor-article"],
      ["Morgan Lewis (PLI treatise)", "https://www.morganlewis.com/-/media/files/publication/outside-publication/chapter/2026/chapter46_mutual_fund_regulation_xml.pdf"],
      ["CXO Advisory", "https://www.cxoadvisory.com/fundamental-valuation/prediction-markets-are-better-than-humans-as-earnings-analysts/"],
      ["QuantSeeker", "https://www.quantseeker.com/p/weekly-research-recap-a23"],
      ["Crypto Economy", "https://crypto-economy.com/prediction-markets-outperform-wall-street/"],
      ["investire.biz", "https://investire.biz/analisi-previsioni-ricerche/azioni/azioni-okta-i-conti-dell1-dicembre-sono-gia-vinti"],
      ["TokenPost", "https://tokenpost.com/news/insights/21633"],
      ["Bull Run Flash", "https://bullrunflash.com/2026/11/26/what-a-tokenized-stock-price-meant-while-us-exchanges-were-closed-for-thanksgiving/"],
      ["The Straits Times", "https://www.straitstimes.com/opinion/could-apples-tap-to-pay-be-a-game-changer-for-hawkers"],
      ["Harvard Working Knowledge", "https://www.library.hbs.edu/working-knowledge/crypto-is-growing-up-are-companies-ready"],
      ["ZeroHedge", "https://www.zerohedge.com/news/2026-03-09/while-comex-slept-tokenized-gold-revealed-signal"],
      ["CGTN TV Global Watch", "https://www.cgtn.com/tv"],
      ["Policy Commons", "https://policycommons.net/artifacts/3370801/an-anatomy-of-crypto-enabled-cybercrimes/4169569/"],
      ["NUS FinTech Lab Innovation Lab Crawl", "https://fintechlab.nus.edu.sg/nus-fintech-lab-innovation-lab-crawl/"],
      ["Accounting Today", "https://www.accountingtoday.com/news/cybercriminals-starting-to-mimic-corporate-structures-to-launch-more-sophisticated-attacks"],
      ["Bloomberg Opinion", "https://www.bloomberg.com/opinion/articles/2022-09-07/does-elon-musk-know-how-mergers-work"],
      ["Thalēs | Alternative Intelligence", null],
      ["Science Blog", "https://scienceblog.com/533427/unraveling-how-cybercriminals-extort-businesses-worldwide/"],
      ["Bolly Inside", "https://www.bollyinside.com/news/anatomy-of-cybercrime-facilitated-by-cryptocurrencies/"],
      ["CourseHero", "https://www.coursehero.com/file/221206888/SSRN-id4188661pdf/"],
      ["Yahoo", "https://www.yahoo.com/video/dps-cyber-security-crypto-recovery-210226026.html"],
      ["Duke Fuqua Insights", "https://www.fuqua.duke.edu/duke-fuqua-insights/cam-harvey-unraveling-how-cybercriminals-extort-businesses-worldwide"],
      ["Telfer School of Management", "https://telfer.uottawa.ca/en/events/202303211430-telfer-research-seminar-series-and-centre-for-a-responsible-wealth-transition-daniel-rabetti/"],
      ["Columbia Engineering", "https://godigital.engineering.columbia.edu/content/talk-details-4242023"],
      ["FinExpert", "https://www.finexpert.info/newsletter/newsletter-dec922"],
      ["Dataconomy", "https://dataconomy.com/2022/08/26/crypto-enabled-cybercrimes-are-on-the-rise/"],
      ["CryptoNewCoins", "https://cryptonewcoins.com/52ba7c98-e7c2-4420-960b-6cb540138079/"],
      ["OODA Loop", "https://www.oodaloop.com/technology/2022/08/24/an-anatomy-of-crypto-enabled-cyber-crime/"],
      ["Diginomica", "https://diginomica.com/crypto-crime-spreading-and-hard-solve-says-report"],
      ["Everything is Crypto", "https://everythingiscrypto.net/an-anatomy-of-crypto-enabled-cyber-crime/"],
      ["News Logic", "https://newslogic.in/world/an-anatomy-of-crypto-enabled-cyber-crime/"],
      ["Computer Crime Research Center", "https://www.crime-research.org/news/08.26.2022/4090/"],
      ["WorldNewsEra", "https://worldnewsera.com/news/education/los-angeles-unified-carrying-focus-on-recovery-into-new-school-year/"],
      ["Business Lend", "https://www.businesslend.com/technology/an-anatomy-of-crypto-enabled-cyber-crime/"],
      ["OUCI", "https://ouci.dntb.gov.ua/en/works/4MnaGjzl/"],
      ["Readkong", "https://www.readkong.com/page/an-anatomy-of-crypto-enabled-cybercrimes-5405528"],
      ["Biz.Crast", "https://biz.crast.net/crypto-crime-is-spreading-and-it-is-difficult-to-solve-says-report/"],
      ["GaaMagazine", "https://gaamagazine.com/an-anatomy-of-crypto-enabled-cybercrime/"],
      ["CryptoNewsBTC", "https://cryptonewsbtc.org/2022/08/25/an-anatomy-of-crypto-enabled-cyber-crime/"],
      ["MetFabTech", "https://metfabtech.com/crypto-news/an-anatomy-of-encrypted-cybercrime/"],
      ["BeamStart", "https://beamstart.com/news/an-anatomy-of-crypto-enabled-16613274032248"],
      ["GoodNewsSL", "https://goodnewsl.com/tech/an-anatomy-of-crypto-enabled-cyber-crime/"],
      ["PedFire", "https://pedfire.com/an-anatomy-of-crypto-enabled-cyber-crime/"],
      ["CryptoSaurus", "https://cryptosaurus.tech/ransomware-gang-is-now-committing-extortion-thrice-study-finds/"],
      ["OrfiNews", "https://orfinews.com/analysis/an-anatomy-of-crypto-enabled-cyber-crime/"],
      ["BeInCrypto", "https://beincrypto.com/ransomware-gangs-now-hustling-triple-extortions-study-finds/"],
      ["PwC", "https://www.pwc.com/us/en/library/covid-19/cyber-attacks.html"],
      ["Goldman Sachs", null],
      ["The Marker", null],
      ["Quantpedia", null],
      ["Globes", null],
    ],

    /* --------------------------------------------------------------- events */
    events: {
      // start / end are ISO dates (YYYY-MM-DD). Past items move to the archive automatically.
      upcoming: [
        { start: "2026-11-19", end: "2026-11-20", t: "The Federal Reserve Bank of Cleveland Annual Conference", role: "Committee", city: "Cleveland", country: "USA", url: "https://www.clevelandfed.org/events/ev-20261119-financial-stability-conference" },
        { start: "2026-11-19", end: "2026-11-20", t: "36th Annual Conference on Financial Economics and Accounting", city: "Toronto", country: "Canada" },
        { start: "2026-11-23", end: "2026-11-23", t: "2026 Tokenomics", role: "Committee", city: "Singapore", country: "Singapore", url: "https://cber-forum.org/tokenomics-2026" },
        { start: "2026-12-01", end: "2026-12-01", t: "Sydney Banking and Financial Stability Conference", city: "Sydney", country: "Australia", url: "https://sbfc.sydney.edu.au/" },
        { start: "2026-12-03", end: "2026-12-05", t: "AI for Finance Leaders, NUS Executive Education", role: "Program Director", city: "Singapore", country: "Singapore", url: "https://executive-education.nus.edu.sg/programmes/ai-agent-for-finance/" },
        { start: "2026-12-05", end: "2026-12-07", t: "2026 SFS Cavalcade Asia-Pacific", city: "Hong Kong", country: "Hong Kong", url: "https://sfs.org/sfs-cavalcade-asia-pacific-2026/" },
        { start: "2027-01-02", end: "2027-01-05", t: "2027 Hawai‘i Accounting Research Conference (HARC)", role: "Committee", city: "Honolulu", country: "USA", url: "https://manoa.hawaii.edu/harc/" },
        { start: "2027-01-03", end: "2027-01-05", t: "2027 American Finance Association (AFA) Annual Meeting", city: "Washington, D.C.", country: "USA", url: "https://afajof.org/annual-meeting/" },
        { start: "2027-02-16", end: "2027-02-16", t: "HKUST Accounting Seminar", city: "Hong Kong", country: "Hong Kong" },
        { start: "2027-05-24", end: "2027-05-27", t: "ABFER 14th Annual Conference", role: "Conference Organizer", city: "Singapore", country: "Singapore", url: "https://www.abfer.org/events/abfer-events/annual-conference/450" },
      ],

      // dup: true = the same visit already appears in the academic list (kept off the globe count)
      regulators: [
        e(2026, "Monetary Authority of Singapore (MAS)", "Singapore", "Singapore"),
        e(2025, "Securities and Exchange Commission (SEC)", "Washington, D.C.", "USA", { dup: true }),
        e(2025, "International Monetary Fund (IMF)"),
        e(2025, "ETHDenver Festival", "Denver", "USA", { dup: true }),
        e(2024, "European Systemic Risk Board", null, null, { dup: true }),
        e(2024, "Bank of Finland", "Helsinki", "Finland", { dup: true }),
        e(2024, "Swiss National Bank", "Zurich", "Switzerland", { dup: true }),
        e(2024, "Bank of Japan, FinTech Center, Payment and Settlement Systems Department", "Tokyo", "Japan"),
        e(2024, "Singapore Fintech Festival", "Singapore", "Singapore"),
        e(2023, "Bank of Italy", "Rome", "Italy", { dup: true }),
        e(2023, "Bank of Canada", null, "Canada", { dup: true }),
        e(2023, "The Federal Reserve (FED), Cyber Monitoring Community of Interest", null, "USA"),
        e(2022, "OCC Symposium on the Implications of Financial Technology in Banking", "Washington, D.C.", "USA"),
        e(2022, "European Banking Authority", null, "France"),
        e(2022, "Federal Reserve Bank (FED) of Saint Louis", "St. Louis", "USA", { dup: true }),
        e(2022, "OCC, Department of the Treasury", "Washington, D.C.", "USA"),
        e(2022, "Anti-Money Laundering Authority Conference", null, "Israel"),
        e(2021, "International Association for Quantitative Finance", "New York", "USA"),
        e(2020, "UK Crypto Summit", "London", "UK"),
      ],

      academic: [
        /* 2026 */
        e(2026, "MIT, Financial Regulation in an Era of Innovation and Disruption", "Cambridge", "USA", { url: "https://mitsloan.mit.edu/events/2026-10-29-financial-regulation-era-innovation-and-disruption#featured-speakers" }),
        e(2026, "American Accounting Association (AAA) Annual Meeting", "Las Vegas", "USA", { role: "Panelist", url: "https://aaahq.org/Meetings/2026/AAA-Global-Connect" }),
        e(2026, "European Accounting Association (EAA) Annual Meeting", "Prague", "Czech Republic", { role: "Panelist", url: "https://eaa-online.org/congress-2026/" }),
        e(2026, "Asian Blockchain & Crypto Conference (ABC²)", "Hong Kong", "Hong Kong"),
        e(2026, "Central Bank Research Association Conference", null, "Denmark"),
        e(2026, "J.P. Morgan Center for Commodities Research Symposium", "Denver", "USA"),
        e(2026, "CICF Annual Meeting", "Hong Kong", "Hong Kong"),
        e(2026, "6th Annual CBER Conference, NYU Stern", "New York", "USA"),
        e(2026, "FIRS Conference", "Miami", "USA"),
        e(2026, "ABFER Annual Meeting", "Singapore", "Singapore"),
        e(2026, "NBS Accounting Conference", "Singapore", "Singapore"),
        e(2026, "PolyU Digital Finance Symposium", "Hong Kong", "Hong Kong"),
        e(2026, "MFA Annual Meeting", "Chicago", "USA"),
        e(2026, "Wharton Initiative on Financial Policy and Regulation (WIFPR) Roundtable", "Philadelphia", "USA"),
        e(2026, "American Finance Association (AFA) Annual Meeting", "Philadelphia", "USA"),

        /* 2025 */
        e(2025, "SFS Cavalcade Asia-Pacific", null, null, { award: "Best Corporate Finance Paper", url: "https://sfs.org/cavalcade-best-paper-in-corporate-finance/" }),
        e(2025, "FMA Annual Meeting", null, null, { award: "Best Corporate Governance Paper" }),
        e(2025, "Journal of Accounting & Economics Conference", "Philadelphia", "USA", { url: "https://accounting.wharton.upenn.edu/jae-2025/" }),
        e(2025, "Global AI Finance Research Conference", "Hong Kong", "Hong Kong"),
        e(2025, "CBER CtCe Conference", "New York", "USA"),
        e(2025, "Entrepreneurship in the Age of AI Conference", null, "USA", { loc: "California, USA" }),
        e(2025, "Annual Meeting of the Central Bank Research Association (CEBRA), HBS", "Boston", "USA"),
        e(2025, "China International Conference in Finance", "Shenzhen", "China"),
        e(2025, "Global Entrepreneurship and Innovation Research Conference", null, "Taiwan"),
        e(2025, "Western Finance Association (WFA) Meeting", null, "USA"),
        e(2025, "ISAFE China Conference", "Beijing", "China"),
        e(2025, "Guanghua School of Management, Peking University", "Beijing", "China"),
        e(2025, "Finance and Accounting 2025 Symposium, Westminster Business School", "London", "UK"),
        e(2025, "SAIF Annual Research Conference", "Shanghai", "China"),
        e(2025, "5th CBER Conference", "New York", "USA"),
        e(2025, "HBS Information, Markets, and Organizations (IMO) Conference", "Boston", "USA"),
        e(2025, "18th Annual Behavioural Finance Conference, Cardiff University", "Cardiff", "UK"),
        e(2025, "Conference on Fintech, AI & Big Data in Business", "Hong Kong", "Hong Kong"),
        e(2025, "ABFER Annual Conference", "Singapore", "Singapore"),
        e(2025, "Securities and Exchange Commission (SEC)", "Washington, D.C.", "USA"),
        e(2025, "University of Texas Forensic Finance Conference, UT Austin", "Austin", "USA"),
        e(2025, "Wharton DeFi-Financial Policy Roundtable", "Washington, D.C.", "USA"),
        e(2025, "Harvard Business School, Session on Blockchain, Crypto, and DeFi Research", "Boston", "USA"),
        e(2025, "ETHDenver Festival", "Denver", "USA"),
        e(2025, "Hawai‘i Accounting Research Conference", "Honolulu", "USA"),

        /* 2024 */
        e(2024, "Hawai‘i Accounting Research Conference", "Honolulu", "USA"),
        e(2024, "China Tech-Fin Research Conference", "Shanghai", "China", { award: true }),
        e(2024, "Tokenomics Conference", "Tokyo", "Japan", { url: "https://tokenomics2024.hku-nft.com/" }),
        e(2024, "NUS Named Professorship, Cultural Centre Atrium", "Singapore", "Singapore"),
        e(2024, "CBER Crafting the Cryptoeconomy (CtCe) Conference", "New York", "USA"),
        e(2024, "Vietnam Symposium in Banking and Finance", "Hanoi", "Vietnam", { url: "https://vsbf2024.sciencesconf.org/resource/page/id/2" }),
        e(2024, "Tsinghua University, School of Economics and Management, Workshop", "Beijing", "China", { url: "https://www.sem.tsinghua.edu.cn/en/info/1128/8801.htm" }),
        e(2024, "Peking University, Guanghua School of Management, Workshop", "Beijing", "China", { url: "https://mp.weixin.qq.com/s/xjSPVewZiLQP_6THu6ltyw" }),
        e(2024, "UIBE, School of Banking and Finance, Workshop", "Beijing", "China", { url: "https://mp.weixin.qq.com/s/DvULVxmNSZgZtk7fONqOYA" }),
        e(2024, "7th Cryptocurrency Research Conference", "Dubai", "UAE"),
        e(2024, "AAA Annual Meeting", null, null, { role: "Track Chair" }),
        e(2024, "China International Conference in Finance", "Beijing", "China", { url: "https://www.cicfconf.org/2024/m/index.html" }),
        e(2024, "Tsinghua University and Cornell University, Blockchain Summer School", "Beijing", "China"),
        e(2024, "FMA Asia/Pacific Conference", "Seoul", "South Korea"),
        e(2024, "IESE Tax Conference", "Barcelona", "Spain"),
        e(2024, "Finance and Accounting 2024 Symposium", "London", "UK"),
        e(2024, "IC3 2024 Blockchain Camp @ Cornell Tech", "New York", "USA"),
        e(2024, "Research Symposium on Finance and Economics (RSFE)", null, null, { award: true }),
        e(2024, "RiskLab/BoF/ESRB Conference on AI and Systemic Risk Analytics", "Helsinki", "Finland", { url: "https://risklab.fi/events/sra-2024/" }),
        e(2024, "SNB-CIF Conference on Cryptoassets and Financial Innovation", "Zurich", "Switzerland", { url: "https://www.snb.ch/en/services-events/events/scientific-conferences/other_academic_conferences/sem_2024_05_24" }),
        e(2024, "SFS Cavalcade North America, Georgia State University", "Atlanta", "USA", { url: "https://sfs.org/sfs-cavalcade-north-america-2024/" }),
        e(2024, "Eurasia Conference", "Vienna", "Austria", { url: "https://eurasiaconferences.com/events/vienna/2024/business-management-finance-economics-and-marketing" }),
        e(2024, "NUS Accounting Research Symposium (participated)", "Singapore", "Singapore", { url: "https://bschool.nus.edu.sg/accounting/the-2024-nus-accounting-research-symposium/" }),
        e(2024, "Hong Kong University Summer Conference", "Hong Kong", "Hong Kong", { url: "https://hku-tlv.org/" }),
        e(2024, "FeAT International Conference on Artificial Intelligence", "Taipei", "Taiwan", { url: "https://2024feat.mcu.edu.tw/" }),
        e(2024, "Tri-University Accounting Conference (NTU, NUS, and SMU)", "Singapore", "Singapore"),
        e(2024, "14th Financial Markets and Corporate Governance Conference, Monash University", null, null, { award: true, url: "https://www.monash.edu.my/pages/upcoming/financial-markets-and-corporate-governance-conference-2024" }),
        e(2024, "Florida International University", "Miami", "USA"),
        e(2024, "ICMA Centre, Henley Business School, University of Reading", "Reading", "UK"),

        /* 2023 */
        e(2023, "Global AI Finance Research Conference", "Ho Chi Minh City", "Vietnam", { award: true, url: "http://aifinconf.org/main/main.php" }),
        e(2023, "New Zealand Finance Meeting, Auckland University of Technology", "Auckland", "New Zealand", { url: "https://acfr.aut.ac.nz/conferences-and-events/2023-nzfm" }),
        e(2023, "36th Australasian Finance and Banking Conference, UNSW Business School", "Sydney", "Australia", { url: "https://www.unsw.edu.au/business/our-schools/banking-finance/news-events/australasian-finance-banking-conference" }),
        e(2023, "6th Sydney Market Microstructure and Digital Finance Meeting", "Sydney", "Australia", { m: "Dec" }),
        e(2023, "Singapore Scholars Symposium, Nanyang Technological University", "Singapore", "Singapore", { m: "Nov" }),
        e(2023, "INSEAD Asia Campus", "Singapore", "Singapore", { m: "Nov" }),
        e(2023, "Singapore Fintech Festival", "Singapore", "Singapore", { m: "Nov" }),
        e(2023, "Capital Market Research in the Era of AI Conference, HKUST", "Hong Kong", "Hong Kong", { m: "Nov", url: "https://abfer.org/events/abfer-events/specialty-conference/348:sc2023-cfp-nov" }),
        e(2023, "Vietnam Symposium in Banking and Finance", null, "Vietnam", { m: "Oct", url: "https://vsbf2023.sciencesconf.org/" }),
        e(2023, "Bank of Italy, P2P Financial Systems Conference", "Rome", "Italy", { m: "Sep", url: "https://www.p2pfisy.com/speakers" }),
        e(2023, "GSU-RFS FinTech Conference, Georgia State University", "Atlanta", "USA", { m: "Sep", url: "https://gsufintechconf.com/" }),
        e(2023, "CBER Symposium: Auditing DeFi Applications", null, null, { m: "Sep", url: "https://www.cber-forum.org/webinars" }),
        e(2023, "50th EFA Annual Meeting", "Amsterdam", "Netherlands", { m: "Jul", url: "https://efa2023.efa-meetings.org/" }),
        e(2023, "MIT Asia Accounting Conference, SMU", "Singapore", "Singapore", { m: "Jul", role: "Discussant" }),
        e(2023, "China International Conference in Finance", "Shanghai", "China", { m: "Jul" }),
        e(2023, "CES China Annual Conference", "Wuhan", "China", { m: "Jul", award: true }),
        e(2023, "Finance and Accounting Annual Research Symposium, University of Westminster", "London", "UK", { m: "Jun" }),
        e(2023, "Bank of Canada, Networks in Modern Financial and Payments Systems Conference", null, "Canada", { m: "Jun" }),
        e(2023, "The SBS International Conference for Finance", null, "China", { m: "Jun" }),
        e(2023, "Financial Management Association European Conference", "Aalborg", "Denmark", { m: "Jun", url: "https://www.fmaconferences.org/Aalborg/AalborgProgram.htm" }),
        e(2023, "Asian Bureau of Finance and Economic Research", "Singapore", "Singapore", { m: "May", url: "https://abfer.org/" }),
        e(2023, "Blockchain and Impact Conference", "Singapore", "Singapore", { m: "Apr" }),
        e(2023, "Financial Econometrics Conference", "Lancaster", "UK", { m: "Mar" }),
        e(2023, "Telfer School of Management, University of Ottawa", "Ottawa", "Canada", { m: "Mar" }),
        e(2023, "Interdisciplinary Challenges in Financial Data Science Conference", null, "Israel", { m: "Mar" }),
        e(2023, "Pan-Asian Online Digital-Economy", "Hong Kong", "Hong Kong", { m: "Mar", url: "https://cbade.hkbu.edu.hk/mr-daniel-rabetti-from-tel-aviv-university-and-cornell-university/" }),
        e(2023, "Bocconi University", "Milan", "Italy", { m: "Feb" }),
        e(2023, "Hong Kong City University (CityU)", "Hong Kong", "Hong Kong", { m: "Feb" }),
        e(2023, "Singapore Management University (SMU)", "Singapore", "Singapore", { m: "Feb" }),
        e(2023, "Hong Kong University (HKU)", "Hong Kong", "Hong Kong", { m: "Feb" }),
        e(2023, "National University of Singapore (NUS)", "Singapore", "Singapore", { m: "Feb" }),
        e(2023, "Copenhagen Business School (CBS)", "Copenhagen", "Denmark", { m: "Feb" }),
        e(2023, "Hebrew University", "Jerusalem", "Israel", { m: "Feb" }),
        e(2023, "London Business School (LBS)", "London", "UK", { m: "Jan" }),
        e(2023, "Harvard Business School (HBS)", "Boston", "USA", { m: "Jan" }),
        e(2023, "Stern School of Business, New York University (NYU)", "New York", "USA", { m: "Jan" }),
        e(2023, "Naveen Jindal School of Management, University of Texas at Dallas (UTDallas)", "Dallas", "USA", { m: "Jan" }),
        e(2023, "D’Amore-McKim School of Business, Northeastern University (NEU)", "Boston", "USA", { m: "Jan" }),
        e(2023, "American Finance Association Annual Meeting", "New Orleans", "USA", { m: "Jan" }),
        e(2023, "Hawai‘i Accounting Research Conference", "Honolulu", "USA", { m: "Jan" }),

        /* 2022 */
        e(2022, "World Finance & Banking Symposium, Florida International University", "Miami", "USA", { m: "Dec" }),
        e(2022, "35th Australasian Finance and Banking Conference", null, "Australia", { m: "Dec" }),
        e(2022, "Global AI Finance Research Conference", "Singapore", "Singapore", { m: "Dec" }),
        e(2022, "Korean Securities Association, Annual Conference", "Seoul", "South Korea", { m: "Dec", award: true }),
        e(2022, "New Zealand Financial Meeting", null, "New Zealand", { m: "Dec" }),
        e(2022, "5th UWA Blockchain and Cryptocurrency Conference", "Perth", "Australia", { m: "Nov", award: true }),
        e(2022, "2022 International Conference on Derivatives and Capital Markets", null, "China"),
        e(2022, "Journal of Accounting & Economics Conference", "Chapel Hill", "USA", { m: "Oct", url: "https://na.eventscloud.com/website/48114/home/" }),
        e(2022, "Community Banking Research Conference (Federal Reserve / Conference of State Bank Supervisors)", null, null, { url: "https://www.communitybanking.org/conferences/2022" }),
        e(2022, "Vietnam Symposium in Banking and Finance", null, null, { m: "Oct" }),
        e(2022, "Johnson School of Management, Cornell University", "Ithaca", "USA", { m: "Sep" }),
        e(2022, "Olin Business School, Washington University in St. Louis", "St. Louis", "USA", { m: "Sep" }),
        e(2022, "Academy of Behavioral Finance & Economics, 15th Annual Meeting", "Los Angeles", "USA", { m: "Sep" }),
        e(2022, "18th Annual Haskell & White Academic Conference, California State University", "Fullerton", "USA", { m: "Sep" }),
        e(2022, "8th IWH-FIN-FIRE Workshop on “Challenges to Financial Stability”", null, "Germany", { m: "Aug" }),
        e(2022, "American Accounting Association 2022 Annual Meeting", null, "USA", { m: "Aug" }),
        e(2022, "Asian Finance Association Annual Meeting", "Hong Kong", "Hong Kong", { m: "Aug" }),
        e(2022, "International Risk Management Conference", null, "Italy", { m: "Jul" }),
        e(2022, "29th Finance Forum", null, "Spain", { m: "Jul" }),
        e(2022, "China International Risk Forum", null, "China", { m: "Jul", award: true }),
        e(2022, "Asia-Pacific Association of Derivatives", null, "South Korea", { m: "Jul" }),
        e(2022, "FMA European Conference", null, "France", { m: "Jul" }),
        e(2022, "Finance PhD Workshop, Université Paris Dauphine", "Paris", "France", { m: "Jul" }),
        e(2022, "Berlin-Vallendar Tax Conference, WHU - Otto Beisheim School of Management", null, "Germany", { m: "Jun" }),
        e(2022, "Research Symposium on Finance and Economics, Krea University", null, "India", { m: "Jun" }),
        e(2022, "Finance and Accounting Research Symposium, Westminster University", "London", "UK", { m: "Jun" }),
        e(2022, "Tel Aviv Accounting Conference, Tel Aviv University", "Tel Aviv", "Israel", { m: "Jun" }),
        e(2022, "4th China Derivatives Youth Forum Conference, Xi’an Jiaotong-Liverpool University", "Suzhou", "China", { m: "Jun" }),
        e(2022, "Global Management Accounting Research Symposium, Michigan University", null, "USA", { m: "Jun" }),
        e(2022, "China Fintech Research Conference", null, "China", { m: "Jun" }),
        e(2022, "Financial Markets and Corporate Governance Conference", null, null, { m: "Apr" }),

        /* 2021 */
        e(2021, "Tel Aviv University PhD Accounting Consortium", "Tel Aviv", "Israel", { m: "Dec" }),
        e(2021, "Blockchain Research Institute Conference, Tel Aviv University", "Tel Aviv", "Israel", { m: "Dec" }),
        e(2021, "4th UWA Blockchain and Cryptocurrency Conference", "Perth", "Australia", { m: "Nov", award: true }),
        e(2021, "Tokenomics 2021 Conference, NYU", "New York", "USA", { m: "Nov" }),
        e(2021, "5th Shanghai-Edinburgh-London Fintech Conference", null, null, { m: "Oct" }),
        e(2021, "Frontiers in International Finance and Banking", null, null, { m: "Oct" }),
        e(2021, "IWH-FIN-FIRE Workshop on “Challenges to Financial Stability”", null, "Germany", { m: "Aug" }),
        e(2021, "Journal of Accounting Research Conference, Chicago Booth", "Chicago", "USA", { m: "May" }),
        e(2021, "Crypto and Blockchain Economics Research (CBER) Conference, Cornell University", null, "USA", { m: "Apr" }),
        e(2021, "Sustainable Financial Innovation Centre (SFiC) Annual Conference, University of Birmingham", "Birmingham", "UK", { m: "Jan" }),

        /* 2020 */
        e(2020, "4th Shanghai-Edinburgh Fintech Conference, Edinburgh Business School", "Edinburgh", "UK", { m: "Oct" }),
        e(2020, "Third Bergen FinTech Conference, Norwegian School of Economics", "Bergen", "Norway", { m: "Oct" }),
      ],
    },

    /* --------------------------------------------------------------- videos */
    videos: [
      { id: "_A67UmJ8vZY", year: 2026, venue: "MIT", title: "Financial Regulation in an Era of Innovation and Disruption" },
      { id: "rcFVqWyaC9I", year: 2026, venue: "Wharton policy roundtable", title: "Tokenizing Real-World Assets" },
      { id: "lhPiPTtqKo0", start: 450, year: 2025, venue: "JAE Conference", title: "Auditing Smart Contracts" },
      { id: "TnPoGQ9t8_Y", year: 2023, venue: "CBER Seminar", title: "Auditing DeFi Applications" },
      { id: "ivptYyH0sQQ", year: 2022, venue: "FED Community Banking Conference", title: "Information and Bank Lending Terms" },
      { id: "ibo07yNwG_U", year: 2022, venue: "European Banking Authority, Policy Research Workshop", title: "Tax-Loss Harvesting with Cryptocurrencies" },
      { id: "T1LEyiLIsx0", year: 2021, venue: "JAR Conference", title: "2021 Journal of Accounting Research Conference, Day 2" },
    ],

    /* ------------------------------------------------------- working papers */
    // Shown in the Working papers section of the Me page (cv/index.html).
    // Selected working papers, in the order they should appear. `url` is optional: a paper
    // without one is listed without a link. `awards` and `notes` are optional lists.
    // `featured` lists media articles on the paper (same list as the CV), each [outlet, url];
    // an optional third item [label, url] adds a second link in brackets after the outlet.
    workingPapers: [
      {
        title: "Centralized Governance in Decentralized Organizations",
        coauthors: "Lin William Cong, Charles Wang, and Yu Yan",
        awards: ["Best Corporate Governance Paper, FMA Annual Meeting"],
        featured: [
          ["Harvard Working Knowledge", "https://www.library.hbs.edu/working-knowledge/blockchains-promise-to-democratize-investor-power-faces-first-real-tests"],
        ],
        url: "https://papers.ssrn.com/sol3/papers.cfm?abstract_id=5168660",
      },
      {
        title: "Code-Washing: Evidence from Open-Source Blockchain Startups",
        coauthors: "Ofir Gefen, Yannan Sun, and Che Zhang",
        awards: ["Best Corporate Finance Paper, SFS Cavalcade", "Best Conference Paper, China Tech-Fin Research Conference"],
        featured: [
          // the school's own Tencent News post (15 Dec 2025); pbcsf.tsinghua.edu.cn/info/1154/10121.htm does not load outside China
          ["Tsinghua PBC School of Finance (in Chinese)", "https://news.qq.com/rain/a/20251215A02FZZ00"],
        ],
        url: "https://papers.ssrn.com/sol3/papers.cfm?abstract_id=5068292",
      },
      {
        title: "Tokenized Gold",
        coauthors: "Campbell R. Harvey, Chen Lin, and Che Zhang",
        featured: [
          ["Reuters", "https://www.reuters.com/business/finance/precious-metal-price-fluctuations-could-test-fast-growing-gold-token-market-2026-02-03/"],
          ["The Edge Singapore", "https://www.theedgesingapore.com/news/gold/funds-exchanges-and-retail-icon-mustafa-enter-digital-golden-age"],
          ["South China Morning Post", "https://www.scmp.com/business/cryptocurrency/article/3343695/what-tokenised-gold-and-why-are-financial-institutions-and-investors-looking-it"],
          ["The Chosun Ilbo", "https://www.chosun.com/economy/economy_general/2026/01/07/CG57U6MYXRCRBEPXTBV46TMTI4/"],
          ["ZeroHedge", "https://www.zerohedge.com/news/2026-03-09/while-comex-slept-tokenized-gold-revealed-signal"],
        ],
        url: "https://papers.ssrn.com/sol3/papers.cfm?abstract_id=5995434",
      },
      {
        title: "Crypto Capture of Foreign Aid",
        coauthors: "Sumit Agarwal, Peiyi Jin, and Eswar Prasad",
        featured: [
          ["Financial Times", "https://www.ft.com/content/38d95298-8b9b-486a-96d3-0c6616972abb"],
          ["VoxEU", "https://cepr.org/voxeu/columns/crypto-capture-foreign-aid"],
          // 29 Dec 2026 (Daniel: add it under the paper's Featured): written question E-004015/2026 cites the paper; the Commission's answer
          ["European Parliament", "https://www.europarl.europa.eu/doceo/document/E-10-2026-004015_EN.html", ["Commission answer", "https://www.europarl.europa.eu/doceo/document/E-10-2026-004015-ASW_EN.pdf"]],
        ],
        url: "https://papers.ssrn.com/sol3/papers.cfm?abstract_id=5869682",
      },
      {
        title: "Beating the Earnings Game: Why Do Prediction Markets Outperform Professional Analysts?",
        coauthors: "Jiaqi Shao and Che Zhang",
        featured: [
          ["Yahoo Finance", "https://finance.yahoo.com/markets/stocks/articles/companies-beat-earnings-75-9-221857773.html"],
          ["24/7 Wall St.", "https://247wallst.com/personal-finance/2026/09/21/polymarket-bettors-called-earnings-right-78-5-of-the-time-wall-street-analysts-managed-43-7/"],
          ["Financial Advisor Magazine", "https://www.fa-mag.com/news/can-prediction-markets-beat-wall-street-analysts--the-evidence-says-yes-and-by-a-lot-87889.html", ["and again in September", "https://www.fa-mag.com/news/can-prediction-markets-beat-wall-street-analysts--the-evidence-says-yes-88330.html"]],
          ["Bob Pisani", "https://bobpisani.substack.com/p/wisdom-of-the-crowds-prediction-markets"],
          ["CXO Advisory", "https://www.cxoadvisory.com/fundamental-valuation/prediction-markets-are-better-than-humans-as-earnings-analysts/"],
          ["Crypto Economy", "https://crypto-economy.com/prediction-markets-outperform-wall-street/"],
          ["investire.biz", "https://investire.biz/analisi-previsioni-ricerche/azioni/azioni-okta-i-conti-dell1-dicembre-sono-gia-vinti"],
        ],
        url: "https://papers.ssrn.com/sol3/papers.cfm?abstract_id=6649938",
      },
      {
        title: "Digital Safe Havens: The Economics of Tokenized Treasuries",
        coauthors: "Chen Lin, Eswar Prasad, and Che Zhang",
        notes: ["NBER Working Paper 35412"],
        // 23 Dec: the authors' brief for the MIT Golub Center for Finance and Policy (17 Dec 2026), as VoxEU on Crypto Capture
        featured: [
          ["MIT Sloan", "https://mitsloan.mit.edu/centers-initiatives/mit-gcfp/does-monetary-policy-reach-chain-dollars-its-complicated"],
        ],
        url: "https://www.nber.org/papers/w35412",
      },
      {
        title: "AI-Powered Trading with Emotional Dividends",
        coauthors: "Valeria Fedyk and De-Rong Kong",
      },
    ],

    /* ------------------------------------------------------------ placements */
    // Shown in the Placements section of the Me page (cv/index.html).
    // One row per person: year, name, where they were (`from`), where they went (`to`) and as what (`role`).
    // An optional `url` links the name to the person's own page.
    placements: [
      { year: 2026, name: "C. Zhang", from: "PhD in Finance, PBC School of Finance, Tsinghua University", to: "Monash University", role: "Assistant Professor of Accounting" },
      { year: 2026, name: "Y. Yan", from: "PhD in Finance, NUS", to: "Macau University", role: "Assistant Professor of Finance", url: "https://fic.um.edu.mo/people/yuyan/" },
      { year: 2026, name: "P. Jin", from: "PhD in Economics, NUS", to: "Princeton University", role: "Postdoctoral fellow in Economics", url: "https://peiyi-jin.github.io/" },
      { year: 2026, name: "A. Yang", from: "Hong Kong Baptist University", to: "Singapore Management University", role: "Lecturer" },   // recommended to SMU; not a student of his
      { year: 2026, name: "J. Wu", from: "Postdoctoral fellow in Accounting, NUS", to: "University of North Carolina (UNC)", role: "Research visit" },
      { year: 2026, name: "Xinyi Zhang", from: "MSc, NUS", to: "CUHK, Shenzhen", role: "PhD in Management" },
      { year: 2026, name: "Z. Li", from: "MSc, NUS", to: "IESE Business School, Spain", role: "PhD in Accounting" },
      { year: 2025, name: "Z. Xie", from: "MSc, NUS", to: "Penn State, United States", role: "PhD in Accounting" },
    ],
    // Honors theses supervised, with the prize each one received.
    theses: [
      { year: 2025, name: "V. Puri", from: "BBA honors thesis, NUS", to: "Outstanding Undergraduate Researcher Prize (OURP)", role: "2026 Excellence in Research Award" },
      { year: 2024, name: "S. W. Xuan", from: "BBA honors thesis, NUS", to: "Outstanding Undergraduate Researcher Prize (OURP)", role: "2025 Excellence in Research Award" },
    ],

    /* -------------------------------------------------------------- journey */
    journey: {
      feature: {
        outlet: "NUS BizBeat",
        title: "Decoding the Pros and Cons of Decentralised Finance",
        url: "https://bizbeat.nus.edu.sg/faculty/decoding-the-pros-and-cons-of-decentralised-finance/",
      },
      stories: [
        {
          title: "Lo Yusheng",
          text: "Celebrating Chinese New Year in Singapore is a vibrant and joyful experience, blending delicious flavors with the rich tradition of seeking prosperity and unity. The festive dish “Lo Yusheng”, with its colorful presentation and the lively custom of tossing it high, embodies the spirit of renewal and togetherness, making it a cherished part of the holiday’s festivities.",
          img: "assets/lo-yusheng.jpg",
          alt: "A plate of Lo Yusheng",
        },
        {
          // ARCHIVED (December 2026): `archived: true` keeps this story off the page. Delete that line
          // to bring the photo and its text back.
          archived: true,
          wide: true,
          // ratio = the photo's width divided by its height. Give it for a wide group photo so the
          // frame takes the photo's shape and nobody at the edges is cut off.
          ratio: 2.58,
          title: "2026 NUS Executive Education: AI for Finance Leaders",
          text: "I had a fantastic experience with this incredible group of talented, curious, and forward-thinking executives!",
          link: ["https://executive-education.nus.edu.sg/programmes/ai-agent-for-finance/", "See the programme"],
          img: "assets/ai-for-finance-leaders-2026.webp",
          alt: "Group photo with the participants of the 2026 NUS Executive Education programme AI for Finance Leaders",
        },
        {
          title: "Yummy Street Food",
          text: "The food courts in Singapore are a culinary mosaic, offering an array of delicious and accessible dishes that tantalize the taste buds with flavors from around the world. It’s a place where tradition meets innovation, creating a vibrant dining experience for everyone.",
          img: "assets/street-food.jpg",
          alt: "Plates of food at a Singapore food court",
        },
        {
          title: "Singapore Charm",
          text: "It’s impossible not to fall in love with Singapore, a place that captivates the heart with its stunning skyline, lush greenery, and melting pot of cultures. From its vibrant food scene to its innovative architecture and warm, welcoming people, Singapore embodies a world of beauty and diversity that makes every moment spent here unforgettable.",
          img: "assets/singapore.jpg",
          alt: "The Supertrees at Gardens by the Bay at night",
        },
      ],
    },

    /* -------------------------------- events in the "Singapore, right now" panel */
    // NOT a live feed: a snapshot of the "Top Picks" on ticketmaster.sg, read by hand on the asOf date
    // (that site refuses automatic reading). An event disappears by itself after its last day.
    // To refresh: replace the list, set asOf, and give each new venue its [latitude, longitude] in venues.
    sgEvents: {
      asOf: "2026-12-09",
      source: "Top Picks on Ticketmaster Singapore",
      sourceUrl: "https://ticketmaster.sg/",
      list: [
        { name: "brb. “half/lives” Tour in Singapore", start: "2026-12-13", end: "2026-12-13", venue: "*SCAPE Ground Theatre", url: "https://ticketmaster.sg/activity/detail/26sg_brb" },
        { name: "Westlife 25: The Anniversary World Tour", start: "2027-01-16", end: "2027-01-18", venue: "Singapore Indoor Stadium", url: "https://ticketmaster.sg/activity/detail/27sg_westlife" },
        { name: "Maroon 5 Asia 2027 in Singapore", start: "2027-02-12", end: "2027-02-12", venue: "National Stadium", url: "https://ticketmaster.sg/activity/detail/27sg_maroon5" },
        { name: "Disney On Ice presents Let’s Dance!", start: "2027-03-13", end: "2027-03-21", venue: "Singapore Indoor Stadium", url: "https://ticketmaster.sg/activity/detail/27sg_doi" },
        { name: "ENHYPEN World Tour ‘Blood Saga’ in Singapore", start: "2027-03-14", end: "2027-03-14", venue: "National Stadium", url: "https://ticketmaster.sg/activity/detail/27sg_enhypen" },
        { name: "Bruno Mars: The Romantic Tour", start: "2027-04-13", end: "2027-04-18", venue: "National Stadium", url: "https://ticketmaster.sg/activity/detail/27sg_brunomars" },
      ],
      venues: {
        "National Stadium": [1.3041, 103.8743],
        "Singapore Indoor Stadium": [1.3006, 103.8744],
        "*SCAPE Ground Theatre": [1.3009, 103.8355],
      },
    },

    /* ----------------------------------------------- city coordinates (globe) */
    home: "Singapore",
    cities: {
      "Singapore": [1.35, 103.82], "Hong Kong": [22.32, 114.17], "New York": [40.71, -74.01],
      "Boston": [42.36, -71.06], "Cambridge": [42.37, -71.11], "Philadelphia": [39.95, -75.17],
      "Washington, D.C.": [38.91, -77.04], "Chicago": [41.88, -87.63], "Denver": [39.74, -104.99],
      "Las Vegas": [36.17, -115.14], "Miami": [25.76, -80.19], "Austin": [30.27, -97.74],
      "Dallas": [32.78, -96.8], "New Orleans": [29.95, -90.07], "Honolulu": [21.31, -157.86],
      "Atlanta": [33.75, -84.39], "Ithaca": [42.44, -76.5], "St. Louis": [38.63, -90.2],
      "Los Angeles": [34.05, -118.24], "Fullerton": [33.87, -117.92], "Chapel Hill": [35.91, -79.06],
      "Cleveland": [41.5, -81.69], "Toronto": [43.65, -79.38], "Ottawa": [45.42, -75.7],
      "London": [51.51, -0.13], "Cardiff": [51.48, -3.18], "Reading": [51.45, -0.97],
      "Lancaster": [54.05, -2.8], "Edinburgh": [55.95, -3.19], "Birmingham": [52.49, -1.89],
      "Prague": [50.08, 14.44], "Zurich": [47.37, 8.54], "Helsinki": [60.17, 24.94],
      "Vienna": [48.21, 16.37], "Barcelona": [41.39, 2.17], "Amsterdam": [52.37, 4.9],
      "Rome": [41.9, 12.5], "Milan": [45.46, 9.19], "Copenhagen": [55.68, 12.57],
      "Aalborg": [57.05, 9.92], "Paris": [48.86, 2.35], "Bergen": [60.39, 5.32],
      "Tel Aviv": [32.09, 34.78], "Jerusalem": [31.77, 35.21], "Dubai": [25.2, 55.27],
      "Beijing": [39.9, 116.41], "Shanghai": [31.23, 121.47], "Shenzhen": [22.54, 114.06],
      "Wuhan": [30.59, 114.31], "Suzhou": [31.3, 120.59], "Tokyo": [35.68, 139.69],
      "Seoul": [37.57, 126.98], "Taipei": [25.03, 121.57], "Hanoi": [21.03, 105.85],
      "Ho Chi Minh City": [10.82, 106.63], "Sydney": [-33.87, 151.21], "Perth": [-31.95, 115.86],
      "Auckland": [-36.85, 174.76],
    },
  };
})();
