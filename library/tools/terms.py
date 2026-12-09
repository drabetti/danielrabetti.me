"""The search terms and the topics of the DeFi Library, shared by the journal steps (3, 4) and the
working-paper steps (6, 7).

STRONG terms mark a candidate on their own; WEAK terms have other meanings too and only add to a flag.
TOPICS are the topics shown on the page; RULES give a paper its topics from its title and abstract when
the hand review has not set them.
"""
import re

STRONG = [
    r"bitcoins?", r"blockchains?", r"block[- ]chains?", r"crypto[- ]?currenc(?:y|ies)", r"crypto[- ]?assets?", r"cryptos?",
    r"ethereum", r"stable[- ]?coins?", r"initial coin offerings?", r"tokeni[sz]ation", r"tokeni[sz]ed?", r"tokenomics",
    r"smart contracts?", r"decentrali[sz]ed finance", r"defi", r"decentrali[sz]ed exchanges?", r"automated market mak(?:er|ers|ing)",
    r"distributed ledgers?", r"digital currenc(?:y|ies)", r"cbdcs?", r"central bank digital", r"nfts?", r"non-?fungible",
    r"prediction markets?", r"proof[- ]of[- ](?:work|stake)", r"mining pools?", r"ransomware", r"darknet", r"dark web",
    r"digital assets?", r"uniswap", r"decentrali[sz]ed autonomous", r"daos?", r"dogecoin", r"utility tokens?", r"security tokens?",
    r"token (?:offering|sale|holder|issuance|price|value)s?", r"crypto[- ]?tokens?", r"permissionless", r"on-chain", r"satoshi",
    r"maximal extractable value", r"lightning network", r"iowa electronic markets?", r"information markets?", r"digital money",
    r"digital tokens?", r"token-based", r"crypto[- ](?:exchange|market|mining|trading|carry|wash)\w*", r"cryptomining", r"polymarket", r"kalshi",
]
WEAK = [r"tokens?", r"icos?", r"tether", r"coins?", r"miners?", r"mining", r"wash trading", r"betting markets?", r"fintech"]
RX_STRONG = re.compile(r"(?<![A-Za-z])(?:%s)(?![A-Za-z])" % "|".join(STRONG), re.I)
RX_WEAK = re.compile(r"(?<![A-Za-z])(?:%s)(?![A-Za-z])" % "|".join(WEAK), re.I)

TOPICS = [
    ("markets", "Cryptocurrency markets"),
    ("chain", "Blockchain design and mining"),
    ("tokens", "Tokens and ICOs"),
    ("defi", "DeFi protocols"),
    ("money", "Stablecoins and digital money"),
    ("assets", "Tokenized assets and NFTs"),
    ("crime", "Cybercrime and manipulation"),
    ("acct", "Accounting, audit, tax and regulation"),
    ("enterprise", "Enterprise blockchain"),
    ("prediction", "Prediction markets"),
]
RULES = [
    ("prediction", r"prediction markets?|information markets?|iowa electronic|polymarket|kalshi"),
    ("money", r"stable[- ]?coins?|cbdcs?|central bank digital|digital currenc|digital money|tether|payment (?:system|vehicle|competition)|currency competition"),
    ("defi", r"decentrali[sz]ed finance|\bdefi\b|decentrali[sz]ed exchanges?|automated market mak|uniswap|\bdex\b|liquidity (?:pool|provision)|lending protocol|maximal extractable|front-?running|\bdaos?\b|decentrali[sz]ed autonomous|decentrali[sz]ed governance|smart contracts?"),
    ("tokens", r"initial coin offerings?|\bicos?\b|token (?:sale|offering|retention)s?|tokenomics|utility tokens?|token-based|digital tokens?|crypto[- ]?tokens?|platform tokeni|token systems?"),
    ("assets", r"tokeni[sz]ation|tokeni[sz]ed|\bnfts?\b|non-?fungible|fractional (?:equity|ownership)|asset-backed|royalt"),
    ("crime", r"ransomware|darknet|dark web|illegal|illicit|launder|cyber-?crimes?|cybersecurity|fraud|scams?|terroris|manipulat|wash trading|pump-and-dump|pump and dump|hack|attacks?|thefts?|slavery|tumblers?|tax evasion|capture of foreign aid"),
    ("acct", r"\baudit|financial report|\btax|disclosure|accounting|assurance|regulat|\birs\b|\blaws?\b|\blegal|securities|antitrust|jurisdiction|litigation|\bvat\b|oversight|\bmica"),
    ("chain", r"proof[- ]of[- ](?:work|stake)|\bmining\b|\bminers?\b|consensus|permissionless|\bfork|scal(?:e|ing)|lightning network|committee-based|transaction fees?|blockchain (?:design|protocol|governance|security)|folk theorem|layer-2"),
    ("enterprise", r"supply chain|traceab|newsvendor|trade finance|permissioned|supplier|greenhouse|environmental monitoring"),
    ("markets", r"returns?|pricing|trading|arbitrage|exchanges?|volatility|factors?|liquidity|investors?|bubbles?|futures|price discovery|market quality|carry"),
]
RULES = [(k, re.compile(rx, re.I)) for k, rx in RULES]
