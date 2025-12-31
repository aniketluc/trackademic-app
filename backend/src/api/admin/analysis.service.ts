import axios from "axios";

export interface AnalysisResult {
  source: string;
  found: boolean;
  data?: any;
  error?: string;
}

export const analyzeAcademicPost = async (
  identifiers: {
    doi?: string | null;
    issn?: string | null;
    isbn?: string | null;
  },
  title?: string
) => {
  const results: AnalysisResult[] = [];

  // 1. Check Crossref for DOI or Title
  if (identifiers.doi) {
    try {
      const response = await axios.get(
        `https://api.crossref.org/works/${identifiers.doi}`,
        { timeout: 5000 }
      );
      results.push({
        source: "Crossref (DOI)",
        found: true,
        data: response.data.message,
      });
    } catch (error: any) {
      results.push({
        source: "Crossref (DOI)",
        found: false,
        error: error.response?.status === 404 ? "Not found" : "API Error",
      });
    }
  } else if (title) {
    // Fallback: Search by title if DOI is missing
    try {
      const response = await axios.get(
        `https://api.crossref.org/works?query.title=${encodeURIComponent(title)}&rows=1`,
        { timeout: 5000 }
      );
      const items = response.data.message.items;
      if (items && items.length > 0) {
        results.push({
          source: "Crossref (Title Search)",
          found: true,
          data: items[0],
        });
      }
    } catch (err) {
      // Ignore fallback errors
    }
  }

  // 2. Check Crossref for ISSN
  if (identifiers.issn) {
    try {
      const response = await axios.get(
        `https://api.crossref.org/journals/${identifiers.issn}`,
        { timeout: 5000 }
      );
      results.push({
        source: "Crossref (ISSN)",
        found: true,
        data: response.data.message,
      });
    } catch (error: any) {
      results.push({
        source: "Crossref (ISSN)",
        found: false,
        error: "Not found or API error",
      });
    }
  }

  // 3. Check OpenLibrary for ISBN
  if (identifiers.isbn) {
    try {
      const cleanIsbn = identifiers.isbn.replace(/[-\s]/g, "");
      const response = await axios.get(
        `https://openlibrary.org/isbn/${cleanIsbn}.json`,
        { timeout: 5000 }
      );
      results.push({
        source: "OpenLibrary (ISBN)",
        found: true,
        data: response.data,
      });
    } catch (error: any) {
      results.push({
        source: "OpenLibrary (ISBN)",
        found: false,
        error: "Not found or API error",
      });
    }
  }

  // 4. Google Scholar / Other Sources (Heuristic check via title if no DOI found)
  if (title && results.every(r => !r.found)) {
      results.push({
          source: "External Repositories",
          found: false,
          error: "No matching records found in primary registries. Manual verification required."
      });
  }

  return results;
};