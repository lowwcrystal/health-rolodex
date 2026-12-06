import type { DocumentKind, RecordType } from "@/types/schema";
import { get, post } from "./client";

/** Max search length; matches api/search.py MAX_QUERY_LEN. */
export const NOTE_SEARCH_MAX_LEN = 100;

/** One record whose doctor's notes match a full-text search (records.doctor_notes, SCHEMA.md change 4). */
export interface NoteSearchResult {
  record_no: number;
  record_type: RecordType;
  upload_date: string;
  notes: string | null;
  doctor_notes: string;
  rank: number;
  /** ts_headline output: matched words wrapped in <b>…</b>. Render as text, never as HTML. */
  snippet: string;
  shared_with: string | null;
}

export interface CreateDocumentInput {
  kind: DocumentKind;
  notes: string;
  /** Two-sided kinds (cards, ID) */
  front_url?: string;
  back_url?: string;
  /** Single-file kinds */
  file_url?: string;
  is_shareable: boolean;
  provider_ids: number[];
}

export const documentsApi = {
  create: (input: CreateDocumentInput) =>
    post<{ kind: DocumentKind; record_nos: number[]; shared_with: number[] }>("/patient/documents", input),
  searchNotes: (q: string) =>
    get<{ query: string; results: NoteSearchResult[] }>(`/patient/documents/search?q=${encodeURIComponent(q)}`),
};
