"""
AdScope AI-Powered Advertisement Analysis Engine (Explainable Python NLP)

Combines:
  - TF-IDF weighted Multinomial Naive Bayes classifier across 9 marketing message categories
  - Explainable token/feature contribution scores alongside confidence probabilities
  - Negation- and intensifier-aware lexicon sentiment analysis
  - Rule-enhanced extraction for CTAs, promotional offers, product benefits,
    product features, language-based audience indicators, and metadata-only creative classification
  - Structured 5-part Advertisement Summary
  - Explicit separation of Verified Advertisement Information vs. Model Predictions

Transparency notes:
  - Does NOT pretend to perform computer-vision analysis on image/video pixels.
  - Does NOT claim verified demographic audience knowledge — only reports language cues.
"""

from __future__ import annotations

import math
import re
from collections import Counter, defaultdict
from typing import Any, Dict, List, Tuple

STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "but", "by", "for", "from",
    "has", "have", "he", "in", "is", "it", "its", "of", "on", "or", "that",
    "the", "to", "was", "were", "will", "with", "this", "these", "those",
    "they", "their", "them", "we", "our", "us", "you", "your", "i", "my",
    "me", "not", "no", "so", "if", "can", "all", "one", "out", "up", "do",
    "more", "most", "into", "over", "after", "about", "just", "only", "also",
    "than", "then", "very", "too", "here", "there", "when", "where", "how",
    "what", "which", "who", "why", "been", "being", "does", "did", "would",
    "could", "should", "may", "might", "must", "shall", "such", "some", "any",
}

# 9 exact marketing message categories (12 labeled samples each = 108 samples)
TRAINING_CORPUS: List[Tuple[str, str]] = [
    # 1. Discount and Offers
    ("Save 30 percent off your first order today with promo code SAVE30", "Discount and Offers"),
    ("Flash sale get up to 50% off sitewide with free shipping included", "Discount and Offers"),
    ("Buy one get one free on all athletic apparel and running shoes", "Discount and Offers"),
    ("Exclusive member discount unlock 25% off annual plans plus free trial", "Discount and Offers"),
    ("Clearance event massive markdowns lowest prices of the year shop deals", "Discount and Offers"),
    ("Special bundle deal save $150 when you purchase laptop and accessories", "Discount and Offers"),
    ("Free delivery on every order over $50 coupon applied at checkout", "Discount and Offers"),
    ("Cashback rewards earn 10% back on purchases made this month", "Discount and Offers"),
    ("Student discount half price subscription verified with college email", "Discount and Offers"),
    ("Claim $40 voucher off your next booking promotional discount rate", "Discount and Offers"),
    ("Mega weekend sale slashed prices bargains big savings promo code", "Discount and Offers"),
    ("Get 20% off plus a bonus free gift when you order today", "Discount and Offers"),

    # 2. Product Benefits
    ("Save hours every week and eliminate stressful manual spreadsheet work", "Product Benefits"),
    ("Sleep deeper feel energized and wake up refreshed every single morning", "Product Benefits"),
    ("Cut your monthly cloud expenses in half while boosting team productivity", "Product Benefits"),
    ("Keep your family data protected effortlessly with peace of mind security", "Product Benefits"),
    ("Simplify project planning so your team finishes tasks faster with less effort", "Product Benefits"),
    ("Enjoy healthier meals in minutes without sacrificing flavor or nutrition", "Product Benefits"),
    ("Reduce customer support wait times and improve overall client happiness", "Product Benefits"),
    ("Stay comfortable all day during long commutes and busy travel days", "Product Benefits"),
    ("Grow revenue faster and double your conversion results effortlessly", "Product Benefits"),
    ("Lower your energy bills naturally while shrinking your carbon footprint", "Product Benefits"),
    ("Achieve better focus and finish more meaningful work in less time", "Product Benefits"),
    ("Make budgeting stress free and take full control of your personal finances", "Product Benefits"),

    # 3. Product Features
    ("Built with 128 GB storage OLED display 5G connectivity and dual cameras", "Product Features"),
    ("Includes automated workflows API webhooks custom dashboards and role permissions", "Product Features"),
    ("Active noise cancellation Bluetooth 5.4 and 40 hour rechargeable battery life", "Product Features"),
    ("Waterproof titanium frame sapphire glass and precision GPS tracking sensor", "Product Features"),
    ("SOC 2 compliant end to end AES 256 encryption with single sign on integration", "Product Features"),
    ("Real time multi currency payouts supporting 135 currencies and instant settlement", "Product Features"),
    ("Drag and drop editor pre built templates real time collaboration and version history", "Product Features"),
    ("Breathable recycled mesh upper cushioned foam midsole and anti slip rubber outsole", "Product Features"),
    ("Powered by 10 core processor unified memory and silent thermal cooling architecture", "Product Features"),
    ("Supports Python SDK GraphQL endpoints automated testing and CI CD deployment pipelines", "Product Features"),
    ("Smart thermostat with WiFi scheduling geofencing and humidity monitoring sensors", "Product Features"),
    ("Compact foldable aluminum design magnetic wireless charging and backlit mechanical keys", "Product Features"),

    # 4. Emotional Appeal
    ("Built with heart for dreamers makers and families chasing joyful moments", "Emotional Appeal"),
    ("Make every memory unforgettable with thoughtful gifts for the ones you love", "Emotional Appeal"),
    ("Feel confident proud and unstoppable every time you step through the door", "Emotional Appeal"),
    ("Because you deserve calm mornings warm laughter and time with loved ones", "Emotional Appeal"),
    ("Inspire curiosity spark creativity and celebrate your unique personal journey", "Emotional Appeal"),
    ("Protect what matters most cherish every milestone and hug them tighter tonight", "Emotional Appeal"),
    ("More than coffee it is comfort kindness and connection in every single cup", "Emotional Appeal"),
    ("Rediscover the excitement of open roads sunset skies and fearless adventure", "Emotional Appeal"),
    ("Give yourself the care grace and peace your busy soul has been craving", "Emotional Appeal"),
    ("Share hope compassion and brighter tomorrows with children who need support", "Emotional Appeal"),
    ("Crafted with passion to bring warmth beauty and belonging into your home", "Emotional Appeal"),
    ("Celebrate love friendship and togetherness during life's most meaningful chapters", "Emotional Appeal"),

    # 5. Social Proof
    ("Trusted by over 50,000 organizations and Fortune 500 teams worldwide", "Social Proof"),
    ("Join two million happy customers who made the switch this year", "Social Proof"),
    ("Rated 4.9 stars across 18,000 verified reviews on independent sites", "Social Proof"),
    ("Award winning platform recognized as industry leader three years in a row", "Social Proof"),
    ("Recommended by leading dermatologists and clinically tested for daily use", "Social Proof"),
    ("Featured in Forbes TechCrunch and Wired as top emerging innovation", "Social Proof"),
    ("98 percent customer satisfaction score backed by transparent annual audits", "Social Proof"),
    ("See why top global marketing agencies and creators rely on our suite", "Social Proof"),
    ("Loved by 80,000 runners athletes and certified fitness coaches everywhere", "Social Proof"),
    ("Number one best selling productivity app downloaded ten million times", "Social Proof"),
    ("Backed by peer reviewed research and endorsed by cybersecurity experts", "Social Proof"),
    ("Over 12,000 engineering teams trust our uptime reliability every single day", "Social Proof"),

    # 6. Brand Awareness
    ("Our mission is making clean renewable energy accessible to every neighborhood", "Brand Awareness"),
    ("Since 1995 we have stood for honest craftsmanship and timeless design", "Brand Awareness"),
    ("We believe everyday tools should be simple thoughtful and built to endure", "Brand Awareness"),
    ("Meet the people and philosophy behind our purpose driven sustainable brand", "Brand Awareness"),
    ("Shaping a quieter greener future through responsible urban mobility innovation", "Brand Awareness"),
    ("Discover our story ethical sourcing promise and commitment to local artisans", "Brand Awareness"),
    ("Who we are fearless innovators redefining how modern communities connect", "Brand Awareness"),
    ("Transparency integrity and human centered values guide everything we create", "Brand Awareness"),
    ("Building technology that respects your privacy and earns lasting trust", "Brand Awareness"),
    ("Follow our brand journey behind the scenes of design research and craft", "Brand Awareness"),
    ("Proudly supporting independent farmers and thriving creative communities", "Brand Awareness"),
    ("Imagining a brighter smarter world where everyone has equal opportunity", "Brand Awareness"),

    # 7. Urgency and Scarcity
    ("Hurry last chance ends tonight at midnight only 3 hours remaining", "Urgency and Scarcity"),
    ("Almost sold out limited stock left reserve yours before it is gone", "Urgency and Scarcity"),
    ("Final call enrollment closes tomorrow do not miss this deadline", "Urgency and Scarcity"),
    ("Flash drop only 100 units produced grab yours immediately right now", "Urgency and Scarcity"),
    ("Countdown begins offer expires soon act fast while supplies last", "Urgency and Scarcity"),
    ("Only 5 seats remaining for our live workshop register before Friday", "Urgency and Scarcity"),
    ("Ending soon final 24 hours to lock in founding member rate", "Urgency and Scarcity"),
    ("Back in stock briefly selling out fast order today before gone", "Urgency and Scarcity"),
    ("Last weekend remaining to secure early access expires Sunday night", "Urgency and Scarcity"),
    ("Time sensitive invitation respond now before registration window closes", "Urgency and Scarcity"),
    ("Limited edition collector batch once sold out never restocked again", "Urgency and Scarcity"),
    ("Few spots left claim your priority slot immediately today only", "Urgency and Scarcity"),

    # 8. Customer Testimonials
    ("This tool saved my team ten hours every week says Sarah marketing director", "Customer Testimonials"),
    ("Best decision we ever made I recommend it to every founder quote David", "Customer Testimonials"),
    ("Customer story how Maya doubled her online store sales in three months", "Customer Testimonials"),
    ("Verified buyer review says quality durability and delivery exceeded expectations", "Customer Testimonials"),
    ("Read real stories from happy parents who switched to gentler baby care", "Customer Testimonials"),
    ("I finally stopped stressing over monthly bookkeeping shares freelance designer", "Customer Testimonials"),
    ("Five star feedback my skin has never felt healthier after just two weeks", "Customer Testimonials"),
    ("Watch James share his honest experience migrating his whole company over", "Customer Testimonials"),
    ("Hear directly from enterprise clients about onboarding speed and results", "Customer Testimonials"),
    ("Real customer quote switching cut our cloud bill by forty percent instantly", "Customer Testimonials"),
    ("What our members say inspiring transformation reviews from real users", "Customer Testimonials"),
    ("Client testimonial their support team resolved our issue in five minutes", "Customer Testimonials"),

    # 9. New Product Launch
    ("Introducing the all new next generation smart watch now officially available", "New Product Launch"),
    ("Just launched meet our redesigned workspace platform built for modern teams", "New Product Launch"),
    ("Unveiling version 4.0 featuring AI copilot automation and refreshed interface", "New Product Launch"),
    ("Now live experience our breakthrough wireless earbuds engineered from scratch", "New Product Launch"),
    ("First look at our brand new electric commuter bicycle arriving this month", "New Product Launch"),
    ("Announcing our latest flagship smartphone with revolutionary camera optics", "New Product Launch"),
    ("New arrival sustainable knit sneakers now in stock across every size", "New Product Launch"),
    ("Be the first to try our newly released mobile app beta edition today", "New Product Launch"),
    ("Grand debut explore the all new smart home hub launching worldwide", "New Product Launch"),
    ("Coming soon join the waitlist for our next gen developer toolkit release", "New Product Launch"),
    ("Presenting our newest seasonal skincare serum formulated for hydration", "New Product Launch"),
    ("Freshly dropped limited launch edition mechanical keyboard is here now", "New Product Launch"),
]

POSITIVE_WORDS = {
    "amazing", "awesome", "best", "better", "bright", "brilliant", "clean",
    "comfortable", "confident", "delight", "easy", "effortless", "empower",
    "exclusive", "fast", "faster", "favorite", "free", "fresh", "friendly",
    "great", "grow", "growth", "happy", "healthy", "honest", "improved",
    "innovative", "instant", "joy", "leading", "love", "loved", "modern",
    "natural", "perfect", "powerful", "premium", "proven", "quality", "quick",
    "reliable", "revolutionary", "reward", "save", "seamless", "secure",
    "simple", "smart", "smarter", "smooth", "special", "strong", "success",
    "sustainable", "trusted", "upgrade", "verified", "win", "winning", "wonderful",
}

NEGATIVE_WORDS = {
    "bad", "bloated", "boring", "broken", "costly", "expensive", "fail",
    "frustrating", "hard", "hidden", "hurt", "hurting", "legacy", "lose",
    "manual", "miss", "mistake", "mistakes", "never", "overpriced", "pain",
    "problem", "risk", "slow", "stress", "stressful", "stuck", "tired",
    "trouble", "wait", "waiting", "waste", "wasting", "worst", "wrong",
}

NEGATIONS = {"not", "no", "never", "don't", "dont", "without", "stop", "quit"}
INTENSIFIERS = {"very", "extremely", "super", "really", "ultra", "mega", "massive", "huge", "totally"}

POWER_WORDS = {
    "free", "new", "instant", "exclusive", "proven", "guaranteed", "limited",
    "secret", "discover", "unlock", "save", "boost", "effortless", "fast",
    "ultimate", "breakthrough", "essential", "now", "today", "easy", "powerful",
    "trusted", "certified", "official", "premium", "revolutionary", "bonus",
    "verified", "smart", "transform", "upgrade", "introducing", "hurry",
}

# Exact 7 requested canonical CTAs + matching synonyms
CTA_CANONICAL_RULES: List[Tuple[str, List[str]]] = [
    ("Shop Now", ["shop now", "shop deals", "shop collection", "shop today", "shop", "browse store"]),
    ("Buy Now", ["buy now", "order now", "purchase now", "add to cart", "get yours", "checkout", "buy", "order"]),
    ("Sign Up", ["sign up", "signup", "register now", "register", "create account", "join now", "join free", "start free trial", "try free", "get started", "start now"]),
    ("Download Now", ["download now", "download guide", "download app", "download", "get app", "install now", "install", "get guide", "get ebook"]),
    ("Contact Us", ["contact us", "contact sales", "book demo", "request demo", "schedule demo", "get quote", "talk to us", "call now", "consult", "contact"]),
    ("Subscribe", ["subscribe now", "subscribe", "join newsletter", "follow us", "get updates", "join waitlist", "notify me"]),
    ("Learn More", ["learn more", "read more", "discover more", "explore more", "see how", "find out", "discover", "explore", "watch now", "watch demo", "compare plans", "view details", "learn"]),
]

# Exact 5 requested offer types + supplementary types
OFFER_PATTERNS: List[Tuple[str, str, int]] = [
    ("Percentage discounts", r"\b\d{1,2}%\s*(?:off|discount|savings?|cashback)\b|\b(?:save|get|up\s+to|flat)\s+\d{1,2}%\b|\b\d{1,2}\s+percent\s+off\b", 0),
    ("Free shipping", r"\bfree\s+(?:express\s+|standard\s+|worldwide\s+|carbon[- ]neutral\s+)?(?:shipping|delivery)\b", 0),
    ("Limited-time offers", r"\blimited[- ]time\s*(?:offer|deal|sale|only)?\b|\bends?\s+(?:tonight|today|soon|tomorrow|sunday|friday)\b|\blast\s+(?:chance|day|weekend|hours?)\b|\bflash\s+(?:sale|drop)\b|\btoday\s+only\b|\bfinal\s+\d+\s*hours?\b|\bhurry\b|\bexpires?\b", 0),
    ("Buy one get one", r"\bbuy\s+one\s+get\s+one(?:\s+free|\s+\d+%\s+off)?\b|\bbogo\b|\b2\s+for\s+1\b", 0),
    ("Free trials", r"\b\d+[- ]?day\s+free\s+trial\b|\bfree\s+trial\b|\btry\s+(?:it\s+)?free\b|\bstart\s+free\b|\bfree\s+beta\b", 0),
    ("Fixed currency discount", r"(?:save|off|flat|voucher|coupon|credit|cashback)\s*(?:of\s*)?(?:\$|₹|€|£)\s?\d+(?:[.,]\d+)?|(?:\$|₹|€|£)\s?\d+(?:[.,]\d+)?\s*(?:off|voucher|credit|discount|cashback)", 1),
    ("Promo / coupon code", r"\b(?:promo|coupon|use)?\s*code[:\s]+[A-Z0-9]{4,14}\b", 1),
    ("Bundle deal", r"\bbundle\s+(?:offer|deal|and\s+save)\b|\bpackage\s+deal\b", 1),
    ("Money-back guarantee", r"\bmoney[- ]back\s+guarantee\b|\brisk[- ]free\b|\bcancel\s+anytime\b", 1),
]

URGENCY_PATTERNS = [
    r"\blimited\s+(?:time|stock|edition|offer|seats?|spots?)\b",
    r"\bends?\s+(?:tonight|today|soon|tomorrow|sunday|friday)\b",
    r"\blast\s+(?:chance|day|call|weekend|hours?)\b",
    r"\bhurry\b",
    r"\bact\s+fast\b",
    r"\bfinal\s+(?:call|hours?|day|24\s*hours?)\b",
    r"\bonly\s+\d+\s+(?:left|remaining|seats?|spots?|units?)\b",
    r"\bwhile\s+supplies\s+last\b",
    r"\bselling\s+out\b",
    r"\balmost\s+sold\s+out\b",
    r"\bexpires?\b",
    r"\bflash\s+(?:sale|drop)\b",
    r"\bcountdown\b",
    r"\btoday\s+only\b",
]

BENEFIT_PATTERNS: List[Tuple[str, List[str]]] = [
    ("Cost Savings", [r"\bsave\s+(?:money|\$|₹|€|£|\d+%|big)", r"\bcut\s+(?:costs?|bills?|expenses?)\b", r"\blow(?:er|est)?\s+(?:cost|price|fee|bills?)", r"\bno\s+hidden\s+fees?", r"\baffordable\b", r"\bfree\s+shipping\b"]),
    ("Time Efficiency", [r"\bsave\s+(?:time|hours?)", r"\bin\s+(?:minutes?|seconds?)\b", r"\binstant(?:ly)?\b", r"\bautomat(?:e|ed|ion)\b", r"\bfast(?:er)?\b", r"\bstreamline\b", r"\bquick(?:ly)?\b"]),
    ("Productivity & Performance", [r"\bboost\b", r"\bproductiv(?:e|ity)\b", r"\befficien(?:t|cy)\b", r"\bperformance\b", r"\bdouble\b", r"\bgrow(?:th)?\b", r"\bresults?\b"]),
    ("Ease of Use", [r"\beasy\b", r"\bsimple\b", r"\bsimplify\b", r"\beffortless\b", r"\bseamless\b", r"\bzero\s+downtime\b", r"\bintuitive\b", r"\bstress[- ]?free\b"]),
    ("Quality & Reliability", [r"\bpremium\b", r"\bdurable\b", r"\blasts?\s+(?:forever|longer|\d+\s+days?)\b", r"\bquality\b", r"\breliable\b", r"\btrusted\b", r"\bcraft(?:ed|smanship)?\b", r"\buptime\b"]),
    ("Security & Privacy", [r"\bsecur(?:e|ity)\b", r"\bencrypt(?:ed|ion)\b", r"\bprivacy\b", r"\bprotected?\b", r"\bsoc\s?2\b", r"\bgdpr\b", r"\bcompliant\b"]),
    ("Health & Wellness", [r"\bhealth(?:y|ier)?\b", r"\bwellness\b", r"\bfitness\b", r"\bsleep\b", r"\bskin(?:care)?\b", r"\bcomfort(?:able)?\b", r"\benergy\b", r"\brecovery\b"]),
    ("Sustainability", [r"\bsustainab(?:le|ility)\b", r"\beco[- ]?friendly\b", r"\brecycled?\b", r"\bcarbon\b", r"\brenewable\b", r"\bplanet\b", r"\bethical\b"]),
]

# Exact 5 requested language-based audience indicator groups
AUDIENCE_PATTERNS: List[Tuple[str, List[str]]] = [
    ("Students", [r"\bstudents?\b", r"\bcampus\b", r"\bschool\b", r"\bcollege\b", r"\buniversity\b", r"\bbeginners?\b", r"\blearners?\b", r"\bcohort\b", r"\bexam\b", r"\bgraduates?\b"]),
    ("Professionals", [r"\bprofessionals?\b", r"\bdevelopers?\b", r"\bengineers?\b", r"\bmarketers?\b", r"\bdesigners?\b", r"\bfreelancers?\b", r"\bexecutives?\b", r"\bmanagers?\b", r"\bleaders?\b", r"\bremote\s+workers?\b", r"\bcareer\b", r"\bdevops\b"]),
    ("Parents", [r"\bparents?\b", r"\bfamil(?:y|ies)\b", r"\bkids?\b", r"\bbaby\b", r"\bchildren\b", r"\btoddlers?\b", r"\bmom(?:s)?\b", r"\bdad(?:s)?\b", r"\bhousehold\b"]),
    ("Businesses", [r"\bbusiness(?:es)?\b", r"\bsmall\s+business\b", r"\bsme\b", r"\bsmb\b", r"\bstartups?\b", r"\benterprise(?:s)?\b", r"\bteams?\b", r"\bcompan(?:y|ies)\b", r"\bagenc(?:y|ies)\b", r"\bfounders?\b", r"\bb2b\b", r"\borganizations?\b"]),
]


def tokenize(text: str) -> List[str]:
    if not text:
        return []
    raw_tokens = re.findall(r"[a-z0-9%$₹€£']+", text.lower())
    return [t.strip("'") for t in raw_tokens if len(t.strip("'")) > 1 and t.strip("'") not in STOPWORDS]


def extract_ngrams(tokens: List[str]) -> List[str]:
    bigrams = [f"{tokens[i]}_{tokens[i + 1]}" for i in range(len(tokens) - 1)]
    return tokens + bigrams


class MarketingMessageClassifier:
    """Explainable TF-IDF weighted Multinomial Naive Bayes classifier."""

    def __init__(self, corpus: List[Tuple[str, str]]):
        self.categories = sorted({label for _, label in corpus})
        self.doc_count = len(corpus)
        self.class_doc_counts: Counter = Counter()
        self.class_tf: Dict[str, Counter] = defaultdict(Counter)
        self.class_total_weight: Dict[str, float] = defaultdict(float)
        self.df: Counter = Counter()
        self.vocab: set = set()

        tokenized_docs = []
        for text, label in corpus:
            toks = extract_ngrams(tokenize(text))
            tokenized_docs.append((toks, label))
            self.class_doc_counts[label] += 1
            for term in set(toks):
                self.df[term] += 1
                self.vocab.add(term)

        self.idf: Dict[str, float] = {
            term: math.log((1 + self.doc_count) / (1 + freq)) + 1.0
            for term, freq in self.df.items()
        }

        for toks, label in tokenized_docs:
            counts = Counter(toks)
            for term, cnt in counts.items():
                w = (1.0 + math.log(cnt)) * self.idf[term]
                self.class_tf[label][term] += w
                self.class_total_weight[label] += w

        self.vocab_size = max(len(self.vocab), 1)

    def predict(self, text: str) -> Dict[str, Any]:
        toks = extract_ngrams(tokenize(text))
        if not toks:
            return {
                "category": "Brand Awareness",
                "confidence": 0.2,
                "probabilities": [{"category": "Brand Awareness", "score": 0.2}],
                "topContributingTerms": [],
                "method": "Explainable TF-IDF Multinomial Naive Bayes",
            }

        tf_counts = Counter(toks)
        log_scores: Dict[str, float] = {}
        term_contribs: Dict[str, List[Tuple[str, float]]] = defaultdict(list)

        for label in self.categories:
            prior = math.log(self.class_doc_counts[label] / self.doc_count)
            denom = self.class_total_weight[label] + self.vocab_size
            score = prior
            for term, cnt in tf_counts.items():
                if term in self.idf:
                    weight = (1.0 + math.log(cnt)) * self.idf[term]
                    likelihood = (self.class_tf[label].get(term, 0.0) + 1.0) / denom
                    contrib = weight * math.log(likelihood)
                    score += contrib
                    # Track positive signal relative to uniform baseline for explainability
                    baseline = weight * math.log(1.0 / denom)
                    if contrib > baseline:
                        term_contribs[label].append((term.replace("_", " "), round(contrib - baseline, 3)))
            log_scores[label] = score

        temperature = max(4.2, math.sqrt(max(len(tf_counts), 1)) * 1.9)
        max_score = max(log_scores.values())
        exp_scores = {k: math.exp((v - max_score) / temperature) for k, v in log_scores.items()}
        total_exp = sum(exp_scores.values()) or 1.0
        probs = sorted(
            [{"category": k, "score": round(v / total_exp, 4)} for k, v in exp_scores.items()],
            key=lambda x: x["score"],
            reverse=True,
        )

        top_cat = probs[0]["category"]
        top_score = round(min(max(probs[0]["score"], 0.14), 0.95), 4)
        top_terms = [
            t for t, _ in sorted(term_contribs[top_cat], key=lambda x: x[1], reverse=True)[:6]
        ]

        return {
            "category": top_cat,
            "confidence": top_score,
            "probabilities": probs[:5],
            "topContributingTerms": top_terms,
            "method": "Explainable TF-IDF Multinomial Naive Bayes",
        }


CLASSIFIER = MarketingMessageClassifier(TRAINING_CORPUS)


def analyze_sentiment(text: str) -> Dict[str, Any]:
    raw_tokens = re.findall(r"[a-z']+", (text or "").lower())
    score = 0.0
    pos_hits: List[str] = []
    neg_hits: List[str] = []

    for i, word in enumerate(raw_tokens):
        negated = any(raw_tokens[j] in NEGATIONS for j in range(max(0, i - 2), i))
        boost = 1.35 if (i > 0 and raw_tokens[i - 1] in INTENSIFIERS) else 1.0

        if word in POSITIVE_WORDS:
            val = -1.0 * boost if negated else 1.0 * boost
            score += val
            if not negated:
                pos_hits.append(word)
        elif word in NEGATIVE_WORDS:
            val = 1.0 * boost * 0.6 if negated else -1.0 * boost
            score += val
            if not negated:
                neg_hits.append(word)

    norm = max(-1.0, min(1.0, score / max(math.sqrt(len(raw_tokens) + 1), 2.5)))
    exclamations = (text or "").count("!")
    has_urgency = any(re.search(p, text or "", re.IGNORECASE) for p in URGENCY_PATTERNS)

    if norm >= 0.22:
        label = "Positive"
    elif norm <= -0.18:
        label = "Problem-Focused / Critical"
    elif has_urgency or exclamations >= 2:
        label = "Urgent / Persuasive"
    else:
        label = "Neutral / Informative"

    return {
        "label": label,
        "score": round(norm, 3),
        "positiveTerms": sorted(set(pos_hits))[:6],
        "negativeTerms": sorted(set(neg_hits))[:6],
    }


def analyze_headline(headline: str) -> Dict[str, Any]:
    clean = (headline or "").strip()
    words = clean.split()
    lower_tokens = [re.sub(r"[^a-z0-9]", "", w.lower()) for w in words]
    power_hits = sorted({w for w in lower_tokens if w in POWER_WORDS})
    has_number = bool(re.search(r"\d", clean))
    has_question = "?" in clean
    has_exclamation = "!" in clean
    has_urgency = any(re.search(p, clean, re.IGNORECASE) for p in URGENCY_PATTERNS)

    score = 45
    if 4 <= len(words) <= 12:
        score += 18
    elif 1 <= len(words) <= 16:
        score += 8
    score += min(len(power_hits) * 8, 20)
    if has_number:
        score += 8
    if has_question:
        score += 5
    if has_urgency:
        score += 6
    if 20 <= len(clean) <= 75:
        score += 5
    score = min(score, 98)

    hooks = []
    if has_number:
        hooks.append("Numeric / Quantified")
    if has_question:
        hooks.append("Curiosity / Question")
    if has_urgency:
        hooks.append("Urgency / Time-Sensitive")
    if power_hits:
        hooks.append("Power-Word Driven")
    if not hooks:
        hooks.append("Direct Statement")

    return {
        "text": clean,
        "wordCount": len(words),
        "charCount": len(clean),
        "powerWords": power_hits,
        "hooks": hooks,
        "clarityScore": score,
        "hasNumber": has_number,
        "hasQuestion": has_question,
        "hasExclamation": has_exclamation,
    }


def detect_cta(cta_field: str, combined_text: str) -> Dict[str, Any]:
    clean_cta = (cta_field or "").strip()
    source = "Provided CTA field" if clean_cta else "Inferred from ad copy"
    search_target = clean_cta.lower() if clean_cta else (combined_text or "").lower()

    detected = None
    matched_phrase = ""
    confidence = 0.0

    for canonical, phrases in CTA_CANONICAL_RULES:
        for phrase in phrases:
            if re.search(rf"\b{re.escape(phrase)}\b", search_target):
                detected = canonical
                matched_phrase = phrase
                # Exact CTA field match gives higher confidence than copy inference
                confidence = 0.96 if clean_cta and phrase == clean_cta.lower() else (0.88 if clean_cta else 0.72)
                break
        if detected:
            break

    if not detected:
        if clean_cta:
            detected = clean_cta
            matched_phrase = clean_cta
            confidence = 0.75
        else:
            detected = "Not detected"
            source = "No matching CTA phrase found"
            confidence = 0.0

    is_urgent = any(re.search(p, clean_cta or combined_text, re.IGNORECASE) for p in URGENCY_PATTERNS) or bool(
        re.search(r"\b(now|today|instant|immediately)\b", clean_cta, re.IGNORECASE)
    )

    strength = 30
    if detected != "Not detected":
        strength += 35
    if matched_phrase and detected in {c for c, _ in CTA_CANONICAL_RULES}:
        strength += 15
    if clean_cta and 1 <= len(clean_cta.split()) <= 4:
        strength += 8
    if is_urgent:
        strength += 10
    strength = min(strength, 98)

    return {
        "text": clean_cta or (matched_phrase.title() if matched_phrase else "Not specified"),
        "detectedCta": detected,
        "category": detected,
        "matchedPhrase": matched_phrase,
        "matchedFrom": source,
        "confidence": round(confidence, 2),
        "isUrgent": is_urgent,
        "actionWordCount": len((clean_cta or "").split()),
        "strengthScore": strength,
    }


def extract_offers(text: str) -> Dict[str, Any]:
    found: List[Dict[str, Any]] = []
    seen = set()

    for offer_type, pattern, tier in OFFER_PATTERNS:
        flags = 0 if offer_type == "Promo / coupon code" else re.IGNORECASE
        m = re.search(pattern, text or "", flags)
        if m and offer_type not in seen:
            seen.add(offer_type)
            found.append({
                "type": offer_type,
                "evidence": m.group(0).strip(),
                "isCoreType": tier == 0,
                "confidence": 0.92 if tier == 0 else 0.85,
            })

    has_urgency = any(re.search(p, text or "", re.IGNORECASE) for p in URGENCY_PATTERNS)
    primary = found[0]["type"] if found else "No explicit promotional offer detected"
    summary = (
        "; ".join(f"{item['type']} (\"{item['evidence']}\")" for item in found[:4])
        if found
        else "No explicit discount, free shipping, limited-time offer, BOGO, or free trial language detected."
    )

    return {
        "primaryOffer": primary,
        "hasOffer": len(found) > 0,
        "hasUrgency": has_urgency,
        "detectedOffers": found,
        "summary": summary,
    }


def extract_benefits(text: str) -> List[Dict[str, str]]:
    benefits: List[Dict[str, str]] = []
    for benefit_label, patterns in BENEFIT_PATTERNS:
        for pat in patterns:
            m = re.search(pat, text or "", re.IGNORECASE)
            if m:
                benefits.append({"benefit": benefit_label, "evidence": m.group(0).strip()})
                break
    return benefits


def extract_audience_indicators(text: str) -> Dict[str, Any]:
    indicators: List[Dict[str, Any]] = []
    for label, patterns in AUDIENCE_PATTERNS:
        for pat in patterns:
            m = re.search(pat, text or "", re.IGNORECASE)
            if m:
                indicators.append({
                    "segment": label,
                    "evidence": m.group(0).strip(),
                    "confidence": 0.78,
                })
                break

    if not indicators:
        indicators.append({
            "segment": "General consumers",
            "evidence": "No niche audience-specific keywords detected in text",
            "confidence": 0.55,
        })

    return {
        "indicators": indicators,
        "disclaimer": (
            "Language-based indicators inferred strictly from text cues. "
            "Actual target audience demographics cannot be verified without source platform targeting data."
        ),
    }


def classify_creative(ad: Dict[str, Any]) -> Dict[str, Any]:
    """
    Classifies creative strictly into: Image, Video, Carousel, or Text-based.
    Uses ONLY provided metadata or media URL/extension — NEVER pretends to inspect pixels/video content.
    """
    explicit = str(ad.get("creativeType") or ad.get("creativeFormat") or "").strip()
    image_url = str(ad.get("imageUrl") or "").strip()
    platform = str(ad.get("platform") or "").strip().lower()
    lower_exp = explicit.lower()

    if "video" in lower_exp or "reel" in lower_exp or "story" in lower_exp and "video" in lower_exp:
        fmt, source, conf = "Video", f"Provided metadata (creativeType: '{explicit}')", 0.98
    elif "carousel" in lower_exp or "slide" in lower_exp:
        fmt, source, conf = "Carousel", f"Provided metadata (creativeType: '{explicit}')", 0.98
    elif any(k in lower_exp for k in ["image", "static", "banner", "photo", "graphic", "display"]):
        fmt, source, conf = "Image", f"Provided metadata (creativeType: '{explicit}')", 0.95
    elif any(k in lower_exp for k in ["text", "search"]):
        fmt, source, conf = "Text-based", f"Provided metadata (creativeType: '{explicit}')", 0.95
    elif image_url:
        if re.search(r"\.(mp4|mov|webm|m4v)(\?|$)", image_url, re.IGNORECASE):
            fmt, source, conf = "Video", "Detected video file extension in media URL", 0.9
        else:
            fmt, source, conf = "Image", "Uploaded/provided image URL present", 0.88
    elif "youtube" in platform or "tiktok" in platform:
        fmt, source, conf = "Video", f"Inferred from platform metadata ('{ad.get('platform')}')", 0.62
    else:
        fmt, source, conf = "Text-based", "No image/video media metadata supplied", 0.72

    return {
        "format": fmt,
        "rawMetadata": explicit or "Not specified",
        "source": source,
        "confidence": conf,
        "mediaContentAnalyzed": False,
        "transparencyNote": (
            "Classified solely from supplied metadata and media URL presence. "
            "No image/video computer-vision content analysis was performed."
        ),
    }


def extract_keywords(text: str, top_k: int = 8) -> List[str]:
    toks = tokenize(text)
    if not toks:
        return []
    counts = Counter(toks)
    scored = [(term, cnt * CLASSIFIER.idf.get(term, 1.5)) for term, cnt in counts.items()]
    scored.sort(key=lambda x: x[1], reverse=True)
    return [t for t, _ in scored[:top_k]]


def analyze_copy_metrics(copy_text: str) -> Dict[str, Any]:
    clean = (copy_text or "").strip()
    words = clean.split()
    sentences = [s for s in re.split(r"[.!?]+", clean) if s.strip()]
    avg_wps = round(len(words) / max(len(sentences), 1), 1)

    if len(words) == 0:
        bucket = "Empty"
    elif len(words) <= 20:
        bucket = "Short & Punchy"
    elif len(words) <= 55:
        bucket = "Medium / Balanced"
    else:
        bucket = "Long-Form / Detailed"

    if avg_wps <= 12:
        readability = "Very Accessible"
    elif avg_wps <= 20:
        readability = "Standard"
    else:
        readability = "Complex / Detailed"

    return {
        "wordCount": len(words),
        "charCount": len(clean),
        "sentenceCount": len(sentences),
        "avgWordsPerSentence": avg_wps,
        "lengthBucket": bucket,
        "readability": readability,
        "keywords": extract_keywords(clean, 8),
    }


def analyze_ad(ad: Dict[str, Any]) -> Dict[str, Any]:
    brand = str(ad.get("brand") or ad.get("brandName") or "").strip()
    platform = str(ad.get("platform") or "").strip()
    headline = str(ad.get("headline") or "").strip()
    description = str(ad.get("description") or "").strip()
    ad_copy = str(ad.get("adCopy") or "").strip()
    cta_input = str(ad.get("callToAction") or ad.get("cta") or "").strip()
    creative_input = str(ad.get("creativeType") or ad.get("creativeFormat") or "").strip()
    image_url = str(ad.get("imageUrl") or "").strip()

    body_text = " ".join(part for part in [description, ad_copy] if part)
    combined_text = " ".join(part for part in [headline, description, ad_copy, cta_input] if part)

    message_cls = CLASSIFIER.predict(combined_text)
    sentiment = analyze_sentiment(combined_text)
    headline_info = analyze_headline(headline)
    copy_info = analyze_copy_metrics(body_text or ad_copy)
    cta_info = detect_cta(cta_input, combined_text)
    offer_info = extract_offers(combined_text)
    benefits = extract_benefits(combined_text)
    audience_result = extract_audience_indicators(combined_text)
    creative_info = classify_creative(ad)

    # Structured 5-part Advertisement Summary
    benefit_names = ", ".join(b["benefit"] for b in benefits[:3]) or "No specific product benefits explicitly stated"
    audience_names = ", ".join(a["segment"] for a in audience_result["indicators"][:2])
    approach_parts = [f"{message_cls['category']} positioning", f"{sentiment['label'].lower()} tone"]
    if creative_info["format"]:
        approach_parts.append(f"{creative_info['format']} format")
    marketing_approach = " with ".join(approach_parts[:2]) + (f" ({creative_info['format']} metadata)" if creative_info["format"] else "")

    summary_text = (
        f"{brand or 'This advertiser'} leads with a {message_cls['category']} message "
        f"({int(round(message_cls['confidence'] * 100))}% confidence) on {platform or 'this platform'}. "
        f"Key benefits highlighted: {benefit_names.lower()}. "
        f"Offer: {offer_info['primaryOffer']}. "
        f"CTA: {cta_info['detectedCta']}. "
        f"Language cues suggest {audience_names.lower()}."
    )

    structured_summary = {
        "mainMessage": f"{message_cls['category']} — {headline or 'No headline provided'}",
        "productBenefits": benefit_names,
        "promotionalOffer": offer_info["summary"] if offer_info["hasOffer"] else "None explicitly detected",
        "cta": f"{cta_info['detectedCta']} ({cta_info['matchedFrom']})",
        "marketingApproach": marketing_approach,
        "text": summary_text,
    }

    provenance = {
        "verifiedFields": {
            "brand": brand or "Not provided",
            "headline": headline or "Not provided",
            "description": description or "Not provided",
            "adCopyProvided": bool(ad_copy),
            "platform": platform or "Not provided",
            "rawCreativeType": creative_input or "Not provided",
            "rawCallToAction": cta_input or "Not provided",
            "hasMediaUrl": bool(image_url),
        },
        "predictedFields": [
            "messageCategory",
            "categoryConfidence",
            "categoryProbabilities",
            "topContributingTerms",
            "sentiment",
            "ctaAnalysis",
            "offerAnalysis",
            "productBenefits",
            "targetAudienceIndicators",
            "creativeFormatAnalysis",
            "summary",
        ],
        "disclaimer": (
            "Model predictions are generated automatically using an explainable TF-IDF Multinomial Naive Bayes "
            "classifier and rule-based extractors. Always distinguish predictions from verified advertisement metadata."
        ),
    }

    return {
        "engine": "AdScope Python NLP Engine v2.0",
        "method": "Explainable TF-IDF + Multinomial Naive Bayes + Rule-Based Extraction",
        "headlineAnalysis": headline_info,
        "copyAnalysis": copy_info,
        "ctaAnalysis": cta_info,
        "offerAnalysis": offer_info,
        "productBenefits": benefits,
        "targetAudienceIndicators": audience_result["indicators"],
        "audienceDisclaimer": audience_result["disclaimer"],
        "creativeFormatAnalysis": creative_info,
        "messageCategory": message_cls["category"],
        "categoryConfidence": message_cls["confidence"],
        "categoryProbabilities": message_cls["probabilities"],
        "topContributingTerms": message_cls["topContributingTerms"],
        "sentiment": sentiment,
        "keywords": extract_keywords(combined_text, 10),
        "summary": structured_summary,
        "interpretation": summary_text,
        "provenance": provenance,
        "dataLabel": "Model Prediction (Automated Python NLP)",
    }


def generate_insights(ads: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Generate clearly separated measured data and automated NLP interpretations."""
    total = len(ads)
    if total == 0:
        return {
            "measuredData": {
                "totalAds": 0,
                "uniqueBrands": 0,
                "messageCategories": [],
                "topCtas": [],
                "creativeFormats": [],
                "commonOffers": [],
                "platforms": [],
                "sentimentBreakdown": [],
                "topBenefits": [],
                "brandProfiles": [],
            },
            "aiInterpretations": [],
            "disclaimer": "AI/NLP interpretations are automatically derived from stored advertisements.",
        }

    cat_counts: Counter = Counter()
    cta_counts: Counter = Counter()
    format_counts: Counter = Counter()
    offer_counts: Counter = Counter()
    platform_counts: Counter = Counter()
    sentiment_counts: Counter = Counter()
    benefit_counts: Counter = Counter()
    brand_stats: Dict[str, Dict[str, Any]] = defaultdict(
        lambda: {"count": 0, "categories": Counter(), "ctas": Counter(), "formats": Counter(), "offers": 0, "avgHeadlineScore": []}
    )

    for ad in ads:
        analysis = ad.get("analysis") if (ad.get("analysis") or {}).get("messageCategory") else analyze_ad(ad)
        brand = str(ad.get("brand") or ad.get("brandName") or "Unknown Brand").strip()
        platform = str(ad.get("platform") or "Other").strip()
        cat = analysis.get("messageCategory") or ad.get("category") or "Uncategorized"
        cta_txt = analysis.get("ctaAnalysis", {}).get("detectedCta") or ad.get("callToAction") or ad.get("cta") or "Not detected"
        fmt = analysis.get("creativeFormatAnalysis", {}).get("format") or ad.get("creativeType") or ad.get("creativeFormat") or "Text-based"
        offer = analysis.get("offerAnalysis", {}).get("primaryOffer") or "No explicit promotional offer detected"
        sent = analysis.get("sentiment", {}).get("label") or "Neutral / Informative"

        cat_counts[cat] += 1
        cta_counts[cta_txt] += 1
        format_counts[fmt] += 1
        if offer != "No explicit promotional offer detected" and offer != "No Explicit Promotional Offer":
            offer_counts[offer] += 1
        platform_counts[platform] += 1
        sentiment_counts[sent] += 1
        for b in analysis.get("productBenefits", []):
            benefit_counts[b.get("benefit", "Other")] += 1

        bs = brand_stats[brand]
        bs["count"] += 1
        bs["categories"][cat] += 1
        bs["ctas"][cta_txt] += 1
        bs["formats"][fmt] += 1
        if offer != "No explicit promotional offer detected" and offer != "No Explicit Promotional Offer":
            bs["offers"] += 1
        hs = analysis.get("headlineAnalysis", {}).get("clarityScore")
        if isinstance(hs, (int, float)):
            bs["avgHeadlineScore"].append(hs)

    def to_list(counter: Counter, key_name: str = "label", limit: int = 10):
        return [
            {key_name: k, "count": v, "percentage": round((v / total) * 100, 1)}
            for k, v in counter.most_common(limit)
        ]

    brand_profiles = []
    for brand, bs in sorted(brand_stats.items(), key=lambda kv: kv[1]["count"], reverse=True):
        scores = bs["avgHeadlineScore"]
        brand_profiles.append({
            "brandName": brand,
            "adCount": bs["count"],
            "dominantCategory": bs["categories"].most_common(1)[0][0] if bs["categories"] else "N/A",
            "dominantFormat": bs["formats"].most_common(1)[0][0] if bs["formats"] else "N/A",
            "dominantCta": bs["ctas"].most_common(1)[0][0] if bs["ctas"] else "N/A",
            "promotionalShare": round((bs["offers"] / bs["count"]) * 100, 1),
            "avgHeadlineScore": round(sum(scores) / len(scores), 1) if scores else 0.0,
        })

    measured = {
        "totalAds": total,
        "uniqueBrands": len(brand_stats),
        "messageCategories": to_list(cat_counts, "category", 10),
        "topCtas": to_list(cta_counts, "cta", 10),
        "creativeFormats": to_list(format_counts, "format", 10),
        "commonOffers": to_list(offer_counts, "offer", 10),
        "platforms": to_list(platform_counts, "platform", 10),
        "sentimentBreakdown": to_list(sentiment_counts, "sentiment", 6),
        "topBenefits": to_list(benefit_counts, "benefit", 8),
        "brandProfiles": brand_profiles,
    }

    interpretations: List[Dict[str, Any]] = []
    top_cat, top_cat_n = cat_counts.most_common(1)[0]
    interpretations.append({
        "title": f"Dominant Message Theme: {top_cat}",
        "type": "Messaging Strategy Interpretation",
        "confidence": "High" if top_cat_n / total >= 0.3 else "Moderate",
        "summary": (
            f"{top_cat} represents {round((top_cat_n / total) * 100, 1)}% ({top_cat_n}/{total}) of analyzed creatives, "
            f"highlighting the primary persuasion angle used across your collected dataset."
        ),
        "evidence": f"Measured share: {top_cat_n} of {total} ads",
    })

    top_fmt, top_fmt_n = format_counts.most_common(1)[0]
    interpretations.append({
        "title": f"Primary Creative Format: {top_fmt}",
        "type": "Creative Mix Interpretation",
        "confidence": "High" if top_fmt_n / total >= 0.35 else "Moderate",
        "summary": (
            f"{top_fmt} is the most common format based on supplied metadata ({round((top_fmt_n / total) * 100, 1)}%). "
            f"Under-represented formats may present differentiation opportunities."
        ),
        "evidence": f"Measured count: {top_fmt_n} {top_fmt} ads",
    })

    promo_ads = sum(offer_counts.values())
    promo_ratio = round((promo_ads / total) * 100, 1)
    interpretations.append({
        "title": f"Promotional Intensity: {promo_ratio}% Offer-Led",
        "type": "Offer Strategy Interpretation",
        "confidence": "Moderate",
        "summary": (
            "The dataset leans heavily on explicit price or trial incentives."
            if promo_ratio >= 50
            else "Advertisers balance direct promotional incentives with value/feature-led messaging."
            if promo_ratio >= 25
            else "Brands emphasize awareness, benefits, or proof over frequent discounts."
        ),
        "evidence": f"{promo_ads} of {total} ads contain explicit offer expressions",
    })

    if len(brand_profiles) >= 2:
        b1, b2 = brand_profiles[0], brand_profiles[1]
        interpretations.append({
            "title": f"Brand Positioning: {b1['brandName']} vs {b2['brandName']}",
            "type": "Competitive Positioning Interpretation",
            "confidence": "Moderate",
            "summary": (
                f"{b1['brandName']} centers on {b1['dominantCategory']} ({b1['promotionalShare']}% offer-led, CTA '{b1['dominantCta']}'), "
                f"while {b2['brandName']} emphasizes {b2['dominantCategory']} ({b2['promotionalShare']}% offer-led, CTA '{b2['dominantCta']}')."
            ),
            "evidence": f"Compared top 2 brands by volume ({b1['adCount']} vs {b2['adCount']} ads)",
        })

    return {
        "measuredData": measured,
        "aiInterpretations": interpretations,
        "disclaimer": (
            "Measured Data reflects exact counts from your MongoDB database. "
            "AI/NLP Interpretations are automatically produced using explainable TF-IDF Multinomial Naive Bayes "
            "classification and rule-based extractors."
        ),
    }
