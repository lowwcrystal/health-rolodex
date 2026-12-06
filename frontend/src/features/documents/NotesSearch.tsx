import { MagnifyingGlassIcon, Share1Icon } from "@radix-ui/react-icons";
import { Button, Card, Flex, Text, TextField } from "@radix-ui/themes";
import { type FormEvent, useState } from "react";
import { ApiError } from "@/api/client";
import { NOTE_SEARCH_MAX_LEN, type NoteSearchResult, documentsApi } from "@/api/documents";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorCallout } from "@/components/ui/ErrorCallout";
import { formatDate } from "@/components/ui/format";
import { RECORD_TYPE_LABELS } from "@/types/schema";

/**
 * ts_headline marks matches with <b>…</b>. Split on those tags and render every piece as a text node,
 * so nothing from the database is ever interpreted as HTML.
 */
function Highlighted({ snippet }: { snippet: string }) {
  const parts = snippet.split(/(<b>|<\/b>)/);
  let bold = false;
  return (
    <>
      {parts.map((part, i) => {
        if (part === "<b>") {
          bold = true;
          return null;
        }
        if (part === "</b>") {
          bold = false;
          return null;
        }
        return bold ? <mark key={i}>{part}</mark> : <span key={i}>{part}</span>;
      })}
    </>
  );
}

function ResultCard({ result }: { result: NoteSearchResult }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <Card size="2">
      <Flex direction="column" gap="2">
        <Flex align="center" gap="2" wrap="wrap">
          <Text weight="bold">{RECORD_TYPE_LABELS[result.record_type] ?? result.record_type}</Text>
          <Text size="1" color="gray">
            #{result.record_no} · Added {formatDate(result.upload_date)}
          </Text>
        </Flex>
        <Text size="2" as="p">
          {expanded ? result.doctor_notes : <Highlighted snippet={result.snippet} />}
        </Text>
        <Flex align="center" gap="3" wrap="wrap">
          {result.shared_with && (
            <Text size="1" color="gray">
              <Share1Icon style={{ verticalAlign: "middle" }} /> Shared with {result.shared_with}
            </Text>
          )}
          <Button size="1" variant="ghost" ml="auto" onClick={() => setExpanded((v) => !v)}>
            {expanded ? "Show matches" : "Show full note"}
          </Button>
        </Flex>
      </Flex>
    </Card>
  );
}

/** Full-text search over the doctor's notes on the patient's own records (GET /api/patient/documents/search). */
export function NotesSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<NoteSearchResult[] | null>(null);
  const [searched, setSearched] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    documentsApi
      .searchNotes(trimmed)
      .then((res) => {
        setResults(res.results);
        setSearched(res.query);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Search failed."))
      .finally(() => setLoading(false));
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    run(query);
  };

  return (
    <Card size="3">
      <Flex direction="column" gap="3">
        <Flex direction="column" gap="1">
          <Text weight="bold">Search your doctor's notes</Text>
          <Text size="2" color="gray">
            Look up anything your doctors have written, like a symptom, medication or test.
          </Text>
        </Flex>
        <form onSubmit={onSubmit}>
          <Flex gap="2">
            <TextField.Root
              id="notes-search"
              aria-label="Search doctor's notes"
              placeholder="e.g. allergy rash"
              maxLength={NOTE_SEARCH_MAX_LEN}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ flex: 1 }}
            >
              <TextField.Slot>
                <MagnifyingGlassIcon />
              </TextField.Slot>
            </TextField.Root>
            <Button type="submit" loading={loading} disabled={!query.trim()}>
              Search
            </Button>
          </Flex>
        </form>
        {error && <ErrorCallout message={error} />}
        {results &&
          !error &&
          (results.length === 0 ? (
            <EmptyState message={`No doctor's notes match "${searched}".`} />
          ) : (
            <Flex direction="column" gap="3">
              <Text size="2" color="gray">
                {results.length} {results.length === 1 ? "record matches" : "records match"} "{searched}", best match first.
              </Text>
              {results.map((r) => (
                <ResultCard key={r.record_no} result={r} />
              ))}
            </Flex>
          ))}
      </Flex>
    </Card>
  );
}
