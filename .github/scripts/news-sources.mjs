export const PIB_CHANNEL = "UCGn6a5SI8SNlj7WylmPD6GQ";

// Feed and article hosts are separate so a feed redirect can never authorize media or links.
export const sources = [
  {
    id: "et", name: "The Economic Times", mark: "ET", group: "India", india: true,
    link: "https://economictimes.indiatimes.com/rss.cms",
    hosts: ["economictimes.indiatimes.com"],
    media: { hosts: ["etimg.com"] },
    feeds: [
      { url: "https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms", topic: "markets", top: true },
      { url: "https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms", topic: "economy", top: true },
    ],
  },
  {
    id: "mint", name: "Mint", mark: "M", group: "India",
    link: "https://www.livemint.com/economy", linkOnly: "Publisher link",
  },
  {
    id: "bs", name: "Business Standard", mark: "BS", group: "India", india: true,
    link: "https://www.business-standard.com/rss-feeds/listing",
    hosts: ["business-standard.com"],
    media: { hosts: ["bsmedia.business-standard.com"] },
    feeds: [
      { url: "https://www.business-standard.com/rss/markets-106.rss", topic: "markets", top: true },
      { url: "https://www.business-standard.com/rss/economy-policy-102.rss", topic: "economy", top: true },
    ],
  },
  {
    id: "ft", name: "Financial Times", mark: "FT", group: "Global markets",
    link: "https://www.ft.com/markets", hosts: ["ft.com"],
    copyright: "The Financial Times Limited",
    feeds: [
      { url: "https://www.ft.com/markets?format=rss", topic: "markets", top: true },
      { url: "https://www.ft.com/global-economy?format=rss", topic: "economy", top: true },
    ],
  },
  {
    id: "cnbc", name: "CNBC", mark: "CN", group: "Global markets",
    link: "https://www.cnbc.com/economy/", hosts: ["cnbc.com"],
    feeds: [
      { url: "https://www.cnbc.com/id/20910258/device/rss/rss.html", topic: "economy", top: true },
      { url: "https://www.cnbc.com/id/10000664/device/rss/rss.html", topic: "markets", top: true },
    ],
  },
  {
    id: "yahoo", name: "Yahoo Finance", mark: "Y!", group: "Global markets",
    link: "https://finance.yahoo.com/markets/", hosts: ["finance.yahoo.com"],
    feedHosts: ["feeds.finance.yahoo.com"],
    feeds: [{ url: "https://finance.yahoo.com/rss/headline?s=SPY,%5EGSPC", topic: "markets" }],
  },
  {
    id: "reuters", name: "Reuters Business", mark: "R", group: "Global markets",
    link: "https://www.reuters.com/business/", linkOnly: "Publisher link",
  },
  {
    id: "bloomberg", name: "Bloomberg Markets", mark: "B", group: "Global markets",
    link: "https://www.bloomberg.com/markets", linkOnly: "Publisher link",
  },
  {
    id: "world-bank", name: "World Bank Research", mark: "WB", group: "Research & data",
    link: "https://www.worldbank.org/en/research", hosts: ["worldbank.org"],
    feeds: [{
      url: "https://search.worldbank.org/api/v3/wds?format=json&rows=12&lang=English&fl=display_title,url,docdt,pdfurl&sort=docdt&docty_exact=Policy%20Research%20Working%20Paper",
      topic: "research", format: "world-bank-documents",
    }],
  },
  {
    id: "world-bank-blogs", name: "World Bank Blogs", mark: "WB", group: "Research & data",
    link: "https://blogs.worldbank.org/en/blogs/", linkOnly: "Publisher link",
  },
  {
    id: "imf", name: "IMF Blog", mark: "IMF", group: "Research & data",
    link: "https://www.imf.org/en/Blogs", linkOnly: "Publisher link",
  },
  {
    id: "fred", name: "FRED Blog", mark: "FRED", group: "Research & data",
    link: "https://fred.stlouisfed.org/blog/", hosts: ["fred.stlouisfed.org"],
    media: { hosts: ["fred.stlouisfed.org"], page: true, imagePath: "/Sites/FRED-Blog/Thumbnails/" },
    feeds: [{ url: "https://fred.stlouisfed.org/blog/rss/", topic: "research", top: true }],
  },
  {
    id: "fed", name: "Federal Reserve", mark: "FED", group: "Research & data", official: true,
    link: "https://www.federalreserve.gov/feeds/feeds.htm", hosts: ["federalreserve.gov"],
    media: { hosts: ["federalreserve.gov"], page: true },
    feeds: [
      { url: "https://www.federalreserve.gov/feeds/press_monetary.xml", topic: "policy", top: true },
      { url: "https://www.federalreserve.gov/feeds/press_bcreg.xml", topic: "policy" },
    ],
  },
  {
    id: "bis", name: "Bank for International Settlements", mark: "BIS", group: "Research & data", official: true,
    link: "https://www.bis.org/rss", hosts: ["bis.org"],
    feeds: [
      { url: "https://www.bis.org/doclist/all_pressrels.rss", topic: "policy" },
      { url: "https://data.bis.org/feed.xml", topic: "research" },
    ],
  },
  {
    id: "techcrunch", name: "TechCrunch", mark: "TC", group: "Technology",
    link: "https://techcrunch.com/category/fintech/", hosts: ["techcrunch.com"],
    media: { hosts: ["techcrunch.com", "techcrunch.wpenginepowered.com", "wp.com"] },
    feeds: [{ url: "https://techcrunch.com/category/fintech/feed/", topic: "tech", top: true }],
  },
  {
    id: "quartz", name: "Quartz", mark: "Q", group: "Technology",
    link: "https://qz.com/", hosts: ["qz.com"],
    feeds: [{ url: "https://qz.com/rss", topic: "economy" }],
  },
  {
    id: "rbi", name: "Reserve Bank of India", mark: "RBI", group: "Official & policy", official: true, india: true,
    link: "https://www.rbi.org.in/Scripts/rss.aspx", hosts: ["rbi.org.in"],
    documentHosts: ["rbidocs.rbi.org.in"], media: { hosts: ["rbi.org.in"], page: true },
    feeds: [{ url: "https://www.rbi.org.in/pressreleases_rss.xml", topic: "policy" }],
  },
  {
    id: "pib", name: "Press Information Bureau", mark: "PIB", group: "Official & policy", official: true, india: true,
    link: "https://www.pib.gov.in/ViewRss.aspx?lang=1&reg=3", hosts: ["pib.gov.in", "pib.nic.in"],
    media: { hosts: ["pib.gov.in", "pib.nic.in"], page: true },
    feeds: [{
      url: "https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3&reg=3",
      topic: "policy", businessOnly: true, publisherDates: true,
    }],
    fallback: {
      url: `https://www.youtube.com/feeds/videos.xml?channel_id=${PIB_CHANNEL}`,
      topic: "policy", businessOnly: true, channel: PIB_CHANNEL,
    },
  },
  {
    id: "ecb", name: "European Central Bank", mark: "ECB", group: "Official & policy", official: true,
    link: "https://www.ecb.europa.eu/home/html/rss.en.html", hosts: ["ecb.europa.eu"],
    feeds: [{ url: "https://www.ecb.europa.eu/rss/statpress.html", topic: "research" }],
  },
  {
    id: "bls", name: "U.S. Bureau of Labor Statistics", mark: "BLS", group: "Official & policy", official: true,
    link: "https://www.bls.gov/feed/", hosts: ["bls.gov"],
    media: { hosts: ["bls.gov"], page: true },
    feeds: [{ url: "https://www.bls.gov/feed/empsit.rss", topic: "research" }],
  },
];
