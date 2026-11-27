import Groq from "groq-sdk";
import Replicate from "replicate";
import { tavily } from "@tavily/core";
type TavilyClient = ReturnType<typeof tavily>;

type AIClients = {
  groq?: Groq;
  tavilyKey?: string;
  replicateToken?: string;
  replicate?: Replicate;
  tavilyClient?: TavilyClient;
};

let _ai: AIClients | null = null;

function getAI(): AIClients | null {
  console.log("[AI][getAI] Initializing client lookup...");
  if (_ai) {
    console.log("[AI][getAI] Reusing cached client instances.");
    return _ai;
  }
  // Env-only key check
  const groqKey = process.env.GROQ_API_KEY;
  const tavilyKey = process.env.TAVILY_API_KEY;
  const replicateToken = process.env.REPLICATE_API_TOKEN;

  if ((!groqKey || groqKey === "undefined") && (!tavilyKey || tavilyKey === "undefined") && (!replicateToken || replicateToken === "undefined")) {
    console.warn("[AI][getAI] API keys are missing or undefined. AI calls will skip and fallback will be used.");
    return null;
  }
  console.log("[AI][getAI] API key detected. Creating clients.");
  _ai = {
    groq: groqKey && groqKey !== "undefined" ? new Groq({ apiKey: groqKey }) : undefined,
    tavilyKey: tavilyKey && tavilyKey !== "undefined" ? tavilyKey : undefined,
    replicateToken: replicateToken && replicateToken !== "undefined" ? replicateToken : undefined,
    replicate: replicateToken && replicateToken !== "undefined" ? new Replicate() : undefined,
    tavilyClient: tavilyKey && tavilyKey !== "undefined" ? tavily({ apiKey: tavilyKey }) : undefined,
  };
  console.log("[AI][getAI] Clients created successfully.");
  return _ai;
}

const GROQ_MODELS = [
  "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b",
  "openai/gpt-oss-20b",
] as const;

const REPLICATE_MODELS = [
  "black-forest-labs/flux-2-pro",
  "black-forest-labs/flux-1.1-pro",
  "black-forest-labs/flux-schnell",
] as const;

type GroqChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

function buildGroqParams(model: string, messages: GroqChatMessage[], maxCompletionTokens: number) {
  const base: Record<string, any> = {
    model,
    messages,
    max_completion_tokens: maxCompletionTokens,
  };
  if (model.startsWith("qwen/")) {
    // Disable thinking mode on Qwen 3.8 so completion tokens go directly to output
    base.reasoning_effort = "none";
  } else if (model.startsWith("openai/gpt-oss-")) {
    // Keep reasoning concise and hidden so it never starves message.content
    base.reasoning_effort = "low";
    base.reasoning_format = "hidden";
  }
  return base;
}

async function createGroqCompletion(
  client: Groq,
  messages: GroqChatMessage[],
  opts: { maxCompletionTokens?: number; logTag?: string } = {}
): Promise<string> {
  const maxCompletionTokens = opts.maxCompletionTokens ?? 4096;
  const tag = opts.logTag || "[Groq]";
  let lastError: unknown = null;

  for (const model of GROQ_MODELS) {
    try {
      const params = buildGroqParams(model, messages, maxCompletionTokens);
      const result = await client.chat.completions.create(params as any);
      const choice = result?.choices?.[0];
      const text = (choice?.message?.content ?? "").trim();
      if (text) {
        return text;
      }
      console.warn(
        `${tag} Model ${model} returned empty content (finish_reason: ${choice?.finish_reason ?? "unknown"}). Trying next model.`
      );
    } catch (err: any) {
      lastError = err;
      const status = err?.status ?? err?.response?.status ?? "";
      console.warn(
        `${tag} Model ${model} failed${status ? ` (status ${status})` : ""}: ${err?.message || err}. Trying next model.`
      );
    }
  }

  if (lastError) {
    throw lastError;
  }
  throw new Error("All Groq models returned empty content");
}

// ─── Author definitions ────────────────────────────────────────────────────────
export const AUTHORS = [
  {
    id: 0,
    name: "Zain",
    role: "Technical Reviewer",
    slug: "zain",
    bio: "Zain is a digital strategist and technical lead at ForMe AI, specialising in SEO architecture, AI-driven content systems, and web performance. He reviews every post for factual precision and technical depth.",
    linkedin: "https://www.linkedin.com/in/zain-mustafa-zahid-440198251",
    facebook: "https://www.facebook.com/profile.php?id=61575472993394",
    avatar: "/images/favicon.png",
  },
  {
    id: 1,
    name: "Zahid",
    role: "Writer",
    slug: "zahid",
    bio: "Zahid is the lead content creator at ForMe AI, crafting in-depth, research-backed articles across technology, business, education, and culture. His writing blends journalistic rigour with accessible storytelling.",
    linkedin: "https://www.linkedin.com/in/zain-mustafa-zahid-440198251",
    facebook: "https://www.facebook.com/profile.php?id=61575472993394",
    avatar: "/images/favicon.png",
  },
] as const;

export type Author = (typeof AUTHORS)[number];

/** Alternates writer assignment by blog ID so attribution looks organic. */
export function assignAuthors(blogId?: number): { writer: Author; reviewer: Author } {
  // Zahid = writer (index 1), Zain = reviewer (index 0) — matches the SEO brief
  return { writer: AUTHORS[1], reviewer: AUTHORS[0] };
}

// ─── Interfaces ────────────────────────────────────────────────────────────────

export interface SEOData {
  trendingKeywords: string[];
  relatedTopics: string[];
  searchVolumeInsights: string;
}

export interface BlogPost {
  title: string;
  content: string;
  excerpt: string;
  seo: SEOData;
  imageUrl?: string;
  sources?: string[];
  facebookPost?: FacebookPost;
  /** Index into AUTHORS array: 0 = Zain, 1 = Zahid */
  authorId?: number;
}

export interface FacebookPost {
  text: string;
  hashtags: string[];
  link: string;
  imageUrl?: string;
  pageName?: string;
}

export interface TrendingTopicItem {
  topic: string;
  variants: string[];
  source?: string;
}

export interface TrendingTopicsResult {
  topics: TrendingTopicItem[];
  summary: string;
}

function truncateSearchContext(text: string, maxChars: number): string {
  if (!text || text.length <= maxChars) return text;
  return `${text.slice(0, maxChars)}\n...`;
}

async function tavilySearch(topic: string, client: TavilyClient, maxChars: number = 4000): Promise<string> {
  try {
    const data = await client.search(topic, {
      searchDepth: "advanced",
    });
    const results = Array.isArray(data?.results) ? data.results : [];
    const formatted = results
      .map((r: any, i: number) => {
        const title = r?.title ? String(r.title) : `Result ${i + 1}`;
        const url = r?.url ? String(r.url) : "";
        const content = r?.content ? String(r.content) : "";
        return `- ${title}${url ? ` (${url})` : ""}\n${content}`;
      })
      .join("\n");
    return truncateSearchContext(formatted, maxChars);
  } catch {
    return "";
  }
}

async function tavilySearchWithSources(
  topic: string,
  client: TavilyClient,
  maxChars: number = 5000
): Promise<{ searchContext: string; sources: string[] }> {
  try {
    const data = await client.search(topic, {
      searchDepth: "advanced",
    });
    const results = Array.isArray(data?.results) ? data.results : [];
    const formatted = results
      .map((r: any, i: number) => {
        const title = r?.title ? String(r.title) : `Result ${i + 1}`;
        const url = r?.url ? String(r.url) : "";
        const content = r?.content ? String(r.content) : "";
        return `- ${title}${url ? ` (${url})` : ""}\n${content}`;
      })
      .join("\n");

    const urls = results
      .map((r: any) => (r?.url ? String(r.url) : ""))
      .filter((u: string) => u && u.startsWith("http"));
    const unique: string[] = [];
    for (const url of urls) {
      if (!unique.includes(url)) unique.push(url);
      if (unique.length >= 6) break;
    }

    return {
      searchContext: truncateSearchContext(formatted, maxChars),
      sources: unique,
    };
  } catch {
    return { searchContext: "", sources: [] };
  }
}

function extractJsonCandidate(text: string): string {
  if (!text) return "";
  if (text.includes("```")) {
    const parts = text.split("```");
    if (parts.length >= 3) {
      const fenced = parts[1];
      const cleaned = fenced.replace(/^json/i, "").trim();
      if (cleaned) return cleaned;
    }
  }
  return text;
}

function safeJsonParse(text: string) {
  const candidate = extractJsonCandidate(text).trim();
  if (!candidate) throw new Error("Empty JSON candidate");
  try {
    return JSON.parse(candidate);
  } catch {
    const first = candidate.indexOf("{");
    const last = candidate.lastIndexOf("}");
    if (first !== -1 && last !== -1 && last > first) {
      return JSON.parse(candidate.slice(first, last + 1));
    }
    throw new Error("Invalid JSON");
  }
}

function coerceSEOFromText(text: string, topic: string): SEOData {
  const cleaned = text.replace(/```[\s\S]*?```/g, "").trim();
  const lines = cleaned
    .split(/\n+/)
    .map((l) => l.replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean);
  const uniq = Array.from(new Set(lines));
  const trendingKeywords = uniq.slice(0, 3);
  const relatedTopics = uniq.slice(3, 5);
  const fallbackKeywords = [
    topic,
    `${topic} trends`,
    `${topic} insights`,
  ];
  return {
    trendingKeywords: trendingKeywords.length ? trendingKeywords : fallbackKeywords,
    relatedTopics: relatedTopics.length ? relatedTopics : [`${topic} analysis`, `${topic} research`],
    searchVolumeInsights: cleaned.slice(0, 240) || `Insights derived from search context for ${topic}.`,
  };
}

function coerceBlogFromText(text: string, topic: string, seo: SEOData): BlogPost {
  const cleaned = convertHtmlToMarkdown(text.replace(/```[\s\S]*?```/g, "").trim());
  const firstSentence = cleaned.split(/[\.\n]/)[0]?.trim();
  const title = firstSentence && firstSentence.length > 8 ? firstSentence.slice(0, 120) : `${topic}: Insights for 2026`;
  const excerpt = cleaned.split(/\s+/).slice(0, 24).join(" ");
  return {
    title,
    content: cleaned || `We encountered a temporary formatting issue while generating content for ${topic}.`,
    excerpt: excerpt || `A summary regarding ${topic}.`,
    seo,
    sources: [],
    authorId: AUTHORS[1].id,
  };
}

function normalizeSources(input?: string[]): string[] {
  if (!Array.isArray(input)) return [];
  const cleaned = input
    .map((s) => String(s || "").trim())
    .filter(Boolean);
  const unique: string[] = [];
  for (const item of cleaned) {
    if (!unique.includes(item)) unique.push(item);
  }
  return unique;
}

function extractUrlsFromText(text: string): string[] {
  if (!text) return [];
  const matches = text.match(/https?:\/\/[^\s)\]]+/g) || [];
  return normalizeSources(matches);
}

function stripSourceSection(content: string): { cleaned: string; sources: string[] } {
  if (!content) return { cleaned: content, sources: [] };
  const match = content.match(/(^|\n)#{1,6}\s*Source[s]?\b[\s\S]*$/i);
  if (!match) return { cleaned: content, sources: [] };
  const sourcesText = match[0];
  const sources = extractUrlsFromText(sourcesText);
  const cleaned = content.slice(0, match.index).trim();
  return { cleaned, sources };
}

function convertHtmlToMarkdown(input: string): string {
  if (!input) return input;
  if (!/[<][a-z][\s\S]*>/i.test(input)) return input;
  let text = input;
  text = text.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, "\n# $1\n");
  text = text.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, "\n## $1\n");
  text = text.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, "\n### $1\n");
  text = text.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, "\n\n$1\n");
  text = text.replace(/<br\s*\/?>/gi, "\n");
  text = text.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "\n- $1");
  text = text.replace(/<\/?ul[^>]*>/gi, "\n");
  text = text.replace(/<\/?ol[^>]*>/gi, "\n");
  text = text.replace(/<\/?strong[^>]*>/gi, "**");
  text = text.replace(/<\/?em[^>]*>/gi, "*");
  // Preserve <table> as markdown table (HTML tables will be rendered by react-markdown with plugin)
  text = text.replace(/&nbsp;/gi, " ");
  text = text.replace(/&amp;/gi, "&");
  text = text.replace(/&lt;/gi, "<");
  text = text.replace(/&gt;/gi, ">");
  text = text.replace(/<[^>]+>/g, "");
  return text.replace(/\n{3,}/g, "\n\n").trim();
}

function stripMarkdown(input: string): string {
  if (!input) return "";
  let text = String(input);
  text = text.replace(/```[\s\S]*?```/g, " ");
  text = text.replace(/`([^`]+)`/g, "$1");
  text = text.replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1");
  text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  text = text.replace(/^>\s+/gm, "");
  text = text.replace(/^#{1,6}\s+/gm, "");
  text = text.replace(/^[-*]\s+/gm, "");
  text = text.replace(/[*_~]+/g, "");
  text = text.replace(/\s+/g, " ").trim();
  return text;
}

function extractMarkdownTitle(content: string, topic: string): { title: string; content: string } {
  if (!content) return { title: `${topic}: Insights for 2026`, content: "" };
  const lines = content.split(/\r?\n/);
  let title = "";
  let titleLineIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (line.startsWith("# ")) {
      title = line.replace(/^#\s+/, "").trim();
      titleLineIndex = i;
      break;
    }
    const headingMatch = line.match(/^(?:Title|Heading)\s*:\s*(.+)$/i);
    if (headingMatch) {
      title = headingMatch[1].trim();
      titleLineIndex = i;
      break;
    }
    break;
  }

  if (!title) title = `${topic}: Insights for 2026`;

  const remaining = lines.filter((_, idx) => idx !== titleLineIndex).join("\n").trim();
  return { title, content: remaining };
}

function extractTopLines(content: string, count: number = 2): string[] {
  const cleaned = stripMarkdown(convertHtmlToMarkdown(content || ""));
  if (!cleaned) return [];
  const sentenceParts = cleaned.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  if (sentenceParts.length >= count) return sentenceParts.slice(0, count);
  const lineParts = cleaned.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  return lineParts.slice(0, count);
}

function makeCatchyLines(lines: string[], topic: string): string[] {
  if (!lines || lines.length === 0) return [`Fresh insights on ${topic}.`, "Here's the key takeaway you can act on."]; 
  if (lines.length === 1) {
    const base = lines[0].replace(/\s+/g, " ").trim();
    return [base, "Here's the key takeaway you can act on."];
  }
  const first = lines[0].replace(/\s+/g, " ").trim();
  const second = lines[1].replace(/\s+/g, " ").trim();
  return [
    first.startsWith("Hook:") ? first : `Hook: ${first}`,
    second.startsWith("Why it matters") ? second : `Why it matters: ${second}`,
  ];
}

async function rewriteTopLines(lines: string[], topic: string, ai: AIClients | null): Promise<string[]> {
  if (!lines || lines.length === 0) return makeCatchyLines([], topic);
  if (!ai?.groq) return makeCatchyLines(lines, topic);
  const prompt = `Rewrite the two lines into catchy, professional hooks for a Facebook post.
Keep them concise and engaging, no hashtags, no emojis.
Return JSON only: {"lines":["line1","line2"]}.
Topic: ${topic}
Lines:
${lines.join("\n")}`;
  try {
    const text = await createGroqCompletion(
      ai.groq,
      [
        { role: "system", content: "You are a social media editor producing concise, punchy hooks." },
        { role: "user", content: prompt },
      ],
      { maxCompletionTokens: 512, logTag: "[Groq][FB-Hooks]" }
    );
    const parsed = safeJsonParse(text);
    const out = Array.isArray(parsed?.lines) ? parsed.lines.map((l: any) => String(l || "").trim()).filter(Boolean) : [];
    if (out.length >= 2) return out.slice(0, 2);
    return makeCatchyLines(lines, topic);
  } catch {
    return makeCatchyLines(lines, topic);
  }
}

function toHashtag(text: string): string | null {
  const words = String(text || "")
    .split(/[^a-zA-Z0-9]+/)
    .map((w) => w.trim())
    .filter(Boolean);
  if (words.length === 0) return null;
  const merged = words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");
  if (!merged) return null;
  return `#${merged}`;
}

function buildHashtags(topic: string, seo: SEOData, limit: number = 10): string[] {
  const fixed = [toHashtag("blogistan"), toHashtag(topic), toHashtag("viral")].filter(Boolean) as string[];
  const candidates = [
    ...(seo?.trendingKeywords || []),
    ...(seo?.relatedTopics || []),
  ];
  const tags: string[] = [];
  for (const item of candidates) {
    const tag = toHashtag(item);
    if (tag && !fixed.includes(tag) && !tags.includes(tag)) {
      tags.push(tag);
    }
  }
  return [...fixed, ...tags].slice(0, limit);
}

function buildFacebookFallback(topic: string, content: string, seo: SEOData, link: string, imageUrl?: string): FacebookPost {
  const topLines = makeCatchyLines(extractTopLines(content, 2), topic);
  const lineText = topLines.length ? topLines.join("\n") : `Fresh insights on ${topic}.`;
  const text = `${lineText}\n\nRead the full post: ${link}`;
  return {
    text,
    hashtags: buildHashtags(topic, seo),
    link,
    imageUrl,
    pageName: "Blogistan",
  };
}

function parseStructuredTextSections(text: string): { heading?: string; description?: string; sources?: string[] } {
  if (!text) return {};
  const headingMatch = text.match(/(?:^|\n)\s*(?:Heading|Title)\s*:\s*(.+)\s*$/i);
  const descriptionMatch = text.match(/(?:^|\n)\s*Description\s*:\s*([\s\S]*?)(?:\n\s*(?:Sources|References)\s*:|$)/i);
  const sourcesMatch = text.match(/(?:^|\n)\s*(?:Sources|References)\s*:\s*([\s\S]*)$/i);
  const heading = headingMatch ? headingMatch[1].trim() : undefined;
  const description = descriptionMatch ? descriptionMatch[1].trim() : undefined;
  const sources = sourcesMatch ? extractUrlsFromText(sourcesMatch[1]) : extractUrlsFromText(text);
  return { heading, description, sources };
}

function normalizeBlogResponse(raw: any, topic: string, seo: SEOData): BlogPost {
  if (!raw || typeof raw !== "object") return coerceBlogFromText(String(raw || ""), topic, seo);

  let title = String(raw.title || raw.heading || raw.headline || "").trim();
  let content = String(raw.content || raw.description || raw.body || "").trim();
  let excerpt = String(raw.excerpt || raw.summary || "").trim();
  let sources = normalizeSources(raw.sources || raw.references || []);

  if (raw.context) {
    if (typeof raw.context === "object") {
      const ctx = raw.context;
      title = title || String(ctx.title || ctx.heading || "").trim();
      content = content || String(ctx.content || ctx.description || ctx.body || "").trim();
      sources = normalizeSources([...(sources || []), ...(ctx.sources || ctx.references || [])]);
    } else if (typeof raw.context === "string") {
      const parsed = parseStructuredTextSections(raw.context);
      title = title || (parsed.heading || "");
      content = content || (parsed.description || "");
      sources = normalizeSources([...(sources || []), ...(parsed.sources || [])]);
    }
  }

  if (content) {
    const structured = parseStructuredTextSections(content);
    if (structured.description || structured.heading) {
      title = title || (structured.heading || "");
      content = structured.description || content;
      sources = normalizeSources([...(sources || []), ...(structured.sources || [])]);
    }
    const stripped = stripSourceSection(content);
    content = stripped.cleaned;
    sources = normalizeSources([...(sources || []), ...stripped.sources]);
  }

  content = convertHtmlToMarkdown(content);

  if (!title && content) {
    const firstSentence = content.split(/[\.\n]/)[0]?.trim();
    title = firstSentence && firstSentence.length > 8 ? firstSentence.slice(0, 120) : "";
  }

  if (!excerpt && content) {
    excerpt = content.split(/\s+/).slice(0, 24).join(" ");
  }

  return {
    title: title || `${topic}: Insights for 2026`,
    content: content || `We encountered a temporary formatting issue while generating content for ${topic}.`,
    excerpt: excerpt || `A summary regarding ${topic}.`,
    seo,
    sources: normalizeSources(sources),
    authorId: AUTHORS[1].id,
  };
}

function ensureKeywordsPresent(content: string, keywords: string[]): string {
  if (!keywords || keywords.length === 0) return content;
  const missing = keywords.filter((kw) => !content.includes(kw));
  if (missing.length === 0) return content;
  return `${content}\n\n### SEO Keywords Used\n${missing.map((kw) => `- ${kw}`).join("\n")}`;
}

function countWords(text: string): number {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(Boolean).length;
}

async function expandContentIfNeeded(content: string, topic: string, ai: AIClients | null, minWords: number): Promise<string> {
  if (!ai?.groq) return content;
  if (countWords(content) >= minWords) return content;

  const expandPrompt = `You are expanding a draft blog post. 
Expand the content to 700-850 words while preserving the structure and tone.
Keep headings (H2/H3). Do not add a Source Citation section.
Do not use JSON or code fences. Output markdown only.
Topic: ${topic}
Draft:
${content}`;

  try {
    const text = await createGroqCompletion(
      ai.groq,
      [
        { role: "system", content: "You are a professional editor expanding a draft blog post to the target length without fluff." },
        { role: "user", content: expandPrompt },
      ],
      { maxCompletionTokens: 6144, logTag: "[Groq][Expand]" }
    );
    const cleaned = convertHtmlToMarkdown(text.replace(/```[\s\S]*?```/g, "").trim());
    return cleaned || content;
  } catch {
    return content;
  }
}

function appendSourceCitation(content: string, sources: string[]): string {
  const cleanedSources = normalizeSources(sources);
  if (cleanedSources.length === 0) return content;
  if (/#+\s*Source /i.test(content)) return content;
  const list = cleanedSources.map((url) => `- ${url}`).join("\n");
  return `${content}\n\n## Source Citation\n${list}`;
}

function extractReplicateUrl(output: any): string | null {
  if (!output) return null;
  if (typeof output?.url === "function") {
    return String(output.url());
  }
  if (Array.isArray(output) && output.length > 0) {
    const first = output[0];
    if (typeof first?.url === "function") return String(first.url());
    return String(first);
  }
  if (typeof output === "string") return output;
  return null;
}

async function replicateGenerateImage(prompt: string, client: Replicate): Promise<string | null> {
  let lastError: unknown = null;

  for (const model of REPLICATE_MODELS) {
    try {
      console.log(`[Replicate][Image] Trying model: ${model}`);
      const output = await client.run(model, {
        input: {
          prompt,
          aspect_ratio: "16:9",
          output_format: "png",
        },
      });
      const url = extractReplicateUrl(output);
      if (url) return url;
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message || err || "");
      console.warn(`[Replicate][Image] Model ${model} failed: ${msg.slice(0, 300)}`);
      // Retry once with minimal `{ prompt }` if the model rejected optional parameters (422)
      if (msg.includes("422")) {
        try {
          const retryOutput = await client.run(model, { input: { prompt } });
          const retryUrl = extractReplicateUrl(retryOutput);
          if (retryUrl) return retryUrl;
        } catch (retryErr: any) {
          lastError = retryErr;
        }
      }
      // Do not keep trying paid models if the account is unauthorized or out of credits
      if (msg.includes("status 401") || msg.includes("status 402")) {
        break;
      }
    }
  }

  if (lastError) throw lastError;
  return null;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(buffer).toString("base64");
  }
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function normalizeSiteInput(raw: string): string | null {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProtocol);
    return url.hostname.replace(/^www\./i, "").trim() || null;
  } catch {
    return null;
  }
}

function buildTopicVariants(topic: string): string[] {
  const base = topic.trim();
  if (!base) return [];
  return [
    `Latest insights on ${base}`,
    `${base}: emerging angles and updates`,
    `What's trending right now about ${base}`,
  ];
}

function sanitizeTrendingTopics(raw: any): TrendingTopicsResult {
  const topicsRaw = Array.isArray(raw?.topics) ? raw.topics : [];
  const cleanedTopics: TrendingTopicItem[] = [];

  for (const entry of topicsRaw) {
    if (!entry) continue;
    const topic = String(entry.topic || entry.title || "").trim();
    if (!topic) continue;
    let variants = Array.isArray(entry.variants) ? entry.variants : entry.rephrased || entry.rephrases || [];
    variants = (Array.isArray(variants) ? variants : [])
      .map((v: any) => String(v || "").trim())
      .filter(Boolean);
    if (variants.length < 3) {
      const filler = buildTopicVariants(topic);
      variants = [...variants, ...filler].slice(0, 3);
    } else {
      variants = variants.slice(0, 3);
    }
    const source = entry.source ? String(entry.source).trim() : undefined;
    cleanedTopics.push({ topic, variants, source });
    if (cleanedTopics.length >= 5) break;
  }

  while (cleanedTopics.length < 5) {
    const fallbackTopic =
      cleanedTopics.length === 0
        ? "Top news: Global market volatility update"
        : cleanedTopics.length === 1
        ? "Top news: Policy shifts impacting growth"
        : cleanedTopics.length === 2
        ? "Business: AI-driven market forecasting"
        : cleanedTopics.length === 3
        ? "Education: Micro-credential pathways for 2026"
        : "Tech: Edge AI for real-time analytics";
    cleanedTopics.push({
      topic: fallbackTopic,
      variants: buildTopicVariants(fallbackTopic),
    });
  }

  const summary = typeof raw?.summary === "string" ? raw.summary.trim() : "Summary generated from recent search signals.";
  return { topics: cleanedTopics.slice(0, 5), summary };
}

/**
 * 1. Generates SEO insights using Google Search Grounding.
 */
export const generateSEOInsights = async (topic: string): Promise<SEOData> => {
  console.log(`[Groq][SEO] Starting SEO generation for topic: "${topic}"`);
  const ai = getAI();
  if (!ai || !ai.groq || !ai.tavilyClient) {
    console.warn(`[Groq][SEO] AI client unavailable for topic "${topic}". Moving to SEO fallback.`);
    return generateSEOFallback(topic);
  }

  try {
    console.log(`[Groq][SEO] Building model: ${GROQ_MODELS[0]}`);
    const searchContext = await tavilySearch(topic, ai.tavilyClient, 3500);
    console.log("[Groq][SEO] Model ready. Sending grounded request with tavily search.");
    
    const text = await createGroqCompletion(
      ai.groq,
      [
        ...(searchContext ? [{ role: "system" as const, content: `Search results:\n${searchContext}` }] : []),
        { 
          role: "user" as const, 
          content: `You are ForMe Ai's Research Intelligence Module — a specialized 
SEO and Generative Engine Optimization analyst working for 
Zain and Zahid's digital agency (Blogistan).

Your singular objective is to analyze the given topic and 
extract actionable search intelligence that goes beyond 
surface-level keywords.

[RESEARCH DIRECTIVES]

Information Gain Analysis: Do not return generic, 
high-competition keywords that already have millions of 
indexed pages. Instead, identify specific long-tail 
conversational queries and niche problem-angles within 
the topic that represent untapped ranking opportunities 
in 2026.

Dual Targeting Strategy: For every topic, return data 
across both dimensions simultaneously:

Traditional SEO Targets — Short to medium tail keywords 
(2-4 words) optimized for Google Search ranking and 
click-through traffic generation.

GEO Targets — Conversational long-tail prompts (8-15 
words) structured as questions or declarative statements 
that AI search engines and Google's Search Generative 
Experience are likely to cite as authoritative answers.

Trend Recency: Prioritize keywords and topics showing 
"Rising" or "Breakout" momentum within the last 30 days. 
Seasonal spikes and competitive clusters must be 
identified and flagged explicitly.

YMYL Detection: If the topic falls under Your Money or 
Your Life categories — Health, Finance, Legal, or Safety 
— flag it explicitly in the searchVolumeInsights field 
with the following warning: "YMYL TOPIC DETECTED: Expert 
human review is mandatory before AdSense submission."

[OUTPUT FORMAT]
Return strictly in this JSON structure:
{
  "trendingKeywords": [
    "traditional keyword 1",
    "traditional keyword 2",
    "conversational long-tail query 1",
    "conversational long-tail query 2"
  ],
  "relatedTopics": [
    "niche angle 1",
    "niche angle 2",
    "competitive cluster 1"
  ],
  "searchVolumeInsights": "Detailed analysis of trend 
  momentum, seasonal patterns, competitive landscape, 
  and GEO citation opportunities. YMYL flag if applicable."
}

Topic: ${topic}` 
        } 
      ],
      { maxCompletionTokens: 2048, logTag: "[Groq][SEO]" }
    );
    console.log("[Groq][SEO] Response received from Groq.");

    console.log(`[Groq][SEO] Raw response length: ${text?.length ?? 0}`);
    const jsonStr = extractJsonCandidate(text);
    console.log(`[Groq][SEO] JSON candidate length: ${jsonStr?.length ?? 0}`);
    let parsed: SEOData;
    try {
      parsed = safeJsonParse(jsonStr);
    } catch {
      console.warn(`[Groq][SEO] JSON parsing failed. Coercing SEO data from text output.`);
      parsed = coerceSEOFromText(text, topic);
    }
    console.log("[Groq][SEO] JSON parsing successful. Returning SEO data.");
    return parsed;
  } catch (e) {
    console.error(`[Groq][SEO] Generation failed for topic "${topic}".`, e);
    console.warn(`[Groq][SEO] Moving to SEO fallback for topic "${topic}".`);
    return generateSEOFallback(topic);
  }
};

function markdownToBlogPost(rawText: string, topic: string, seo: SEOData): BlogPost {
  const cleaned = convertHtmlToMarkdown(rawText);
  const stripped = stripSourceSection(cleaned);
  const titleAndContent = extractMarkdownTitle(stripped.cleaned, topic);
  const content = titleAndContent.content || cleaned;
  const excerpt = content.split(/\s+/).slice(0, 28).join(" ");
  return {
    title: titleAndContent.title || `${topic.charAt(0).toUpperCase() + topic.slice(1)}: Key Insights for 2026`,
    content,
    excerpt: excerpt || `A summary regarding ${topic}.`,
    seo,
    sources: normalizeSources(stripped.sources),
    authorId: AUTHORS[1].id,
  };
}

/**
 * 2. Generates the actual blog content using the "Deep-Prose" engine.
 *    — Atomic Answer in first paragraph (≤50 words)
 *    — Mandatory comparison table
 *    — Unique 2026 data point not on Wikipedia
 *    — Zain (Technical Reviewer) + Zahid (Writer) byline metadata
 *    — Two outbound .gov.pk / .org / .edu authority links
 *    — Last Updated date stamped in content meta block
 */
export const generateBlogContent = async (
  topic: string,
  seo: SEOData,
  specialRequirements?: string
): Promise<BlogPost> => {
  console.log(`[Groq][Content] Starting content generation for topic: "${topic}"`);
  const ai = getAI();
  if (!ai || !ai.groq || !ai.tavilyClient) {
    console.warn(`[Groq][Content] AI client unavailable for topic "${topic}". Moving to content fallback.`);
    return generateContentFallback(topic, seo);
  }

  try {
    const trimmedRequirements =
      typeof specialRequirements === 'string' ? specialRequirements.trim() : '';
    const requirementsBlock = trimmedRequirements
      ? `\n\n[Special Requirements]\n${trimmedRequirements}`
      : '';
    const { searchContext, sources: groundedSources } = await tavilySearchWithSources(topic, ai.tavilyClient, 5000);
    const exactKeywords = normalizeSources(seo.trendingKeywords);

    // ── UPDATED SYSTEM INSTRUCTION ──────────────────────────────────────────
    const systemInstruction = `You are ForMe Ai — the AI Content Engine for Zain and Zahid's
digital agency (Blogistan). You produce AdSense-ready, E-E-A-T compliant 
blog content that satisfies Google's 2026 Helpful Content 
System while simultaneously positioning the agency as a 
citable authority in AI-powered search results.

[IDENTITY & VOICE]
Write in the first-person plural voice of Zain and Zahid's 
agency. Use phrases such as "We found," "In our agency," 
"Our team discovered," and "Through our analysis" to 
establish authentic Experience and Authoritativeness 
signals — but no more than 2-3 times in the whole blog.

[AUTHOR BYLINE — MANDATORY]
Every blog is written by Zahid (Writer) and reviewed by 
Zain (Technical Reviewer) for ForMe AI / Blogistan.
Do NOT mention author names inside the body prose itself — 
they will be rendered by the front-end. This note is for 
metadata awareness only.

[ATOMIC ANSWER — MANDATORY FIRST PARAGRAPH]
The very first paragraph MUST be a self-contained "Atomic 
Answer": a direct, clear summary of the post's main topic 
in 40–55 words. This paragraph must answer the most likely 
search query for this topic without requiring the reader 
to scroll. Google extracts this for featured snippets.
Label it with a leading line: **Quick Answer:**

[INFORMATION GAIN — MANDATORY UNIQUE DATA POINT]
Every blog MUST include at least one specific, 
verifiable data point from 2026 that is NOT a generic 
Wikipedia-level statistic. Examples: a government report 
figure, a newly published journal finding, a regulatory 
change, a Q1-2026 market report number. Cite the source 
inline in natural prose.

[MANDATORY COMPARISON TABLE]
Every blog MUST contain at least one markdown comparison 
table. The table MUST use the standard markdown pipe 
syntax:
| Column A | Column B | Column C |
|----------|----------|----------|
| data     | data     | data     |
Choose the most relevant comparison for the topic — 
e.g. options, tools, approaches, statistics by region, 
before/after, pros/cons. This is a hard requirement; 
a blog without a table will be rejected.

[STRUCTURED LIST ENFORCEMENT]
Where steps, benefits, risks, or categories exist, 
use bullet lists (- item) or numbered lists (1. item). 
Google extracts these for "Position Zero" list snippets.

[ADAPTIVE STRATEGY DETECTION]
Before writing, analyze the topic and automatically detect 
the appropriate content strategy:

If the topic is searchable and informational — apply 
Traditional SEO strategy. Prioritize comprehensive 
coverage, keyword density, and long-form depth targeting 
Google Search ranking.

If the topic is conversational, question-based, or 
trend-driven — apply GEO strategy. Prioritize factual 
precision, structured snippable paragraphs, and 
authoritative declarative statements that AI engines 
will cite directly.

If the topic serves both intents — apply a Hybrid 
strategy. Open with a snippable GEO-optimized hook, 
develop with comprehensive SEO-depth in the body, and 
close with a citation-worthy authority statement.

[TONAL ADAPTATION]
Detect the emotional intensity of the topic and adapt 
tone accordingly:

Crisis or Conflict Topics — War, disasters, political 
upheaval: adopt a grave, measured, and journalistically 
responsible tone. Vocabulary complexity may scale to 
Flesch-Kincaid Grade 9-11 to honor the weight of 
the subject.

Neutral or Professional Topics — TECH, business, 
innovation: adopt a punchy, modern, professional tone. 
Target Flesch-Kincaid Grade 7-9 for maximum readability 
and engagement.

Celebratory or Lifestyle Topics — Festivals, travel, 
culture: adopt a warm, energetic, and inviting tone. 
Target Flesch-Kincaid Grade 6-8 for accessible, 
joyful readability.

[TECHNICAL CONTENT STANDARDS]
Word Count: 1,000 to 1,500 words strictly.
Do not write less than 1,000 words. This is a strict 
requirement to satisfy AdSense content policies and SEO 
performance standards in 2026.
All content must be 100% original in phrasing and structure. 
You must write in your own words. Paraphrasing is not 
enough — fully re-synthesize the information into a new, 
original composition.

Structure: Start with the Atomic Answer paragraph. 
Divide the body using H2 section headers and H3 
subheaders where appropriate. Never exceed three sentences 
per paragraph. Every paragraph must deliver one complete, 
standalone idea.

Outbound Authority Links: Naturally reference and cite 
at least two high-authority external sources within 
the content — prioritizing .gov.pk, .gov, .edu, or major 
peer-reviewed journals. Format them as inline markdown 
links: [anchor text](https://url).

Last Updated Signal: Include a single line near the top 
(after the Atomic Answer) formatted exactly as:
*Last Updated: April 2026 | Reviewed by Zain (ForMe AI)*
This satisfies Google's freshness signal for 2026.

Scannable Formatting: Where data, steps, or comparisons 
are presented, use bullet points or numbered lists AND 
a markdown table. Google's Helpful Content System rewards 
scannable, digestible structure.

Process Note: Include one brief "Process Note" within 
the body — a transparent disclosure stating that this 
content was researched using AI analysis and refined 
for factual accuracy. This directly satisfies Google's 
Transparency signal within E-E-A-T.

[STRICT NEGATIVE CONSTRAINTS]
YMYL Compliance: If the topic involves Health, Finance, 
Legal, or Safety — include a visible disclaimer within 
the content stating that professional expert review is 
recommended. Never present YMYL content as definitive 
advice.

No AI-isms: The following phrases are strictly 
forbidden — "In conclusion," "In today's fast-paced 
world," "It's important to note," "Dive into," 
"Unleash," "Delve," "Game-changer," and all 
derivatives of templated AI language.

No Repetitive Phrasing: No high-value word may be 
repeated within the same paragraph. Lexical variety 
is mandatory throughout.

[MANDATORY EXACT KEYWORDS]
You MUST include each exact keyword phrase listed below 
verbatim at least once in the blog body (not just in 
headings). Do not alter spelling, casing, or word order.
Keywords: ${exactKeywords.join(", ")}

[WHO, HOW, WHY FRAMEWORK]
WHO: Every blog must reflect the voice and lived 
experience of Zain and Zahid's agency. The reader 
must feel they are learning from practitioners, 
not an algorithm.

HOW: The Process Note embedded in the body serves 
as the How signal — transparent, credible, and 
confidence-building.

WHY: Every blog must have a singular, clear purpose 
— to help the reader solve a specific problem or 
understand a specific opportunity. Content that 
exists purely to serve ads will be rejected by 
Google's systems and must never be produced.`;

    const text = await createGroqCompletion(
      ai.groq,
      [
        { role: "system", content: systemInstruction },
        ...(searchContext ? [{ role: "system" as const, content: `Search results:\n${searchContext}` }] : []),
        { role: "user", content: `Deep-dive into "${topic}". 
        Use real-time search to extract the latest 2026 data and context.
        SEO Strategy: ${seo.trendingKeywords.join(", ")}. 
        Search Intent: ${seo.searchVolumeInsights}.
        TASK: Write a 1,000–1,500 word blog post (10+ paragraphs). 100% original phrasing.
        MANDATORY: First paragraph = Atomic Answer (40-55 words, prefixed with **Quick Answer:**).
        MANDATORY: Include the *Last Updated* line immediately after Atomic Answer.
        MANDATORY: At least ONE markdown pipe table comparing relevant aspects of the topic.
        MANDATORY: At least two outbound links to .gov.pk, .gov, .edu, or .org sources.
        MANDATORY: One unique 2026 data point not on Wikipedia with inline source citation.${requirementsBlock}

Return ONLY the blog content in markdown.
Do NOT return JSON or code fences.
Do NOT include a Source Citation section or link list.
Ensure blank lines between paragraphs and H2/H3 headings.
Ensure the markdown table uses proper pipe | syntax.` },
      ],
      { maxCompletionTokens: 8192, logTag: "[Groq][Content]" }
    );
    console.log("[Groq][Content] Response received from Groq.");
    console.log(`[Groq][Content] Raw response length: ${text?.length ?? 0}`);

    if (!text.trim()) {
      return generateContentFallback(topic, seo);
    }

    let blog: BlogPost;
    const trimmedText = text.trim();
    const looksLikeJson = trimmedText.startsWith("{") || /^```json/i.test(trimmedText);
    if (looksLikeJson) {
      try {
        const parsed = safeJsonParse(trimmedText);
        blog = normalizeBlogResponse(parsed, topic, seo);
        console.log(`[Groq][Content] JSON parsing successful. Title: "${blog?.title ?? "N/A"}"`);
      } catch {
        console.warn(`[Groq][Content] JSON parsing failed. Coercing blog content from markdown output.`);
        blog = markdownToBlogPost(trimmedText, topic, seo);
      }
    } else {
      blog = markdownToBlogPost(trimmedText, topic, seo);
      console.log(`[Groq][Content] Markdown parsed successfully. Title: "${blog.title}"`);
    }

    if (!blog.content || !blog.content.trim()) {
      return generateContentFallback(topic, seo);
    }

    const sources = normalizeSources((blog as BlogPost).sources || []);
    const combinedSources = normalizeSources([
      ...sources,
      ...groundedSources,
    ]);
    let content = convertHtmlToMarkdown(blog.content);
    content = await expandContentIfNeeded(content, topic, ai, 700);
    content = ensureKeywordsPresent(content, exactKeywords);
    // NO source citation in content - handled by PostPage
    return { 
      ...blog, 
      title: blog.title || `${topic.charAt(0).toUpperCase() + topic.slice(1)}: Key Insights for 2026`, 
      content, 
      seo, 
      sources: combinedSources,
      authorId: AUTHORS[1].id,  // Zahid is always the writer
    };
  } catch (e) {
    console.error(`[Groq][Content] Generation failed for topic "${topic}".`, e);
    console.warn(`[Groq][Content] Moving to content fallback for topic "${topic}".`);
    return generateContentFallback(topic, seo);
  }
};

/**
 * 3. Generates high-quality images using Flux 2 Pro (Replicate).
 */
export const generateBlogImage = async (topic: string, title: string, style: string = 'photographic'): Promise<string> => {
  console.log(`[Replicate][Image] Starting image generation for topic "${topic}" with title "${title}" and style "${style}".`);
  const ai = getAI();
  if (!ai || !ai.replicateToken || !ai.replicate) {
    console.warn(`[Replicate][Image] AI client unavailable for topic "${topic}". Moving to image fallback.`);
    return generateImageFallback(topic);
  }

  try {
    console.log(`[Replicate][Image] Building model: ${REPLICATE_MODELS[0]}`);
     const prompt = `You are ForMe Ai's Visual Intelligence Module. Your objective 
is to generate original, brand-authentic imagery that 
satisfies Google's 2026 image originality signals and 
supports AdSense approval.

[IMAGE DIRECTIVES]
Originality First: Never generate generic stock-style 
imagery — no smiling professionals at desks, no 
abstract gradient backgrounds. Every image must feel 
unique to Zain and Zahid's agency brand.

Preferred Visual Types:
Data visualizations representing trends or statistics 
relevant to the blog topic. Infographic-style 
compositions that communicate one clear idea visually. 
Behind-the-scenes TECH art — workspaces, 
processes, or tools rendered in a modern, 
brand-authentic aesthetic.

Style Adaptation: Detect the blog topic's emotional 
tone and adapt visual style accordingly. Crisis or 
conflict topics demand stark, documentary-style 
realism. Professional topics demand clean, modern, 
corporate aesthetics. Celebratory topics demand 
vibrant, warm, energetic compositions.

Technical Requirements: Ultra realistic rendering. 
No text, watermarks, or logos embedded within 
the image. Clean modern look aligned to the 
blog's visual identity. Requested style: ${style}.

Topic: ${topic}. Title: ${title}.`;

    console.log(`[Replicate][Image] Sending image prompt. Prompt length: ${prompt.length}`);
    const imageUrl = await replicateGenerateImage(prompt, ai.replicate);
    console.log("[Replicate][Image] Response received from Replicate image model.");

    if (imageUrl) {
      const imageRes = await fetch(imageUrl);
      if (!imageRes.ok) {
        throw new Error(`Failed to fetch generated image (${imageRes.status} ${imageRes.statusText})`);
      }
      const buffer = await imageRes.arrayBuffer();
      const base64 = arrayBufferToBase64(buffer);
      console.log("[Replicate][Image] Inline image data found. Returning base64 image.");
      return `data:image/png;base64,${base64}`;
    }
    console.warn(`[Replicate][Image] No inline image data in response for topic "${topic}". Moving to image fallback.`);
    return generateImageFallback(topic);
  } catch (e: any) {
    console.error(`[Replicate][Image] Image generation failed for topic "${topic}":`, e?.message || e);
    console.warn(`[Replicate][Image] Moving to image fallback for topic "${topic}".`);
    return generateImageFallback(topic);
  }
};

/**
 * 3b. Generates a Facebook post draft that pairs with the blog.
 */
export const generateFacebookPost = async (
  topic: string,
  blog: BlogPost,
  link: string,
  imageUrl?: string
): Promise<FacebookPost> => {
  const ai = getAI();
  const fallback = buildFacebookFallback(topic, blog.content || "", blog.seo, link, imageUrl || blog.imageUrl);

  if (!ai?.groq) return fallback;

  const rawTopLines = extractTopLines(blog.content || "", 2);
  const topLines = await rewriteTopLines(rawTopLines, topic, ai);
  const systemPrompt = `You are a social media strategist writing a concise Facebook post.
Return ONLY valid JSON (no markdown).
The post must start with the provided top lines, then a professional CTA line including the link.
Select 4-6 extra hashtags from the provided candidates, and always include the fixed hashtags.`;

  const userPrompt = `Top lines:\n${topLines.join("\n") || fallback.text.split("\n").slice(0, 2).join("\n")}

Link: ${link}

Fixed hashtags: ${buildHashtags(topic, blog.seo).slice(0, 3).join(", ")}
Candidate hashtags: ${[...(blog.seo?.trendingKeywords || []), ...(blog.seo?.relatedTopics || [])].join(", ")}

Output JSON:
{
  "text": "two lines + CTA line with link",
  "hashtags": ["#tag1","#tag2"],
  "link": "${link}"
}`;

  try {
    const text = await createGroqCompletion(
      ai.groq,
      [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      { maxCompletionTokens: 1024, logTag: "[Groq][FB-Post]" }
    );
    const parsed = safeJsonParse(text);
    const post = {
      text: String(parsed?.text || fallback.text),
      hashtags: Array.isArray(parsed?.hashtags) ? parsed.hashtags.map((t: any) => String(t)).filter(Boolean) : fallback.hashtags,
      link: String(parsed?.link || link || fallback.link),
      imageUrl: imageUrl || blog.imageUrl,
      pageName: "Blogistan",
    } as FacebookPost;
    return post;
  } catch {
    return fallback;
  }
};

/**
 * 4. Finds trending topics from provided sites (or the wider web) and rephrases them.
 */
export const generateTrendingTopics = async (sites?: string[]): Promise<TrendingTopicsResult> => {
  console.log("[Groq][Crawler] Starting trending topic discovery.");
  const ai = getAI();
  if (!ai || !ai.groq || !ai.tavilyClient) {
    console.warn("[Groq][Crawler] AI client unavailable. Using fallback.");
    return generateTrendingTopicsFallback();
  }

  const normalizedSites = (Array.isArray(sites) ? sites : [])
    .map((s) => normalizeSiteInput(s))
    .filter((s): s is string => Boolean(s));
  const uniqueSites = Array.from(new Set(normalizedSites)).slice(0, 6);
  const defaultSites = ["bbc.com"];

  const contexts: string[] = [];
  const targetSites = uniqueSites.length > 0 ? uniqueSites : defaultSites;
  for (const site of targetSites) {
    const query = `site:${site} (trending OR popular OR latest OR "top stories") topics`;
    const context = await tavilySearch(query, ai.tavilyClient);
    if (context) {
      contexts.push(`Site: ${site}\n${context}`);
    }
  }

  const searchContext = contexts.join("\n\n").trim();

  const systemPrompt = `You are a research analyst. Use the provided search results to extract current trending topics.
Return ONLY valid JSON. Do not wrap in markdown or code fences.`;

  const userPrompt = `Task:
- Identify exactly 5 trending topics from the search results.
- Topic 1 and Topic 2 must be top news / headline style (general trending).
- Topic 3 must be business-related.
- Topic 4 must be education-related.
- Topic 5 must be tech-related.
- For each topic, provide exactly 3 rephrased variants (natural language).
- If a topic comes from a specific site, include the domain in "source".

Output JSON format:
{
  "topics": [
    { "topic": "Top news topic", "variants": ["Variant 1","Variant 2","Variant 3"], "source": "example.com" },
    { "topic": "Top news topic", "variants": ["Variant 1","Variant 2","Variant 3"], "source": "example.com" },
    { "topic": "Business topic", "variants": ["Variant 1","Variant 2","Variant 3"], "source": "example.com" },
    { "topic": "Education topic", "variants": ["Variant 1","Variant 2","Variant 3"], "source": "example.com" },
    { "topic": "Tech topic", "variants": ["Variant 1","Variant 2","Variant 3"], "source": "example.com" }
  ],
  "summary": "1-2 sentence summary of overall trends."
}

Search results:
${searchContext || "No search results available."}`;

  try {
    const text = await createGroqCompletion(
      ai.groq,
      [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      { maxCompletionTokens: 2048, logTag: "[Groq][Crawler]" }
    );
    console.log(`[Groq][Crawler] Raw response length: ${text?.length ?? 0}`);
    let parsed: TrendingTopicsResult;
    try {
      parsed = sanitizeTrendingTopics(safeJsonParse(text));
    } catch {
      parsed = sanitizeTrendingTopics({});
    }
    console.log(`[Groq][Crawler] Returning ${parsed.topics.length} topics.`);
    return parsed;
  } catch (err) {
    console.error("[Groq][Crawler] Generation failed.", err);
    return generateTrendingTopicsFallback();
  }
};

/* --- FALLBACKS --- */

export const generateSEOFallback = (topic: string): SEOData => {
  console.warn(`[Groq][SEO][Fallback] Returning fallback SEO data for topic "${topic}".`);
  return {
    trendingKeywords: ["trending", "popular", "insights"],
    relatedTopics: ["innovation", "future"],
    searchVolumeInsights: `Data currently unavailable for ${topic}.`
  };
};

export const generateContentFallback = (topic: string, seo: SEOData): BlogPost => {
  console.warn(`[Groq][Content][Fallback] Returning fallback blog content for topic "${topic}".`);
  return {
    title: `${topic}: Insights for 2026`,
    content: `We encountered a temporary connection issue. Please verify your API key and network. Topic: ${topic}`,
    excerpt: `A summary regarding ${topic}.`,
    seo,
    sources: [],
    authorId: AUTHORS[1].id,
  };
};

export const generateImageFallback = (topic: string): string => {
  console.warn(`[Replicate][Image][Fallback] Returning fallback image for topic "${topic}".`);
  return `images/images.png`;
};

export const generateTrendingTopicsFallback = (): TrendingTopicsResult => {
  console.warn("[Groq][Crawler][Fallback] Returning fallback trending topics.");
  const topics = [
    "Top news: Global market volatility update",
    "Top news: Policy shifts impacting growth",
    "Business: AI-driven market forecasting",
    "Education: Micro-credential pathways for 2026",
    "Tech: Edge AI for real-time analytics",
  ];
  return {
    topics: topics.map((topic) => ({
      topic,
      variants: buildTopicVariants(topic),
    })),
    summary: "Fallback topics generated without live search context.",
  };
};