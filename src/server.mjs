import readline from 'node:readline';
import {
  cleanSubtitles,
  toIramuteqCorpus,
  estimateTranscriptionTime,
} from './local-tools.mjs';

export const PACKAGE_NAME = 'lescribeaudio-mcp';
export const PACKAGE_VERSION = '1.2.0';
export const DEFAULT_MCP_ENDPOINT = 'https://lescribeaudio.com/api/mcp';
export const DOCUMENTATION_URL = 'https://lescribeaudio.com/integrations-mcp';
export const TOKEN_BUILDER_URL = 'https://lescribeaudio.com/integrations-mcp#mcp-config-builder';
export const SUPPORTED_PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];

export const MCP_TOOLS_CATALOG = [
  {
    name: 'list_transcriptions',
    mode: 'api-read',
    requiresAuth: true,
    summaryFr:
      'Liste vos transcriptions récentes (file_id, nom du fichier, durée HH:MM:SS, statut, date et présence d’une synthèse).',
    summaryEn:
      'Lists your recent Le Scribe Audio transcriptions (file_id, filename, HH:MM:SS duration, status, date, and summary availability).',
    inputSchema: {
      type: 'object',
      properties: {
        limit: {
          type: 'integer',
          description: 'Maximum number of recordings to return (1 to 50, default 20).',
          default: 20,
          minimum: 1,
          maximum: 50,
        },
        status: {
          type: 'string',
          description: "Filter by job status ('all', 'completed', 'processing', 'failed').",
          enum: ['all', 'completed', 'processing', 'failed'],
          default: 'all',
        },
      },
      additionalProperties: false,
    },
    annotations: {
      title: 'List transcriptions',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
    },
  },
  {
    name: 'search_transcriptions',
    mode: 'api-read',
    requiresAuth: true,
    summaryFr:
      'Recherche plein texte un mot-clé, un thème ou un intervenant dans vos titres, synthèses et transcriptions avec extraits horodatés.',
    summaryEn:
      'Full-text search across your titles, summaries, and unlocked transcripts with timestamped snippets.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Keyword, topic, or speaker name to search (minimum 2 characters).',
        },
        limit: {
          type: 'integer',
          description: 'Maximum number of matching transcripts to return (1 to 20, default 10).',
          default: 10,
          minimum: 1,
          maximum: 20,
        },
      },
      required: ['query'],
      additionalProperties: false,
    },
    annotations: {
      title: 'Search transcriptions',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
    },
  },
  {
    name: 'get_transcription_text',
    mode: 'api-read',
    requiresAuth: true,
    summaryFr:
      'Lit le texte intégral séparé par intervenant (diarisation) avec timecodes [HH:MM:SS] optionnels et pagination jusqu’à 10 h.',
    summaryEn:
      'Reads full speaker-diarized transcript text with optional [HH:MM:SS] timecodes and character pagination.',
    inputSchema: {
      type: 'object',
      properties: {
        file_id: {
          type: 'string',
          description: 'Unique transcription identifier (returned by list_transcriptions).',
        },
        include_timecodes: {
          type: 'boolean',
          description: 'Include [HH:MM:SS] timestamps before each speaker turn.',
          default: true,
        },
        max_chars: {
          type: 'integer',
          description: 'Maximum character count returned (1000 to 200000, default 60000).',
          default: 60000,
          minimum: 1000,
          maximum: 200000,
        },
        offset_chars: {
          type: 'integer',
          description: 'Character offset for paginating long sessions (default 0).',
          default: 0,
          minimum: 0,
        },
      },
      required: ['file_id'],
      additionalProperties: false,
    },
    annotations: {
      title: 'Read transcription text',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
    },
  },
  {
    name: 'get_transcription_summary',
    mode: 'api-read',
    requiresAuth: true,
    summaryFr:
      'Récupère la synthèse exécutive suivie du développement chrono-thématique associée au dossier.',
    summaryEn:
      'Retrieves the executive summary followed by the chrono-thematic development generated for a transcript.',
    inputSchema: {
      type: 'object',
      properties: {
        file_id: {
          type: 'string',
          description: 'Unique transcription identifier.',
        },
      },
      required: ['file_id'],
      additionalProperties: false,
    },
    annotations: {
      title: 'Read executive & chrono-thematic summary',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
    },
  },
  {
    name: 'rename_speaker_label',
    mode: 'api-write',
    requiresAuth: true,
    summaryFr:
      'Renomme ou code globalement une étiquette d’intervenant (diarisation, ex. Enquêté P1 ou Mme Dubois) et met à jour l’export Word (.docx) 100 % modifiable.',
    summaryEn:
      'Globally renames or codes a speaker diarization label across all turns (e.g. Enquêté P1, Mme Dubois) and refreshes the 100% editable Word (.docx) export.',
    inputSchema: {
      type: 'object',
      properties: {
        file_id: {
          type: 'string',
          description: 'Unique transcription identifier.',
        },
        old_speaker: {
          type: 'string',
          description: 'Current speaker diarization label to replace.',
        },
        new_speaker: {
          type: 'string',
          description: "New speaker name or participant code (e.g. 'Enquêté P1', 'Mme Dubois').",
        },
      },
      required: ['file_id', 'old_speaker', 'new_speaker'],
      additionalProperties: false,
    },
    annotations: {
      title: 'Rename / code speaker diarization label',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
    },
  },
  {
    name: 'get_export_urls',
    mode: 'api-read',
    requiresAuth: true,
    summaryFr:
      'Fournit l’URL du lecteur interactif Studio et les liens d’export (.docx 100 % modifiable, .pdf, .srt, .vtt, .txt, corpus IRaMuTeQ).',
    summaryEn:
      'Returns the Studio interactive player URL and export links (100% editable Word .docx, .pdf, .srt, .vtt, .txt, IRaMuTeQ corpus).',
    inputSchema: {
      type: 'object',
      properties: {
        file_id: {
          type: 'string',
          description: 'Unique transcription identifier.',
        },
      },
      required: ['file_id'],
      additionalProperties: false,
    },
    annotations: {
      title: 'Get Studio & export URLs (.docx, .pdf, .srt)',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
    },
  },
  {
    name: 'clean_subtitles_srt_vtt',
    mode: 'local-offline',
    requiresAuth: false,
    summaryFr:
      'Nettoie localement un fichier .SRT ou .VTT (suppression des timecodes, déduplication des sous-titres glissants YouTube, typographie française insécable).',
    summaryEn:
      'Locally cleans raw .SRT or .VTT subtitles offline: strips timecodes/cue indices, deduplicates YouTube rolling captions, preserves WebVTT speaker tags, and applies French non-breaking-space typography.',
    inputSchema: {
      type: 'object',
      properties: {
        content: {
          type: 'string',
          description: 'Raw .SRT or .VTT subtitle text to clean.',
        },
        deduplicate_rolling: {
          type: 'boolean',
          description: 'Deduplicate overlapping rolling captions (e.g. YouTube auto-captions).',
          default: true,
        },
        merge_sentences: {
          type: 'boolean',
          description: 'Merge short subtitle lines into readable paragraphs.',
          default: true,
        },
        french_typography: {
          type: 'boolean',
          description: 'Apply French non-breaking-space spacing rules before : ; ? ! and inside « ».',
          default: true,
        },
        preserve_speakers: {
          type: 'boolean',
          description: 'Preserve speaker prefixes and WebVTT <v Speaker> tags.',
          default: true,
        },
      },
      required: ['content'],
      additionalProperties: false,
    },
    annotations: {
      title: 'Clean SRT/VTT subtitles (offline)',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
    },
  },
  {
    name: 'format_iramuteq_corpus',
    mode: 'local-offline',
    requiresAuth: false,
    summaryFr:
      'Convertit localement une transcription diarisée ou des sous-titres en corpus étoilé UTF-8 compatible IRaMuTeQ / Alceste / TXM (zéro astérisque parasite).',
    summaryEn:
      'Locally converts a speaker-diarized transcript (or raw SRT/VTT) into a clean UTF-8 IRaMuTeQ / Alceste / TXM starred corpus (`**** *id *var_val`, zero stray asterisks).',
    inputSchema: {
      type: 'object',
      properties: {
        transcript_text: {
          type: 'string',
          description: 'Speaker-diarized transcript text (e.g. "M. Martin : ...") or raw SRT/VTT content.',
        },
        id: {
          type: 'string',
          description: 'Corpus document identifier (sanitized to ASCII slug, default "entretien_01").',
          default: 'entretien_01',
        },
        variables: {
          type: 'object',
          description: 'Key/value metadata variables converted into starred modalities (e.g. {"sexe": "F", "theme": "sante"}).',
          additionalProperties: { type: 'string' },
        },
        interviewer_mode: {
          type: 'string',
          description: "How to handle interviewer turns: 'keep', 'tag' (-*relance_enqueteur), or 'exclude'.",
          enum: ['keep', 'tag', 'exclude'],
          default: 'keep',
        },
        split_by_speaker_starred: {
          type: 'boolean',
          description: 'Emit one starred unit (`**** *id *locuteur_x`) per speaker turn when interviewer_mode is keep.',
          default: true,
        },
        clean_input_first: {
          type: 'boolean',
          description: 'Clean raw SRT/VTT timecodes before building the IRaMuTeQ corpus.',
          default: false,
        },
      },
      required: ['transcript_text'],
      additionalProperties: false,
    },
    annotations: {
      title: 'Format IRaMuTeQ / CAQDAS corpus (offline)',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
    },
  },
  {
    name: 'estimate_transcription_workload',
    mode: 'local-offline',
    requiresAuth: false,
    summaryFr:
      'Calcule localement le volume de mots estimé, le temps de frappe manuelle (4–7 h/h), le temps de relecture après IA en 2 passes (2–3 h/h) et le budget relecture humaine (60 € HT/h).',
    summaryEn:
      'Locally estimates word count, manual typing effort (4–7 h per audio hour), 2-pass AI proofreading time (2–3 h per audio hour), and certified double human proofreading budget (60 EUR HT/h).',
    inputSchema: {
      type: 'object',
      properties: {
        audio_duration_minutes: {
          type: 'number',
          description: 'Recording duration in minutes (must be >= 0).',
          minimum: 0,
        },
        words_per_minute: {
          type: 'number',
          description: 'Estimated speaking rate in words per minute (default 150).',
          default: 150,
          minimum: 40,
          maximum: 300,
        },
      },
      required: ['audio_duration_minutes'],
      additionalProperties: false,
    },
    annotations: {
      title: 'Estimate transcription & proofreading workload (offline)',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
    },
  },
];

const TOOLS_BY_NAME = new Map(MCP_TOOLS_CATALOG.map((tool) => [tool.name, tool]));

export class McpConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'McpConfigError';
  }
}

/**
 * Validates the Personal MCP Access Token (`lsa_mcp_...`).
 */
export function validateToken(rawToken) {
  const cleaned = typeof rawToken === 'string' ? rawToken.replace(/^Bearer\s+/i, '').trim() : '';
  if (!cleaned) {
    throw new McpConfigError(
      [
        '[lescribeaudio-mcp] Clé d’accès MCP manquante (variable LESCRIBEAUDIO_MCP_TOKEN non définie).',
        'Missing MCP access token (environment variable LESCRIBEAUDIO_MCP_TOKEN is not set).',
        `Generate a bounded-TTL personal token (30–180 days, prefix lsa_mcp_...) at: ${TOKEN_BUILDER_URL}`,
      ].join('\n')
    );
  }
  if (/\s/.test(cleaned) || cleaned.length < 12) {
    throw new McpConfigError(
      `[lescribeaudio-mcp] Invalid token format. Use a personal token starting with "lsa_mcp_..." generated at ${TOKEN_BUILDER_URL}.`
    );
  }
  return cleaned;
}

/**
 * Parses a single newline-delimited JSON-RPC 2.0 frame from stdin.
 */
export function parseJsonRpcLine(line) {
  if (typeof line !== 'string') {
    return { kind: 'empty' };
  }
  const trimmed = line.trim();
  if (!trimmed) {
    return { kind: 'empty' };
  }

  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      kind: 'error',
      response: {
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32700,
          message: 'Parse error: invalid JSON line on stdin',
        },
      },
    };
  }

  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      return {
        kind: 'error',
        response: {
          jsonrpc: '2.0',
          id: null,
          error: {
            code: -32600,
            message: 'Invalid Request: empty JSON-RPC batch',
          },
        },
      };
    }
    const validItems = parsed.every(
      (item) => item && typeof item === 'object' && !Array.isArray(item) && item.jsonrpc === '2.0'
    );
    if (!validItems) {
      return {
        kind: 'error',
        response: {
          jsonrpc: '2.0',
          id: null,
          error: {
            code: -32600,
            message: 'Invalid Request: all batch items must be JSON-RPC 2.0 objects',
          },
        },
      };
    }
    const expectsResponse = parsed.some((item) => Object.prototype.hasOwnProperty.call(item, 'id'));
    return { kind: 'valid', payload: parsed, expectsResponse };
  }

  if (!parsed || typeof parsed !== 'object' || parsed.jsonrpc !== '2.0' || typeof parsed.method !== 'string') {
    const id = parsed && typeof parsed === 'object' && 'id' in parsed ? parsed.id : null;
    return {
      kind: 'error',
      response: {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32600,
          message: 'Invalid Request: expected a JSON-RPC 2.0 message with "method"',
        },
      },
    };
  }

  const expectsResponse = Object.prototype.hasOwnProperty.call(parsed, 'id');
  return { kind: 'valid', payload: parsed, expectsResponse };
}

function buildErrorResponse(id, code, message) {
  return {
    jsonrpc: '2.0',
    id,
    error: { code, message },
  };
}

function buildToolTextResult(text, { isError = false, structuredContent } = {}) {
  const result = {
    content: [{ type: 'text', text }],
  };
  if (isError) {
    result.isError = true;
  }
  if (structuredContent !== undefined) {
    result.structuredContent = structuredContent;
  }
  return result;
}

function parseSseFrames(sseBody) {
  const messages = [];
  const blocks = sseBody.split(/\r?\n\r?\n/);
  for (const block of blocks) {
    const dataLines = [];
    for (const rawLine of block.split(/\r?\n/)) {
      if (rawLine.startsWith('data:')) {
        dataLines.push(rawLine.slice(5).trimStart());
      }
    }
    if (dataLines.length > 0) {
      const joined = dataLines.join('\n').trim();
      if (joined) {
        messages.push(JSON.parse(joined));
      }
    }
  }
  return messages;
}

/**
 * Calls the authenticated Le Scribe Audio API for workspace tools.
 */
export async function callLeScribeAudioApi(
  payload,
  {
    endpoint = DEFAULT_MCP_ENDPOINT,
    token,
    timeoutMs = 30000,
    fetchImpl = globalThis.fetch,
  } = {}
) {
  const validToken = validateToken(token);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  try {
    res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        Authorization: `Bearer ${validToken}`,
        'User-Agent': `${PACKAGE_NAME}/${PACKAGE_VERSION}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    const reason = err && err.name === 'AbortError' ? `timeout after ${timeoutMs}ms` : String(err?.message || err);
    if (payload && Object.prototype.hasOwnProperty.call(payload, 'id')) {
      return [buildErrorResponse(payload.id, -32603, `Network error reaching ${endpoint}: ${reason}`)];
    }
    return [];
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 202 || res.status === 204) {
    return [];
  }

  const rawBody = await res.text();
  if (!res.ok) {
    let detail = rawBody.slice(0, 300).trim();
    try {
      const parsedErr = JSON.parse(rawBody);
      if (parsedErr && parsedErr.jsonrpc === '2.0') {
        return [parsedErr];
      }
      if (parsedErr && typeof parsedErr.detail === 'string') {
        detail = parsedErr.detail;
      }
    } catch {
      // Keep plain text snippet
    }
    const rpcCode = res.status === 401 || res.status === 403 ? -32001 : -32603;
    const msg =
      res.status === 401 || res.status === 403
        ? `Authentication failed (HTTP ${res.status}): ${detail || 'invalid or expired LESCRIBEAUDIO_MCP_TOKEN'}. Generate a fresh token at ${TOKEN_BUILDER_URL}`
        : `Le Scribe Audio API HTTP ${res.status}: ${detail || res.statusText}`;
    if (payload && Object.prototype.hasOwnProperty.call(payload, 'id')) {
      return [buildErrorResponse(payload.id, rpcCode, msg)];
    }
    return [];
  }

  if (!rawBody.trim()) {
    return [];
  }

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('text/event-stream')) {
    return parseSseFrames(rawBody);
  }

  const decoded = JSON.parse(rawBody);
  return [decoded];
}

/**
 * Fetches API health and discovery metadata via `GET https://lescribeaudio.com/api/mcp`.
 */
export async function fetchDiscoveryInfo({
  endpoint = DEFAULT_MCP_ENDPOINT,
  timeoutMs = 10000,
  fetchImpl = globalThis.fetch,
} = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(endpoint, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': `${PACKAGE_NAME}/${PACKAGE_VERSION}`,
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function validateRequiredArgs(toolDef, args) {
  const required = toolDef.inputSchema?.required || [];
  for (const field of required) {
    if (args[field] === undefined || args[field] === null || args[field] === '') {
      return `Missing required argument "${field}" for tool "${toolDef.name}".`;
    }
  }
  return null;
}

function executeLocalTool(name, args) {
  if (name === 'clean_subtitles_srt_vtt') {
    const result = cleanSubtitles(String(args.content), {
      deduplicateRolling: args.deduplicate_rolling ?? true,
      mergeSentences: args.merge_sentences ?? true,
      frenchTypography: args.french_typography ?? true,
      preserveSpeakers: args.preserve_speakers ?? true,
    });
    const summary = [
      result.text,
      '',
      `---`,
      `Words: ${result.wordCount} | Characters: ${result.charCount} | Removed cue/header lines: ${result.removedCueCount}`,
    ].join('\n');
    return buildToolTextResult(summary, { structuredContent: result });
  }

  if (name === 'format_iramuteq_corpus') {
    const corpus = toIramuteqCorpus(String(args.transcript_text), {
      id: args.id ?? 'entretien_01',
      variables: args.variables ?? {},
      interviewerMode: args.interviewer_mode ?? 'keep',
      splitBySpeakerStarred: args.split_by_speaker_starred ?? true,
      cleanInputFirst: args.clean_input_first ?? false,
    });
    return buildToolTextResult(corpus, { structuredContent: { corpus } });
  }

  if (name === 'estimate_transcription_workload') {
    const estimate = estimateTranscriptionTime(args.audio_duration_minutes, {
      wordsPerMinute: args.words_per_minute ?? 150,
    });
    const text = [
      `Audio duration: ${estimate.audioDurationMinutes} min (${estimate.audioDurationHours} h) · ~${estimate.estimatedWords} words`,
      `Manual typing from scratch: ${estimate.manualTypingHours.min}–${estimate.manualTypingHours.max} h (4–7 h/h)`,
      `With Le Scribe Audio 2-pass AI pre-transcription: ${estimate.twoPassAiProofreadingHours.min}–${estimate.twoPassAiProofreadingHours.max} h (2–3 h/h, dividing drafting time by 2)`,
      `Human double proofreading (2 successive transcribers, 60 EUR HT/h): ${estimate.pricingReferenceEurHt.humanDoubleProofreadingTotal} EUR HT`,
    ].join('\n');
    return buildToolTextResult(text, { structuredContent: estimate });
  }

  return null;
}

/**
 * Handles a single JSON-RPC 2.0 MCP message locally (and calls the Le Scribe Audio API
 * for authenticated workspace tools).
 */
export async function handleJsonRpcMessage(
  msg,
  {
    endpoint = DEFAULT_MCP_ENDPOINT,
    token = null,
    timeoutMs = 30000,
    fetchImpl = globalThis.fetch,
  } = {}
) {
  const hasId = Object.prototype.hasOwnProperty.call(msg, 'id');
  const { id, method, params = {} } = msg;

  // Notifications never return a JSON-RPC response frame.
  if (!hasId) {
    return null;
  }

  if (method === 'initialize') {
    const requestedVersion =
      params && typeof params.protocolVersion === 'string' ? params.protocolVersion : null;
    const protocolVersion =
      requestedVersion && SUPPORTED_PROTOCOL_VERSIONS.includes(requestedVersion)
        ? requestedVersion
        : SUPPORTED_PROTOCOL_VERSIONS[0];
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion,
        capabilities: {
          tools: { listChanged: false },
          resources: { listChanged: false },
          prompts: { listChanged: false },
        },
        serverInfo: {
          name: PACKAGE_NAME,
          version: PACKAGE_VERSION,
        },
        instructions:
          'Official Le Scribe Audio MCP Server. Local offline tools (clean_subtitles_srt_vtt, format_iramuteq_corpus, estimate_transcription_workload) require no API key; workspace tools (list_transcriptions, search_transcriptions, get_transcription_text, get_transcription_summary, rename_speaker_label, get_export_urls) use LESCRIBEAUDIO_MCP_TOKEN.',
      },
    };
  }

  if (method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }

  if (method === 'tools/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        tools: MCP_TOOLS_CATALOG.map((t) => ({
          name: t.name,
          description: t.summaryEn,
          inputSchema: t.inputSchema,
          annotations: t.annotations,
        })),
      },
    };
  }

  if (method === 'resources/list') {
    return { jsonrpc: '2.0', id, result: { resources: [] } };
  }

  if (method === 'resources/templates/list') {
    return { jsonrpc: '2.0', id, result: { resourceTemplates: [] } };
  }

  if (method === 'prompts/list') {
    return { jsonrpc: '2.0', id, result: { prompts: [] } };
  }

  if (method === 'tools/call') {
    const toolName = params && typeof params.name === 'string' ? params.name : '';
    const toolArgs = params && params.arguments && typeof params.arguments === 'object' ? params.arguments : {};
    const toolDef = TOOLS_BY_NAME.get(toolName);

    if (!toolDef) {
      return buildErrorResponse(id, -32602, `Unknown tool "${toolName}". Call tools/list to inspect available tools.`);
    }

    const validationErr = validateRequiredArgs(toolDef, toolArgs);
    if (validationErr) {
      return buildErrorResponse(id, -32602, validationErr);
    }

    if (!toolDef.requiresAuth) {
      try {
        const result = executeLocalTool(toolName, toolArgs);
        return { jsonrpc: '2.0', id, result };
      } catch (err) {
        return {
          jsonrpc: '2.0',
          id,
          result: buildToolTextResult(`Local tool error (${toolName}): ${err?.message || err}`, { isError: true }),
        };
      }
    }

    const hasToken = token !== undefined && token !== null && String(token).trim() !== '';
    if (!hasToken) {
      return {
        jsonrpc: '2.0',
        id,
        result: buildToolTextResult(
          `Authentication required for "${toolName}": set LESCRIBEAUDIO_MCP_TOKEN to a personal token (lsa_mcp_...) generated at ${TOKEN_BUILDER_URL}.`,
          { isError: true }
        ),
      };
    }

    const frames = await callLeScribeAudioApi(
      {
        jsonrpc: '2.0',
        id,
        method: 'tools/call',
        params: { name: toolName, arguments: toolArgs },
      },
      { endpoint, token, timeoutMs, fetchImpl }
    );
    if (frames.length === 0) {
      return buildErrorResponse(id, -32603, `Empty response from Le Scribe Audio API for tool "${toolName}".`);
    }
    return frames[0];
  }

  return buildErrorResponse(id, -32601, `Method not found: ${method}`);
}

/**
 * Processes a single JSON-RPC 2.0 object or batch payload.
 */
export async function handleJsonRpcPayload(payload, options = {}) {
  if (Array.isArray(payload)) {
    const responses = [];
    for (const item of payload) {
      const res = await handleJsonRpcMessage(item, options);
      if (res !== null) responses.push(res);
    }
    return responses.length > 0 ? [responses] : [];
  }
  const res = await handleJsonRpcMessage(payload, options);
  return res !== null ? [res] : [];
}

/**
 * Starts the newline-delimited JSON-RPC 2.0 STDIO MCP server.
 */
export function createMcpServer({
  input = process.stdin,
  output = process.stdout,
  errorOutput = process.stderr,
  endpoint = DEFAULT_MCP_ENDPOINT,
  token = null,
  timeoutMs = 30000,
  fetchImpl = globalThis.fetch,
} = {}) {
  const hasToken = token !== undefined && token !== null && String(token).trim() !== '';
  const validToken = hasToken ? validateToken(token) : null;

  const rl = readline.createInterface({
    input,
    crlfDelay: Infinity,
    terminal: false,
  });

  let queue = Promise.resolve();

  const writeFrame = (obj) => {
    output.write(`${JSON.stringify(obj)}\n`);
  };

  rl.on('line', (line) => {
    queue = queue
      .then(async () => {
        const parsed = parseJsonRpcLine(line);
        if (parsed.kind === 'empty') {
          return;
        }
        if (parsed.kind === 'error') {
          writeFrame(parsed.response);
          return;
        }
        const frames = await handleJsonRpcPayload(parsed.payload, {
          endpoint,
          token: validToken,
          timeoutMs,
          fetchImpl,
        });
        for (const frame of frames) {
          if (frame !== null && frame !== undefined) {
            writeFrame(frame);
          }
        }
      })
      .catch((err) => {
        errorOutput.write(`[lescribeaudio-mcp] Server error: ${err?.message || err}\n`);
      });
  });

  const done = new Promise((resolve) => {
    rl.on('close', () => {
      queue.finally(resolve);
    });
  });

  return {
    close: () => rl.close(),
    done,
  };
}

// Backwards-compatible aliases
export const forwardJsonRpcPayload = callLeScribeAudioApi;
export const createStdioBridge = createMcpServer;
