// A thousand-odd real employers, each tagged with the kind of engineer it
// actually hires, matched against what a person provably did this year.
// Pure scoring: no network, no model, same answer every time.

import type { Analysis } from "./analyze";
import type { Prediction } from "./predict";
import type { WorkProfile } from "./work";

export type Bucket = "bigtech" | "lab" | "devtools" | "fintech" | "founding" | "stay" | "founder";

export type Company = {
  name: string;
  sector: string;
  bucket: Bucket;
  tags: string[];
  bar: number; // 1 easy to 4 brutal
  prom: number; // 1 the best known name in its sector, 0 the least
};

export type Match = {
  name: string;
  sector: string;
  bucket: Bucket;
  fit: number; // 0-100
  why: string[];
  bar: number;
};

type Pool = { sector: string; bucket: Bucket; bar: number; tags: string[]; names: string };

// Names are pipe separated. A trailing `!` raises that company's bar a notch.
const POOLS: Pool[] = [
  {
    sector: "hyperscale platforms",
    bucket: "bigtech",
    bar: 3,
    tags: ["scale", "systems", "infra", "data", "reliability", "java", "go", "cpp", "enterprise"],
    names:
      "Google!|Amazon Web Services!|Microsoft|Azure|Apple!|Meta!|Netflix!|Nvidia!|Oracle Cloud|IBM|SAP|Alibaba Cloud|Tencent Cloud|Huawei Cloud|Baidu|Yandex|Naver Cloud|Rakuten|Samsung Electronics|LG Electronics|Sony|Lenovo|Xiaomi|Dell Technologies|Hewlett Packard Enterprise|HP|Cisco|Juniper Networks|Arista Networks|Nokia|Ericsson|Qualcomm|Broadcom|Intel|AMD|Marvell Technology|Micron Technology|Western Digital|Seagate|NetApp|Pure Storage|Nutanix|VMware|Citrix|Equinix|Digital Realty|TSMC|ASML|Applied Materials|Lam Research|KLA|Texas Instruments|Analog Devices|NXP Semiconductors|Infineon|STMicroelectronics|Renesas|MediaTek|Arm Holdings|SiFive",
  },
  {
    sector: "frontier ai labs",
    bucket: "lab",
    bar: 4,
    tags: ["ai", "ml", "research", "python", "perf", "systems", "data"],
    names:
      "OpenAI!|Anthropic!|Google DeepMind!|Meta Superintelligence Labs!|xAI|Mistral AI|Cohere|AI21 Labs|Reka AI|Sakana AI|Inflection AI|Adept AI|Imbue|Magic|Poolside|Cognition Labs|Safe Superintelligence!|Thinking Machines Lab!|Zhipu AI|Moonshot AI|DeepSeek|MiniMax|01.AI|StepFun|Baichuan AI|Allen Institute for AI|EleutherAI|Nous Research|Prime Intellect|Arcee AI|Liquid AI|Luma AI|Runway|Pika Labs|Stability AI|Black Forest Labs|Midjourney|Suno|Udio|ElevenLabs|Hume AI|Cartesia|Deepgram|AssemblyAI|Speechmatics|Synthesia|HeyGen|Captions|Descript|World Labs|Decart",
  },
  {
    sector: "ai product companies",
    bucket: "lab",
    bar: 3,
    tags: ["ai", "product", "web", "ts", "python", "api", "ui"],
    names:
      "Perplexity|Character.AI|Replit|Cursor|Windsurf|Sourcegraph|Tabnine|Sweep|Factory AI|Harvey|Sierra|Decagon|Clay|Glean|Hebbia|Writer|Jasper|Copy.ai|Typeface|Tome|Gamma|Lovable|Bolt.new|Granola|Mem|Notion|Rewind|Limitless|Abridge|Nabla|Ambience Healthcare|OpenEvidence|Hippocratic AI|Cresta|Observe.AI|Regie.ai|Lindy|Zapier|Make|Dust|Fireflies.ai|Otter.ai|Read AI|Superhuman|Shortwave|Raycay|Warp|Fathom|Attention|Rilla",
  },
  {
    sector: "ai infrastructure",
    bucket: "devtools",
    bar: 3,
    tags: ["ai", "ml", "infra", "perf", "python", "go", "rust", "systems", "api", "oss"],
    names:
      "Hugging Face|Together AI|Fireworks AI|Groq|Cerebras Systems|SambaNova Systems|Graphcore|Tenstorrent|Etched|d-Matrix|Rivos|Modal Labs|Baseten|Replicate|Anyscale|Modular|Lightning AI|RunPod|Lambda Labs|CoreWeave|Crusoe Energy|Nebius|Vast.ai|Beam Cloud|Ollama|LM Studio|vLLM|LangChain|LlamaIndex|Haystack|Weights and Biases|Comet ML|Neptune.ai|Arize AI|Fiddler AI|WhyLabs|Galileo|Braintrust|Humanloop|PromptLayer|Helicone|LiteLLM|OpenRouter|Portkey|Martian|Not Diamond|Outerbounds|Union.ai|Flyte|Metaflow",
  },
  {
    sector: "vector and search",
    bucket: "devtools",
    bar: 3,
    tags: ["data", "ai", "perf", "systems", "rust", "cpp", "go", "api", "oss"],
    names:
      "Pinecone|Weaviate|Qdrant|Chroma|Zilliz|LanceDB|Vespa|Marqo|Turbopuffer|Elastic|OpenSearch|Algolia|Typesense|Meilisearch|Coveo|Lucidworks|Sinequa|Exa|Tavily|Brave Search|Kagi|Mojeek|SearXNG|Nomic AI|Jina AI|Voyage AI|Cohere Embed|Vectara|Superlinked|Relevance AI",
  },
  {
    sector: "data labelling and evals",
    bucket: "lab",
    bar: 2,
    tags: ["data", "ai", "ml", "python", "docs", "tests"],
    names:
      "Scale AI|Surge AI|Labelbox|Snorkel AI|Toloka|Appen|Sama|Invisible Technologies|Mercor|Turing|Micro1|Pareto AI|Encord|V7 Labs|Roboflow|SuperAnnotate|Kili Technology|Dataloop|Prolific|Label Studio|Argilla|Cleanlab|Patronus AI|Confident AI|Ragas|Giskard|LangWatch|Freeplay|Vellum|Scorecard",
  },
  {
    sector: "developer platforms",
    bucket: "devtools",
    bar: 3,
    tags: ["ts", "js", "web", "api", "infra", "ui", "oss", "docs", "product"],
    names:
      "Vercel!|Netlify|Cloudflare!|Fastly|Akamai|Railway|Render|Fly.io|Heroku|DigitalOcean|Linode|Vultr|Scaleway|Hetzner|Deno|Oven|Astro|Remix|Svelte|Nuxt Labs|VoidZero|Rspack|Nx|Turborepo|StackBlitz|CodeSandbox|Gitpod|Coder|Glitch|Val Town|Supabase|PlanetScale|Neon|Turso|Xata|Prisma|Drizzle|Hasura|Apollo GraphQL|WunderGraph|Grafbase|Encore|SST|Pulumi|HashiCorp|Ampt|Nitric|Northflank|Porter|Qovery|Zeabur",
  },
  {
    sector: "observability and reliability",
    bucket: "devtools",
    bar: 3,
    tags: ["reliability", "data", "infra", "perf", "go", "rust", "systems", "api"],
    names:
      "Datadog!|Sentry|Grafana Labs|Honeycomb|Chronosphere|Splunk|New Relic|Dynatrace|Sumo Logic|Logz.io|Better Stack|Axiom|Cribl|Observe Inc|Groundcover|Coroot|SigNoz|Uptrace|Last9|Middleware|Checkly|Pingdom|Incident.io|FireHydrant|Rootly|Blameless|PagerDuty|Opsgenie|Squadcast|Bugsnag|Rollbar|Airbrake|Raygun|LogRocket|Smartlook|Highlight.io|OpenReplay|Hyperdx|Dash0|Causely",
  },
  {
    sector: "ci, build and release",
    bucket: "devtools",
    bar: 2,
    tags: ["infra", "tests", "cleanup", "shell", "go", "oss", "reliability"],
    names:
      "GitHub!|GitLab|Bitbucket|CircleCI|Buildkite|Semaphore|Travis CI|Drone|Harness|Argo|Codefresh|Spacelift|env0|Earthly|Depot|Namespace|Blacksmith|WarpBuild|Dagger|Garden|Okteto|Tilt|Skaffold|Devtron|Spinnaker|Octopus Deploy|JFrog|Sonatype|Cloudsmith|Chainguard|Docker|Podman|Red Hat|SUSE|Canonical|Rancher|Mirantis|Replicated|Kubecost|Loft Labs|Komodor|Port|Backstage|Cortex|OpsLevel|Humanitec|Mergify|Graphite|Aviator|Trunk.io",
  },
  {
    sector: "application security",
    bucket: "devtools",
    bar: 3,
    tags: ["security", "reliability", "cleanup", "python", "go", "tests", "docs"],
    names:
      "Snyk|Semgrep|Sonar|Checkmarx|Veracode|Contrast Security|Invicti|PortSwigger|GitGuardian|Doppler|Infisical|1Password|CyberArk|Delinea|BeyondTrust|Teleport|StrongDM|Tailscale|ZeroTier|Twingate|Zscaler|Netskope|Palo Alto Networks!|CrowdStrike!|SentinelOne|Fortinet|Check Point|Trellix|Sophos|Bitdefender|ESET|Trend Micro|Rapid7|Tenable|Qualys|Wiz!|Orca Security|Lacework|Sysdig|Aqua Security|Upwind|Oligo Security|Endor Labs|Socket|Phylum|Chainalysis Security|Abnormal Security|Material Security|Proofpoint|Mimecast",
  },
  {
    sector: "identity and auth",
    bucket: "devtools",
    bar: 2,
    tags: ["security", "api", "ts", "docs", "reliability", "product"],
    names:
      "Okta|Auth0|Clerk|WorkOS|Stytch|Descope|FusionAuth|SuperTokens|Ory|Keycloak|Kinde|PropelAuth|Frontegg|Hanko|Corbado|Beyond Identity|Transmit Security|Ping Identity|ForgeRock|JumpCloud|Duo Security|Yubico|Persona|Socure|Alloy|Trulioo|Onfido|Jumio|Sumsub|Veriff|Incode|Prove|Plaid|Clear Secure|ID.me|Footprint|Bureau|IDfy|HyperVerge|Signzy",
  },
  {
    sector: "databases and streaming",
    bucket: "devtools",
    bar: 3,
    tags: ["data", "systems", "perf", "sql", "cpp", "rust", "java", "go", "reliability", "oss"],
    names:
      "MongoDB|Redis|Databricks!|Snowflake!|ClickHouse|SingleStore|Yugabyte|CockroachDB|PingCAP|Vitess|Percona|EDB|Timescale|InfluxData|QuestDB|VictoriaMetrics|Materialize|RisingWave|DuckDB Labs|MotherDuck|Firebolt|Starburst|Dremio|Onehouse|Databento|Confluent|StreamNative|Redpanda|WarpStream|Decodable|Estuary|Airbyte|Fivetran|Matillion|dbt Labs|Hightouch|Census|RudderStack|Segment|mParticle|Tinybird|Rockset|Imply|StarTree|Supabase Postgres|Convex|InstantDB|Electric SQL|Zero|PowerSync",
  },
  {
    sector: "payments infrastructure",
    bucket: "fintech",
    bar: 3,
    tags: ["payments", "api", "reliability", "security", "data", "ruby", "go", "java", "scale"],
    names:
      "Stripe!|Adyen!|Block|PayPal|Braintree|Checkout.com|Mollie|Worldpay|Fiserv|FIS|Global Payments|Nuvei|Paysafe|Rapyd|Airwallex|Payoneer|Wise|Remitly|Western Union|MoneyGram|dLocal|EBANX|PagSeguro|Mercado Pago|StoneCo|Nubank|PicPay|Yuno|Kushki|Clip|Conekta|Openpay|Razorpay|Cashfree|PhonePe|Paytm|Pine Labs|Juspay|Setu|CRED|Decentro|Zeta|M2P Fintech|BharatPe|Adyen India|Nium|Thunes|Currencycloud|TrueLayer|GoCardless",
  },
  {
    sector: "banking and neobanks",
    bucket: "fintech",
    bar: 2,
    tags: ["payments", "security", "data", "reliability", "enterprise", "java", "api"],
    names:
      "Revolut|Monzo|Starling Bank|N26|bunq|Chime|Current|Varo|Dave|MoneyLion|SoFi|Upgrade|Oportun|Mercury|Brex|Ramp|Navan|Rho|Column|Treasury Prime|Modern Treasury|Unit|Lithic|Marqeta|Highnote|Synctera|Increase|Lead Bank|Grasshopper Bank|Live Oak Bank|Thought Machine|10x Banking|Mambu|Temenos|Backbase|nCino|Alkami|Q2|Jack Henry|Finastra|Zafin|Tuum|Vault|Solaris|Griffin|Form3|Banked|Tide|Qonto|Pleo",
  },
  {
    sector: "fraud, risk and compliance",
    bucket: "fintech",
    bar: 3,
    tags: ["security", "payments", "data", "ml", "reliability", "python", "api"],
    names:
      "Sift|Forter|Riskified|Signifyd|Sardine|Unit21|Hawk AI|ComplyAdvantage|Feedzai|NICE Actimize|Featurespace|SEON|Ravelin|Kount|Chargebacks911|Justt|Chargeflow|Verafin|Quantexa|Silent Eight|Lucinity|Flagright|Greenlite|Parcha|Oscilar|Resistant AI|Darwinium|Spec|Castle|Arkose Labs|HUMAN Security|DataDome|Kasada|Fingerprint|Alloy Risk|Middesk|Baselayer|Taktile|Oden|Nethone",
  },
  {
    sector: "crypto and onchain",
    bucket: "fintech",
    bar: 3,
    tags: ["payments", "security", "systems", "rust", "go", "ts", "api", "oss"],
    names:
      "Coinbase!|Kraken|Gemini|Circle|Ripple|Binance|OKX|Bybit|Bitso|Crypto.com|Bitstamp|Bitfinex|Uniswap Labs|Paradigm|Jump Crypto|Chainalysis|TRM Labs|Elliptic|Fireblocks|Anchorage Digital|BitGo|Copper|Alchemy|Infura|Consensys|QuickNode|Thirdweb|Helius|Blockdaemon|Figment|Chorus One|P2P.org|Lido|EigenLayer|Solana Labs|Anza|Jito|Polygon Labs|Matter Labs|StarkWare|Scroll|Base|Optimism|Offchain Labs|Ethereum Foundation|Protocol Labs|Blockstream|Lightning Labs|Spiral|Zcash Foundation",
  },
  {
    sector: "trading and quant",
    bucket: "fintech",
    bar: 4,
    tags: ["perf", "systems", "cpp", "python", "data", "reliability", "grind", "scale"],
    names:
      "Jane Street!|Citadel Securities!|Hudson River Trading!|Jump Trading!|Optiver|IMC Trading|XTX Markets!|Two Sigma!|D. E. Shaw!|Tower Research Capital|DRW|Susquehanna|Virtu Financial|Flow Traders|Maven Securities|Qube Research|G-Research|PDT Partners|Radix Trading|Headlands Technologies|Old Mission Capital|Belvedere Trading|Peak6|Akuna Capital|Vatic Labs|Quadrature Capital|Aquatic Capital|Walleye Capital|Verition|ExodusPoint|Schonfeld|Point72|Millennium Management|Balyasny|Citadel|AQR Capital|Bridgewater Associates|Renaissance Technologies|Man Group|Marshall Wace|Squarepoint Capital|Voleon|Numerai|Clear Street|Hidden Road|Talos|Keyrock|Wintermute|GSR|Amber Group",
  },
  {
    sector: "wall street and asset management",
    bucket: "stay",
    bar: 3,
    tags: ["enterprise", "java", "data", "security", "payments", "reliability", "sql"],
    names:
      "JPMorgan Chase|Goldman Sachs|Morgan Stanley|Citigroup|Bank of America|Wells Fargo|BNY Mellon|State Street|Northern Trust|Charles Schwab|Fidelity Investments|Vanguard|BlackRock|Blackstone|KKR|Apollo Global Management|The Carlyle Group|TPG|Brookfield|Ares Management|Capital One|American Express|Discover|Visa|Mastercard|Nasdaq|Intercontinental Exchange|Cboe Global Markets|CME Group|Tradeweb|MarketAxess|Bloomberg LP!|S&P Global|Moody's|MSCI|FactSet|Morningstar|LSEG|SIX Group|Deutsche Bank|UBS|BNP Paribas|Societe Generale|Barclays|HSBC|Standard Chartered|NatWest|Lloyds Banking Group|Santander|ING|Nomura|Mizuho|SMBC|MUFG",
  },
  {
    sector: "insurance and risk",
    bucket: "stay",
    bar: 2,
    tags: ["enterprise", "data", "sql", "java", "csharp", "reliability", "docs"],
    names:
      "UnitedHealth Group|Elevance Health|Cigna|Humana|Centene|Molina Healthcare|Kaiser Permanente|State Farm|Progressive|Allstate|Liberty Mutual|Nationwide|USAA|Travelers|Chubb|AIG|MetLife|Prudential Financial|New York Life|Northwestern Mutual|MassMutual|Guardian Life|Principal Financial|Lincoln Financial|Unum|Aflac|The Hartford|Erie Insurance|Farmers Insurance|American Family|Auto-Owners|Markel|W. R. Berkley|Arch Capital|Everest Group|RenaissanceRe|Swiss Re|Munich Re|Lloyd's of London|Zurich Insurance|AXA|Allianz|Aviva|Generali|Lemonade|Root Insurance|Hippo|Next Insurance|Coalition|At-Bay",
  },
  {
    sector: "enterprise saas",
    bucket: "stay",
    bar: 2,
    tags: ["enterprise", "api", "ui", "data", "java", "ts", "sql", "docs", "product"],
    names:
      "Salesforce|ServiceNow|Workday|Adobe|Intuit|Autodesk|Ansys|Cadence Design Systems|Synopsys|PTC|Dassault Systemes|Siemens Digital Industries|Hexagon|AVEVA|Bentley Systems|Procore|Deltek|Epicor|Infor|IFS|Sage|Xero|FreshBooks|Zoho|Odoo|NetSuite|Acumatica|Blackbaud|Tyler Technologies|Clearwater Analytics|Duck Creek|Guidewire|Verisk|CoreLogic|Black Knight|MeridianLink|Blend|Appian|Pegasystems|Camunda|Temporal Technologies|Netcall|Celonis|UiPath|Automation Anywhere|Nintex|Workato|Tray.io|Boomi|MuleSoft",
  },
  {
    sector: "work and collaboration tools",
    bucket: "stay",
    bar: 2,
    tags: ["ui", "web", "ts", "product", "api", "reliability", "perf"],
    names:
      "Atlassian|Slack|Notion|Linear|Figma!|Canva|Miro|Airtable|Coda|Smartsheet|Monday.com|Asana|ClickUp|Wrike|Basecamp|Height|Shortcut|Dropbox|Box|Egnyte|Zoom|Webex|RingCentral|Dialpad|Aircall|Loom|Vimeo|Mux|Daily.co|LiveKit|Agora|100ms|Whereby|Gather|Lattice|Culture Amp|15Five|Leapsome|Range|Geekbot|Fellow|Grain|Supernormal|Mural|Lucid Software|Whimsical|Milanote|Tldraw|Excalidraw|Obsidian",
  },
  {
    sector: "customer and growth software",
    bucket: "stay",
    bar: 2,
    tags: ["api", "data", "ui", "product", "ts", "python", "sql"],
    names:
      "HubSpot|Zendesk|Freshworks|Intercom|Front|Help Scout|Gorgias|Gladly|Ada|Forethought|Drift|Qualified|Outreach|Salesloft|Gong|Clari|Apollo.io|ZoomInfo|Lusha|Cognism|Clearbit|Amplitude|Mixpanel|Heap|FullStory|Pendo|Hotjar|Contentsquare|Quantum Metric|Glassbox|Braze|Iterable|Klaviyo|Customer.io|OneSignal|Airship|MoEngage|CleverTap|Attentive|Postscript|Mailchimp|ActiveCampaign|Brevo|Constant Contact|Marketo|Dotdigital|Omnisend|LaunchDarkly|Statsig|Optimizely",
  },
  {
    sector: "communications apis",
    bucket: "devtools",
    bar: 2,
    tags: ["api", "reliability", "infra", "docs", "payments", "scale", "go"],
    names:
      "Twilio|Sinch|Bird|Vonage|Bandwidth|Plivo|Telnyx|Infobip|Kaleyra|Gupshup|Exotel|Ozonetel|SendGrid|Mailgun|Postmark|Resend|Loops|Courier|Knock|Novu|Nylas|Unipile|Pipedream|Merge.dev|Paragon|Nango|Finch|Apideck|Rutter|Codat|Argyle|Pinwheel|Atomic|Truework|Metronome|Orb|Lago|Stigg|Schematic|Chargebee|Recurly|Zuora|Paddle|Lemon Squeezy|Polar|Outseta|Billsby|Maxio|Younium|Sequence",
  },
  {
    sector: "commerce and marketplaces",
    bucket: "stay",
    bar: 2,
    tags: ["web", "payments", "ui", "data", "scale", "ruby", "php", "ts", "product"],
    names:
      "Shopify!|eBay|Etsy|Walmart Global Tech|Target|Costco|Kroger|Albertsons|Publix|Ahold Delhaize|Tesco|Carrefour|Zalando|ASOS|Shein|Temu|Wayfair|Chewy|Overstock|Instacart|Gopuff|DoorDash|Uber Eats|Grubhub|Deliveroo|Just Eat Takeaway|Delivery Hero|Swiggy|Zomato|Zepto|Blinkit|Rappi|iFood|Glovo|Wolt|Getir|Flink|Picnic|Ocado|BigCommerce|Medusa|Saleor|Commerce Layer|Spryker|VTEX|Nuvemshop|Faire|Ankorstore|Back Market|Vinted",
  },
  {
    sector: "content and creator platforms",
    bucket: "stay",
    bar: 2,
    tags: ["web", "ui", "ts", "php", "scale", "product", "data"],
    names:
      "Automattic|Ghost|Webflow|Framer|Squarespace|Wix|Contentful|Sanity|Storyblok|Strapi|Payload|Prismic|Directus|Builder.io|Hygraph|TinaCMS|Substack|Medium|Patreon|Ko-fi|Gumroad|Teachable|Thinkific|Kajabi|Podia|Circle|Mighty Networks|Discourse|Reddit|Discord|Twitch|Kick|YouTube|OnlyFans|Beacons|Linktree|Later|Buffer|Hootsuite|Sprout Social|Sprinklr|VSCO|Picsart|Lightricks|CapCut|InShot|Photoroom|Flair AI|Pixelcut|Prequel",
  },
  {
    sector: "media and streaming",
    bucket: "stay",
    bar: 2,
    tags: ["scale", "perf", "reliability", "data", "cpp", "java", "systems"],
    names:
      "Disney Streaming|Warner Bros Discovery|Paramount Global|NBCUniversal|Peacock|Comcast|Fox Corporation|AMC Networks|Lionsgate|A24|Roku|Plex|Tubi|Pluto TV|Crunchyroll|Spotify|SoundCloud|Tidal|Deezer|Bandcamp|Audible|Pandora|iHeartMedia|SiriusXM|Wondery|Acast|Dolby Laboratories|DTS|Harman|Bose|Sonos|Brightcove|JW Player|Bitmovin|Wowza|Cloudinary|imgix|ImageKit|Uploadcare|Transloadit|Livepeer|Dailymotion|Vevo|Vube|Bitcentral|Qumu|Kaltura|Panopto|Vidyard|Wistia",
  },
  {
    sector: "mobility and travel",
    bucket: "stay",
    bar: 3,
    tags: ["scale", "data", "ml", "reliability", "go", "java", "mobile", "systems"],
    names:
      "Uber!|Lyft|Grab|Gojek|Bolt|Careem|DiDi|Ola|Rapido|inDrive|Via|Moovit|Citymapper|Lime|Bird|TIER|Dott|Voi|Revel|Turo|Getaround|Zipcar|Hertz|Avis Budget Group|Enterprise Mobility|Carvana|CarMax|Cars.com|CarGurus|Autotrader|TrueCar|Auto1 Group|Spinny|Cars24|BlaBlaCar|FlixBus|Omio|Trainline|Rome2Rio|Expedia Group|Booking.com|Airbnb!|Vrbo|Hopper|Kayak|Skyscanner|Tripadvisor|GetYourGuide|Klook|Sonder",
  },
  {
    sector: "autonomy and robotics",
    bucket: "lab",
    bar: 4,
    tags: ["ml", "systems", "cpp", "python", "perf", "research", "hardware", "reliability"],
    names:
      "Waymo!|Tesla Autopilot!|Zoox|Cruise|Aurora Innovation|Nuro|Motional|Wayve|Applied Intuition|Nvidia DRIVE|Mobileye|Luminar|Innoviz|Aeva|Ouster|Hesai|Plus AI|Kodiak Robotics|Gatik|Einride|Torc Robotics|Waabi|Pony.ai|WeRide|AutoX|Figure AI!|Physical Intelligence!|Skild AI|1X Technologies|Apptronik|Agility Robotics|Boston Dynamics|Sanctuary AI|Dexterity|Covariant|Path Robotics|Bright Machines|Symbotic|Berkshire Grey|Locus Robotics|AutoStore|Zebra Technologies|Realtime Robotics|Diligent Robotics|Carbon Robotics|Monarch Tractor|John Deere Autonomy|Built Robotics|Bedrock Robotics|Serve Robotics",
  },
  {
    sector: "aerospace and defence",
    bucket: "lab",
    bar: 4,
    tags: ["systems", "cpp", "reliability", "hardware", "perf", "research", "security"],
    names:
      "SpaceX!|Blue Origin|Rocket Lab|Relativity Space|Firefly Aerospace|Stoke Space|ABL Space Systems|Impulse Space|Varda Space|Axiom Space|Sierra Space|Vast|Planet Labs|Maxar Technologies|Spire Global|ICEYE|Capella Space|Umbra|Albedo|Muon Space|Anduril!|Palantir!|Shield AI|Skydio|Epirus|Saronic|Castelion|Hadrian|Ursa Major|Boom Supersonic|Hermeus|Joby Aviation|Archer Aviation|Beta Technologies|Lilium|Volocopter|Wisk Aero|Zipline|Wing|Lockheed Martin|Northrop Grumman|RTX|General Dynamics|Boeing Defense|L3Harris|BAE Systems|Thales|Leonardo|Airbus Defence|Rheinmetall",
  },
  {
    sector: "energy and climate tech",
    bucket: "lab",
    bar: 3,
    tags: ["systems", "data", "hardware", "python", "reliability", "research", "infra"],
    names:
      "Helion Energy|Commonwealth Fusion Systems|TAE Technologies|Tokamak Energy|Zap Energy|Proxima Fusion|Marvel Fusion|First Light Fusion|Oklo|TerraPower|X-energy|NuScale Power|Radiant Nuclear|Kairos Power|Deep Fission|Form Energy|ESS Inc|Sila Nanotechnologies|QuantumScape|Solid Power|Redwood Materials|Li-Cycle|Ascend Elements|Northvolt|Our Next Energy|Enovix|Amprius|Natron Energy|Fervo Energy|Eavor|Quaise Energy|Climeworks|Heirloom|Carbon Engineering|Charm Industrial|Twelve|LanzaTech|Electric Hydrogen|Sunfire|Verdagy|Antora Energy|Rondo Energy|Octopus Energy|Arcadia|David Energy|Camus Energy|Uplight|AutoGrid|Enode|Watershed",
  },
  {
    sector: "health and bio",
    bucket: "stay",
    bar: 3,
    tags: ["data", "security", "python", "reliability", "enterprise", "ml", "docs"],
    names:
      "Epic Systems|Oracle Health|Athenahealth|Veradigm|NextGen Healthcare|eClinicalWorks|Doximity|Teladoc Health|Hims and Hers|Ro|Zocdoc|Oscar Health|Devoted Health|Clover Health|Included Health|Carbon Health|One Medical|Komodo Health|Flatiron Health|Tempus AI|Foundation Medicine|Guardant Health|GRAIL|Illumina|10x Genomics|Oxford Nanopore|PacBio|Twist Bioscience|Ginkgo Bioworks|Recursion|Insitro|Isomorphic Labs!|Schrodinger|Exscientia|BenevolentAI|Atomwise|Genesis Therapeutics|Iambic Therapeutics|Moderna|BioNTech|Regeneron|Vertex Pharmaceuticals|Alnylam|Beam Therapeutics|Editas Medicine|Intellia|CRISPR Therapeutics|Mammoth Biosciences|Benchling|Dotmatics",
  },
  {
    sector: "games",
    bucket: "stay",
    bar: 3,
    tags: ["cpp", "perf", "games", "csharp", "ui", "systems", "product"],
    names:
      "Valve!|Epic Games!|Riot Games|Blizzard Entertainment|Activision|Bungie|Rockstar Games|Take-Two Interactive|2K|Electronic Arts|Respawn Entertainment|Ubisoft|Nintendo|Sony Interactive Entertainment|Xbox Game Studios|Bethesda Game Studios|id Software|Naughty Dog|Insomniac Games|Santa Monica Studio|Guerrilla Games|FromSoftware|Capcom|Square Enix|Bandai Namco|Konami|Sega|Atlus|Koei Tecmo|CD Projekt Red|Larian Studios|Supergiant Games|Hello Games|Remedy Entertainment|Embark Studios|Massive Entertainment|Supercell|King|Zynga|Scopely|Playtika|Moon Active|Dream Games|Rovio|Niantic|Roblox!|Unity Technologies|Krafton|NCSoft|Nexon|NetEase Games|HoYoverse",
  },
  {
    sector: "education and learning",
    bucket: "stay",
    bar: 2,
    tags: ["web", "ui", "product", "ts", "mobile", "data", "docs"],
    names:
      "Duolingo|Khan Academy|Coursera|Udemy|Udacity|edX|Skillshare|MasterClass|Brilliant|Chegg|Quizlet|Photomath|Babbel|Busuu|Memrise|Preply|Cambly|italki|Outschool|Prodigy Education|IXL Learning|Newsela|Kahoot|Quizizz|Blooket|Nearpod|Edpuzzle|Instructure|Blackboard|Moodle|D2L|PowerSchool|Clever|ClassDojo|Seesaw|Remind|GoGuardian|Securly|Varsity Tutors|Wyzant|Guild Education|Degreed|Pluralsight|DataCamp|Codecademy|Frontend Masters|Scrimba|Exercism|Boot.dev|Educative",
  },
  {
    sector: "indian product and services",
    bucket: "stay",
    bar: 2,
    tags: ["web", "api", "java", "python", "enterprise", "product", "data", "ts"],
    names:
      "Infosys|Tata Consultancy Services|Wipro|HCLTech|Tech Mahindra|LTIMindtree|Mphasis|Persistent Systems|Coforge|Hexaware|Zensar|Birlasoft|Cyient|KPIT Technologies|Tata Elxsi|Freshworks India|Postman|BrowserStack|Chargebee India|Atlan|Whatfix|Sprinto|Darwinbox|Keka|Innovaccer|HealthifyMe|Practo|PharmEasy|Tata 1mg|Lenskart|Delhivery|Shiprocket|Zetwerk|Udaan|DealShare|Flipkart|Myntra|Meesho|Nykaa|Dream11|Mobile Premier League|Games24x7|Unacademy|PhysicsWallah|upGrad|Vedantu|Scaler|Zerodha|Groww|Upstox|smallcase|slice|Jupiter Money|Navi|MakeMyTrip|ixigo|OYO|Urban Company|Porter|Rebel Foods",
  },
  {
    sector: "european product companies",
    bucket: "stay",
    bar: 2,
    tags: ["web", "ts", "product", "api", "data", "ui", "payments"],
    names:
      "Klarna|Zalando SE|HelloFresh|Personio|Trade Republic|Scalable Capital|Raisin|Pleo Denmark|Lunar|Vivino|Too Good To Go|Trustpilot|Smartly.io|Aiven|RELEX Solutions|Supermetrics|Doctolib|Alan|Dataiku|Ledger|Sorare|Swile|Payfit|Mirakl|Younited|Spendesk|Pennylane|Deepki|Veepee|Criteo|Octopus Energy Tech|Improbable|Darktrace|Tractable|Quantexa UK|Monzo Tech|Starling Engineering|Marshmallow|Zopa|Cleo|Plum|Freetrade|Wayve UK|Synthesia UK|PolyAI|ElevenLabs UK|Causaly|Peak AI|Faculty AI|Beamery|Multiverse",
  },
  {
    sector: "asia pacific product companies",
    bucket: "stay",
    bar: 2,
    tags: ["scale", "mobile", "web", "java", "go", "data", "product"],
    names:
      "ByteDance|TikTok|Tencent|Alibaba Group|Ant Group|JD.com|Meituan|Pinduoduo|NetEase|Kuaishou|Bilibili|Xiaohongshu|Zhihu|Weibo|SenseTime|Megvii|Horizon Robotics|Cambricon|Naver|Kakao|Coupang|Toss|LINE|Mercari|SmartNews|Preferred Networks|SoftBank|Rakuten Group|CyberAgent|DeNA|GREE|Money Forward|SmartHR|freee|Sansan|Sea Group|Shopee|GoTo Group|Tokopedia|Traveloka|Carousell|Ninja Van|Lazada|VNG Corporation|MoMo|Tiki|Bukalapak|Xendit|Akulaku|Atome",
  },
  {
    sector: "consultancies and integrators",
    bucket: "stay",
    bar: 1,
    tags: ["enterprise", "docs", "java", "csharp", "sql", "cleanup", "tests"],
    names:
      "Accenture|Deloitte Digital|PwC Technology|EY Technology|KPMG Advisory|McKinsey QuantumBlack|BCG X|Bain Vector|Capgemini|Cognizant|Genpact|EPAM Systems|Globant|Thoughtworks|Slalom|Publicis Sapient|DXC Technology|Atos|NTT Data|Fujitsu|Unisys|CGI|Booz Allen Hamilton|Leidos|SAIC|CACI International|MITRE|Peraton|ManTech|Parsons|ICF International|Gartner|Forrester|Avanade|Insight Enterprises|SHI International|Presidio|World Wide Technology|Rackspace Technology|Kyndryl|Softcat|Computacenter|Bechtle|Sopra Steria|Reply|Valtech|Nagarro|Endava|Softserve|Luxoft",
  },
  {
    sector: "logistics and supply chain",
    bucket: "stay",
    bar: 2,
    tags: ["data", "api", "reliability", "enterprise", "sql", "java", "scale"],
    names:
      "Flexport|project44|FourKites|Samsara|Motive|Loadsmart|Nuvocargo|Uber Freight|C.H. Robinson|XPO|GXO Logistics|Ryder|Lineage|Maersk|DHL|FedEx|UPS|DP World|Kuehne Nagel|DSV|Expeditors|Flexe|Stord|ShipBob|Shippo|EasyPost|Shipium|Parcel Perform|AfterShip|Narvar|Loop Returns|Happy Returns|Blue Yonder|Kinaxis|o9 Solutions|Anaplan|Coupa|JAGGAER|Zip|Levelpath|Tradeshift|Taulia|Altana|Interos|Everstream Analytics|Pando|Locus.sh|FarEye|Bringg|Onfleet",
  },
  {
    sector: "fortune 500 industrial, energy and consumer",
    bucket: "stay",
    bar: 1,
    tags: ["enterprise", "sql", "java", "csharp", "data", "docs", "cleanup", "reliability"],
    names:
      "Walmart|Exxon Mobil|Chevron|McKesson|Cencora|Cardinal Health|Marathon Petroleum|Phillips 66|Valero Energy|ConocoPhillips|Energy Transfer|Enterprise Products|Plains All American|Occidental Petroleum|EOG Resources|Devon Energy|Hess|Baker Hughes|Halliburton|SLB|NextEra Energy|Duke Energy|Southern Company|Dominion Energy|Exelon|American Electric Power|Sempra|PG and E|Consolidated Edison|Xcel Energy|Ford Motor|General Motors|PACCAR|Caterpillar|Deere and Company|Cummins|Honeywell|3M|GE Aerospace|GE Vernova|Emerson Electric|Eaton|Parker Hannifin|Illinois Tool Works|Stanley Black and Decker|Dover|Rockwell Automation|Johnson Controls|Carrier|Trane Technologies|Otis|Nucor|Steel Dynamics|Cleveland-Cliffs|Alcoa|Freeport-McMoRan|Dow|DuPont|LyondellBasell|PPG Industries|Sherwin-Williams|Ecolab|Air Products|Linde|International Paper|Smurfit WestRock|Ball Corporation|Crown Holdings|Sealed Air|Avery Dennison|Procter and Gamble|Colgate-Palmolive|Kimberly-Clark|Unilever|Nestle|PepsiCo|Coca-Cola|Keurig Dr Pepper|Mondelez|Kraft Heinz|General Mills|Kellanova|Conagra Brands|Campbell's|Hormel Foods|Tyson Foods|JBS|McCormick|Hershey|Mars|Archer Daniels Midland|Bunge|Corteva|Mosaic|CF Industries|Sysco|US Foods|Performance Food Group|McLane|Nike|Lululemon|VF Corporation|Levi Strauss|PVH|Ralph Lauren|Tapestry|Capri Holdings|Skechers|Deckers|Crocs|Under Armour|Hanesbrands|Columbia Sportswear|Home Depot|Lowe's|Best Buy|Dollar General|Dollar Tree|Five Below|TJX Companies|Ross Stores|Burlington|Nordstrom|Macy's|Kohl's|Dillard's|Gap Inc|Abercrombie and Fitch|American Eagle|Urban Outfitters|Victoria's Secret|Bath and Body Works|Ulta Beauty|Sally Beauty|Signet Jewelers|Foot Locker|Dick's Sporting Goods|Academy Sports|Tractor Supply|Williams-Sonoma|RH|IKEA|Starbucks|McDonald's|Chipotle|Yum Brands|Restaurant Brands International|Domino's|Papa John's|Wendy's|Jack in the Box|Shake Shack|Sweetgreen|CAVA|Darden Restaurants|Texas Roadhouse|Bloomin' Brands|Cheesecake Factory|Panera Brands|Marriott International|Hilton Worldwide|Hyatt|Wyndham|Choice Hotels|IHG|Accor|Las Vegas Sands|MGM Resorts|Caesars Entertainment|Wynn Resorts|Penn Entertainment|DraftKings|FanDuel|Flutter Entertainment|bet365|Royal Caribbean|Carnival|Norwegian Cruise Line|Delta Air Lines|United Airlines|American Airlines|Southwest Airlines|Alaska Airlines|JetBlue|Spirit Airlines|Frontier Airlines|Ryanair|easyJet|Lufthansa Group|Air France-KLM|British Airways|Emirates Group|Qatar Airways|Singapore Airlines|Cathay Pacific|Air India|IndiGo|Verizon|AT and T|T-Mobile|Charter Communications|Cox Communications|Altice USA|Frontier Communications|Lumen Technologies|Vodafone|Orange|Telefonica|Deutsche Telekom|BT Group|Telstra|Reliance Jio|Bharti Airtel|Pfizer|Johnson and Johnson|Merck|AbbVie|Bristol Myers Squibb|Eli Lilly|Amgen|Gilead Sciences|Biogen|Thermo Fisher Scientific|Danaher|Abbott Laboratories|Becton Dickinson|Stryker|Medtronic|Boston Scientific|Edwards Lifesciences|Zimmer Biomet|Baxter International|ResMed|Dexcom|Intuitive Surgical|GE HealthCare|Siemens Healthineers|Philips|Roche|Novartis|Sanofi|AstraZeneca|GSK|Bayer|Takeda|Novo Nordisk|Teva|Viatris|Zoetis|IQVIA|Labcorp|Quest Diagnostics|HCA Healthcare|Tenet Healthcare|CommonSpirit Health|Ascension|Mayo Clinic|Cleveland Clinic|Mass General Brigham|Johns Hopkins Medicine|CVS Health|Walgreens Boots Alliance|Costco Wholesale|Kroger Technology|H-E-B|Wegmans|Whole Foods Market|Sprouts Farmers Market|Trader Joe's|Aldi|Lidl|Sam's Club|Meijer|Hy-Vee|Giant Eagle|Fannie Mae|Freddie Mac|Berkshire Hathaway|Union Pacific|CSX|Norfolk Southern|BNSF Railway|Canadian National|Canadian Pacific Kansas City|Waste Management|Republic Services|Clean Harbors|Cintas|Aramark|Sodexo|Compass Group|ADP|Paychex|Paylocity|Paycom|Dayforce|UKG|TriNet|Insperity|Robert Half|ManpowerGroup|Randstad|Adecco|Korn Ferry",
  },
  {
    sector: "hr, hiring and payroll tech",
    bucket: "stay",
    bar: 2,
    tags: ["api", "data", "ui", "enterprise", "ts", "product", "sql"],
    names:
      "Gusto|Rippling|Deel|Remote.com|Papaya Global|Oyster HR|Velocity Global|Justworks|Multiplier|Skuad|Globalization Partners|Greenhouse Software|Lever|Ashby|SmartRecruiters|iCIMS|Workable|Teamtailor|Pinpoint|Recruitee|Otta|Welcome to the Jungle|LinkedIn|Indeed|Glassdoor|ZipRecruiter|Monster|Dice|Built In|Wellfound|Karat|CodeSignal|HackerRank|CoderPad|Codility|DevSkiller|Metaview|BrightHire|HireVue|Checkr|Certn|Veremark|Zinc|Sapia.ai|Pymetrics|Vervoe|Equalture|Canditech|TestGorilla|Toggl Hire",
  },
  {
    sector: "design and creative tools",
    bucket: "devtools",
    bar: 3,
    tags: ["ui", "perf", "ts", "cpp", "web", "product", "oss"],
    names:
      "Figma|Framer|Canva|Adobe|Sketch|Penpot|Rive|Spline|LottieFiles|Zeplin|Supernova|Anima|Locofy|Storybook|Chromatic|zeroheight|Knapsack|Tokens Studio|Stark|Polypane|Responsively|Plasmic|Webstudio|Observable|Vega|Plotly|Datawrapper|Flourish|Highcharts|AG Grid|D3|Deck.gl|Mapbox|Felt|Unfolded|CARTO|Esri|Foursquare|Placekey|Radar",
  },
  {
    sector: "open source and public interest",
    bucket: "founding",
    bar: 2,
    tags: ["oss", "docs", "cleanup", "systems", "python", "reliability", "security"],
    names:
      "Linux Foundation|Apache Software Foundation|Python Software Foundation|Rust Foundation|OpenJS Foundation|Cloud Native Computing Foundation|OpenSSF|Eclipse Foundation|Mozilla|Wikimedia Foundation|Internet Archive|Electronic Frontier Foundation|Signal Foundation|ISRG|Tor Project|Free Software Foundation|Software Freedom Conservancy|NumFOCUS|Open Collective|Tidelift|GNOME Foundation|KDE e.V.|Debian Project|Fedora Project|Blender Foundation|Godot Foundation|Zig Software Foundation|Open Source Initiative|The Document Foundation|Project Jupyter|OpenBSD|FreeBSD Foundation|curl|PostgreSQL Global Development Group|SQLite Consortium|Varnish Software|Prometheus|Kubernetes|Envoy Proxy|OpenTelemetry|Istio|Home Assistant|Nextcloud|Matrix.org|Jitsi|Ladybird Browser|Servo|Thunderbird|Codeberg|SourceHut|Forgejo",
  },
  {
    sector: "research institutes and national labs",
    bucket: "lab",
    bar: 4,
    tags: ["research", "python", "cpp", "data", "systems", "perf", "docs"],
    names:
      "NASA Jet Propulsion Laboratory|NASA Ames|NASA Goddard|DARPA|IARPA|NIST|Lawrence Livermore National Laboratory|Los Alamos National Laboratory|Sandia National Laboratories|Oak Ridge National Laboratory|Argonne National Laboratory|Fermilab|Brookhaven National Laboratory|Berkeley Lab|Pacific Northwest National Laboratory|NREL|Idaho National Laboratory|SLAC|CERN!|European Space Agency|Max Planck Institute|Fraunhofer Society|INRIA|CNRS|ETH Zurich|EPFL|Alan Turing Institute|Francis Crick Institute|Broad Institute|Chan Zuckerberg Initiative|Howard Hughes Medical Institute|Simons Foundation|Flatiron Institute|Santa Fe Institute|RIKEN|AIST|A*STAR|KAIST|Mila|Vector Institute|Amii|Allen Institute|Arc Institute|Institute for Advanced Study|Isaac Newton Institute|Perimeter Institute|IHES|Weizmann Institute|Technion|Indian Institute of Science",
  },
];

const seenName = new Set<string>();

export const COMPANIES: Company[] = POOLS.flatMap((p) => {
  const raws = p.names
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);
  return raws
    .map((raw, i) => ({
      name: raw.replace(/!$/, ""),
      sector: p.sector,
      bucket: p.bucket,
      tags: p.tags,
      bar: raw.endsWith("!") ? Math.min(4, p.bar + 1) : p.bar,
      prom: raws.length > 1 ? 1 - i / (raws.length - 1) : 1,
    }))
    // first pool to claim a name keeps it
    .filter((c) => !seenName.has(c.name) && seenName.add(c.name));
});

export const COMPANY_COUNT = COMPANIES.length;
export const SECTOR_COUNT = POOLS.length;

/* --------------------------------------------- the person as a tag vector */

const LANG_TAGS: Record<string, string> = {
  javascript: "js",
  typescript: "ts",
  python: "python",
  go: "go",
  rust: "rust",
  java: "java",
  kotlin: "java",
  "c++": "cpp",
  c: "cpp",
  "c#": "csharp",
  ruby: "ruby",
  php: "php",
  swift: "mobile",
  dart: "mobile",
  "objective-c": "mobile",
  scala: "data",
  elixir: "systems",
  erlang: "systems",
  haskell: "research",
  zig: "systems",
  lua: "games",
  "jupyter notebook": "ml",
  r: "data",
  julia: "research",
  shell: "shell",
  dockerfile: "infra",
  hcl: "infra",
  makefile: "shell",
  svelte: "web",
  vue: "web",
  html: "web",
  css: "ui",
  scss: "ui",
  sql: "sql",
  plpgsql: "sql",
  solidity: "payments",
  glsl: "games",
  hlsl: "games",
};

function userVector(a: Analysis, w: WorkProfile, p: Prediction) {
  const v = new Map<string, number>();
  const add = (k: string, n: number) => v.set(k, Math.min(1, (v.get(k) ?? 0) + n));
  const sig = (label: string) => p.signals.find((s) => s.label === label)?.value ?? 0;

  const top = w.domains[0]?.share || 1;
  for (const d of w.domains) add(d.key, Math.min(1, d.share / top));

  for (const l of a.languages.slice(0, 8)) {
    const tag = LANG_TAGS[l.name.toLowerCase()];
    if (tag) add(tag, Math.min(1, l.share / 40));
  }

  add("oss", sig("open source reach") / 100);
  add("product", sig("ships product") / 100);
  add("systems", sig("systems depth") / 100);
  add("web", sig("web surface") / 100);
  add("grind", sig("relentlessness") / 100);
  add("scale", Math.min(1, a.total / 2500));
  add("volume", Math.min(1, a.prSampled / 300));
  add("reliability", a.fixCount > a.featCount ? 0.55 : 0.25);
  add("enterprise", a.privateShare > 55 ? 0.6 : 0.15);
  add("research", a.languages.some((l) => /jupyter|julia/i.test(l.name)) ? 0.5 : 0.1);
  return v;
}

/** How high the person currently reads on an interview bar, 0 to 1. */
function standing(a: Analysis, p: Prediction) {
  const rep = (p.signals.find((s) => s.label === "public footprint")?.value ?? 0) / 100;
  const vol = Math.min(1, a.prSampled / 260);
  const merge = (a.mergeRate ?? 60) / 100;
  const streak = Math.min(1, (a.longestStreak?.length ?? 0) / 120);
  return Math.max(0, Math.min(1, rep * 0.34 + vol * 0.3 + merge * 0.18 + streak * 0.18));
}

function jitter(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

export function matchCompanies(a: Analysis, w: WorkProfile, p: Prediction, limit = COMPANIES.length): Match[] {
  const v = userVector(a, w, p);
  const odds = new Map(p.bets.map((b) => [b.key, b.odds]));
  const topOdds = Math.max(...p.bets.map((b) => b.odds), 1);
  const stand = standing(a, p);

  const raw = COMPANIES.map((c) => {
    let sum = 0;
    let best = 0;
    const hits: { tag: string; weight: number }[] = [];
    for (const t of c.tags) {
      const weight = v.get(t) ?? 0;
      sum += weight;
      if (weight > best) best = weight;
      if (weight > 0.22) hits.push({ tag: t, weight });
    }
    const overlap = (sum / c.tags.length) * 0.58 + best * 0.42;
    const affinity = (odds.get(c.bucket) ?? 4) / topOdds;
    // a brutal bar is a poor match for a thin year, and the other way round
    const barFit = 1 - Math.abs((c.bar - 1) / 3 - stand);

    hits.sort((x, y) => y.weight - x.weight);
    return {
      c,
      score: overlap * 46 + affinity * 25 + barFit * 13 + c.prom * 16 + jitter(a.login + c.name) * 0.6,
      why: hits.slice(0, 3).map((h) => h.tag),
    };
  });

  // Rescale to a readable 40-98, so the top of the list reads as a top match
  // rather than as a mid score. The ordering is what carries the meaning.
  const lo = Math.min(...raw.map((r) => r.score));
  const hi = Math.max(...raw.map((r) => r.score));
  const span = Math.max(hi - lo, 0.001);

  const scored: Match[] = raw.map((r) => ({
    name: r.c.name,
    sector: r.c.sector,
    bucket: r.c.bucket,
    bar: r.c.bar,
    fit: Math.round(40 + Math.pow((r.score - lo) / span, 1.7) * 58),
    why: r.why,
  }));

  scored.sort((x, y) => y.fit - x.fit || x.name.localeCompare(y.name));
  return scored.slice(0, limit);
}

/** One per sector, so the board is not twelve trading firms. */
export function spread(matches: Match[], perSector = 1, limit = 12): Match[] {
  const seen = new Map<string, number>();
  const out: Match[] = [];
  for (const m of matches) {
    const n = seen.get(m.sector) ?? 0;
    if (n >= perSector) continue;
    seen.set(m.sector, n + 1);
    out.push(m);
    if (out.length >= limit) break;
  }
  return out;
}

/** Sector-level rollup for the chart: average fit of that sector's top five. */
export function sectorFit(matches: Match[]) {
  const by = new Map<string, number[]>();
  for (const m of matches) {
    const list = by.get(m.sector) ?? [];
    if (list.length < 5) list.push(m.fit);
    by.set(m.sector, list);
  }
  return [...by.entries()]
    .map(([sector, fits]) => ({ sector, fit: Math.round(fits.reduce((t, n) => t + n, 0) / fits.length) }))
    .sort((x, y) => y.fit - x.fit);
}
