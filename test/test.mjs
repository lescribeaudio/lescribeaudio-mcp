import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { fileURLToPath } from 'node:url';

import {
  MCP_TOOLS_CATALOG,
  McpConfigError,
  validateToken,
  parseJsonRpcLine,
  callLeScribeAudioApi,
  createMcpServer,
} from '../src/server.mjs';
import {
  cleanSubtitles,
  toIramuteqCorpus,
  estimateTranscriptionTime,
} from '../src/local-tools.mjs';
import { runCli } from '../bin/cli.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

test('package.json and server.json conform to MCP Registry requirements', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
  assert.equal(pkg.name, 'lescribeaudio-mcp');
  assert.equal(pkg.version, '1.2.0');
  assert.equal(pkg.license, 'MIT');
  assert.equal(pkg.homepage, 'https://lescribeaudio.com/integrations-mcp');
  assert.equal(pkg.bin['lescribeaudio-mcp'], './bin/cli.mjs');
  assert.equal(pkg.main, './src/server.mjs');
  assert.equal(pkg.dependencies, undefined, 'Must have 0 external dependencies');

  const serverJson = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'server.json'), 'utf8'));
  assert.equal(serverJson.name, 'io.github.zoulouzaza76/lescribeaudio-mcp');
  assert.equal(serverJson.version, '1.2.0');
  assert.equal(serverJson.websiteUrl, 'https://lescribeaudio.com/integrations-mcp');
  assert.ok(Array.isArray(serverJson.packages) && serverJson.packages.length === 1);
  assert.equal(serverJson.packages[0].transport.type, 'stdio');
  assert.ok(Array.isArray(serverJson.remotes) && serverJson.remotes.length === 1);
  assert.equal(serverJson.remotes[0].type, 'streamable-http');
});

test('MCP_TOOLS_CATALOG lists all 9 official tools (6 API + 3 local offline)', () => {
  const names = MCP_TOOLS_CATALOG.map((t) => t.name);
  assert.deepEqual(names, [
    'list_transcriptions',
    'search_transcriptions',
    'get_transcription_text',
    'get_transcription_summary',
    'rename_speaker_label',
    'get_export_urls',
    'clean_subtitles_srt_vtt',
    'format_iramuteq_corpus',
    'estimate_transcription_workload',
  ]);
  for (const tool of MCP_TOOLS_CATALOG) {
    assert.ok(tool.inputSchema && tool.inputSchema.type === 'object');
  }
});

test('local offline tools process SRT/VTT, IRaMuTeQ corpora, and workload estimates cleanly', () => {
  const rawVtt = [
    'WEBVTT',
    '',
    '00:00:01.000 --> 00:00:03.000',
    '<v M. Martin>Bonjour à tous !',
    '',
    '00:00:03.000 --> 00:00:05.000',
    'Bonjour à tous ! Nous ouvrons la séance.',
  ].join('\n');

  const cleaned = cleanSubtitles(rawVtt);
  assert.match(cleaned.text, /M\. Martin\u00A0: Bonjour à tous\u00A0! Nous ouvrons la séance\./);
  assert.ok(cleaned.removedCueCount >= 3);

  const corpus = toIramuteqCorpus('Enquêteur : Bonjour *test*.\nEnquêté P1 : Voici ma réponse.', {
    id: 'Entretien 04',
    variables: { theme: 'travail' },
    interviewerMode: 'exclude',
  });
  assert.match(corpus, /^\*\*\*\* \*entretien_04 \*theme_travail/m);
  assert.doesNotMatch(corpus, /Bonjour/);
  assert.match(corpus, /-\*locuteur_enquete_p1\nVoici ma réponse\./);

  const est = estimateTranscriptionTime(60);
  assert.equal(est.manualTypingHours.min, 4);
  assert.equal(est.manualTypingHours.max, 7);
  assert.equal(est.twoPassAiProofreadingHours.min, 2);
  assert.equal(est.twoPassAiProofreadingHours.max, 3);
  assert.equal(est.pricingReferenceEurHt.humanDoubleProofreadingTotal, 60);
});

test('validateToken rejects missing or invalid tokens with a clean actionable message', () => {
  assert.throws(
    () => validateToken(''),
    (err) => {
      assert.ok(err instanceof McpConfigError);
      assert.match(err.message, /LESCRIBEAUDIO_MCP_TOKEN/);
      return true;
    }
  );
  assert.throws(() => validateToken('short'), McpConfigError);
  assert.throws(() => validateToken('lsa_mcp_has space_inside'), McpConfigError);
  assert.equal(
    validateToken('Bearer lsa_mcp_valid_personal_token_12345'),
    'lsa_mcp_valid_personal_token_12345'
  );
});

test('parseJsonRpcLine validates single frames, batches, notifications, and errors', () => {
  assert.deepEqual(parseJsonRpcLine('   '), { kind: 'empty' });
  assert.equal(parseJsonRpcLine('{broken json').response.error.code, -32700);
  assert.equal(parseJsonRpcLine('[]').response.error.code, -32600);

  const notif = parseJsonRpcLine(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }));
  assert.equal(notif.kind, 'valid');
  assert.equal(notif.expectsResponse, false);
});

test('CLI exits cleanly with code 1 when LESCRIBEAUDIO_MCP_TOKEN is malformed', async () => {
  const out = new PassThrough();
  const err = new PassThrough();
  let stderrText = '';
  err.on('data', (chunk) => {
    stderrText += chunk.toString('utf8');
  });

  const code = await runCli([], {
    env: { LESCRIBEAUDIO_MCP_TOKEN: 'short' },
    output: out,
    errorOutput: err,
  });

  assert.equal(code, 1);
  assert.match(stderrText, /lsa_mcp_/);
});

test('Standalone MCP server runs completely offline for introspection and all 3 local tools without a token', async () => {
  const inp = new PassThrough();
  const out = new PassThrough();
  const err = new PassThrough();
  const frames = [];
  out.on('data', (chunk) => {
    for (const line of chunk.toString('utf8').split('\n')) {
      if (line.trim()) frames.push(JSON.parse(line));
    }
  });

  const runPromise = runCli([], {
    env: {},
    input: inp,
    output: out,
    errorOutput: err,
    fetchImpl: async () => {
      throw new Error('offline sandbox');
    },
  });

  inp.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } })}\n`);
  inp.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`);
  inp.write(`${JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} })}\n`);
  inp.write(`${JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'clean_subtitles_srt_vtt', arguments: { content: '1\n00:00:01,000 --> 00:00:02,000\nBonjour !' } } })}\n`);
  inp.write(`${JSON.stringify({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'format_iramuteq_corpus', arguments: { transcript_text: 'Mme Dubois : Merci beaucoup.', id: 'doc1' } } })}\n`);
  inp.write(`${JSON.stringify({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'estimate_transcription_workload', arguments: { audio_duration_minutes: 90 } } })}\n`);
  inp.write(`${JSON.stringify({ jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'list_transcriptions', arguments: {} } })}\n`);
  inp.end();

  const code = await runPromise;
  assert.equal(code, 0);
  assert.equal(frames.length, 6);
  assert.equal(frames[0].result.serverInfo.name, 'lescribeaudio-mcp');
  assert.equal(frames[1].result.tools.length, 9);
  assert.match(frames[2].result.content[0].text, /Bonjour\u00A0!/);
  assert.match(frames[3].result.content[0].text, /\*\*\*\* \*doc1 \*locuteur_mme_dubois/);
  assert.equal(frames[4].result.structuredContent.pricingReferenceEurHt.humanDoubleProofreadingTotal, 90);
  assert.equal(frames[5].result.isError, true);
  assert.match(frames[5].result.content[0].text, /LESCRIBEAUDIO_MCP_TOKEN/);
});

test('Authenticated workspace tools call the Le Scribe Audio API and --check verifies connectivity', async () => {
  const EXPECTED_TOKEN = 'lsa_mcp_unit_test_secret_token_2026';
  const receivedHeaders = [];

  const server = http.createServer((req, res) => {
    if (req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          name: 'lescribeaudio-mcp',
          version: '1.1.0',
          transport: 'streamable-http',
          protocolVersions: ['2025-06-18', '2025-03-26', '2024-11-05'],
          endpoint: 'https://lescribeaudio.com/api/mcp',
        })
      );
      return;
    }

    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString('utf8');
    });
    req.on('end', () => {
      receivedHeaders.push(req.headers.authorization);
      if (req.headers.authorization !== `Bearer ${EXPECTED_TOKEN}`) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ detail: 'Invalid MCP token' }));
        return;
      }

      const rpc = JSON.parse(body);
      if (rpc.method === 'ping') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ jsonrpc: '2.0', id: rpc.id, result: {} }));
        return;
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          jsonrpc: '2.0',
          id: rpc.id,
          result: {
            content: [{ type: 'text', text: 'Found 1 transcription: rec_001' }],
          },
        })
      );
    });
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const mockEndpoint = `http://127.0.0.1:${port}/api/mcp`;

  try {
    const checkOut = new PassThrough();
    let checkText = '';
    checkOut.on('data', (c) => {
      checkText += c.toString('utf8');
    });
    const checkCode = await runCli(['--check', '--endpoint', mockEndpoint], {
      env: { LESCRIBEAUDIO_MCP_TOKEN: EXPECTED_TOKEN },
      output: checkOut,
      errorOutput: new PassThrough(),
    });
    assert.equal(checkCode, 0);
    assert.match(checkText, /\[OK\] Le Scribe Audio API reachable/);
    assert.match(checkText, /authenticated ping OK/);

    const stdinStream = new PassThrough();
    const stdoutStream = new PassThrough();
    const outLines = [];
    stdoutStream.on('data', (chunk) => {
      for (const l of chunk.toString('utf8').split('\n')) {
        if (l.trim()) outLines.push(JSON.parse(l));
      }
    });

    const mcp = createMcpServer({
      input: stdinStream,
      output: stdoutStream,
      errorOutput: new PassThrough(),
      endpoint: mockEndpoint,
      token: EXPECTED_TOKEN,
    });

    stdinStream.write(`${JSON.stringify({ jsonrpc: '2.0', id: 10, method: 'tools/call', params: { name: 'list_transcriptions', arguments: { limit: 5 } } })}\n`);
    stdinStream.end();
    await mcp.done;

    assert.equal(outLines.length, 1);
    assert.equal(outLines[0].id, 10);
    assert.match(outLines[0].result.content[0].text, /rec_001/);
    assert.ok(receivedHeaders.every((h) => h === `Bearer ${EXPECTED_TOKEN}`));

    const unauthFrames = await callLeScribeAudioApi(
      { jsonrpc: '2.0', id: 99, method: 'tools/call', params: { name: 'list_transcriptions', arguments: {} } },
      { endpoint: mockEndpoint, token: 'lsa_mcp_wrong_token_value_0000' }
    );
    assert.equal(unauthFrames[0].error.code, -32001);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
