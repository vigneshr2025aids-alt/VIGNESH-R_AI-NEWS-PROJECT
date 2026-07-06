import { EvidenceSource } from "@/types/analysis";

export async function searchNews(query: string, apiKey: string): Promise<EvidenceSource[]> {
  if (!apiKey) return [];
  try {
    const res = await fetch(
      `https://newsapi.org/v2/everything?q=${encodeURIComponent(query)}&sortBy=relevancy&pageSize=5&apiKey=${apiKey}`
    );
    const data = await res.json();
    if (data.status !== "ok") return [];

    return (data.articles || []).slice(0, 5).map((a: Record<string, unknown>) => ({
      title: (a.title as string) || "Untitled",
      url: (a.url as string) || "",
      snippet: (a.description as string) || ((a.content as string) ?? "").slice(0, 200) || "",
      stance: "neutral" as const,
      source: "news" as const,
    }));
  } catch (err) {
    console.error("NewsAPI error:", err);
    return [];
  }
}
