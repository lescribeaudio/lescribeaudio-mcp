#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import {
  PACKAGE_NAME,
  PACKAGE_VERSION,
  DEFAULT_MCP_ENDPOINT,
  DOCUMENTATION_URL,
  TOKEN_BUILDER_URL,
  SUPPORTED_PROTOCOL_VERSIONS,
  MCP_TOOLS_CATALOG,
  McpConfigError,
  validateToken,
  fetchDiscoveryInfo,
  callLeScribeAudioApi,
  createMcpServer,
} from '../src/server.mjs';

function formatHelp() {
  return [
    `${PACKAGE_NAME} v${PACKAGE_VERSION} — Official Model Context Protocol (MCP) Server for Le Scribe Audio`,
    '',
    'Usage:',
    '  npx -y lescribeaudio-mcp',
    '  LESCRIBEAUDIO_MCP_TOKEN=lsa_mcp_... npx -y lescribeaudio-mcp',
    '  lescribeaudio-mcp --info [--json]',
    '  lescribeaudio-mcp --check [--endpoint <url>]',
    '  lescribeaudio-mcp --help | --version',
    '',
    'Environment variables:',
    '  LESCRIBEAUDIO_MCP_TOKEN   Optional for local offline tools; required for Le Scribe Audio workspace tools',
    `                            Generate at: ${TOKEN_BUILDER_URL}`,
    `  LESCRIBEAUDIO_MCP_URL     Override Le Scribe Audio API endpoint (default: ${DEFAULT_MCP_ENDPOINT})`,
    '',
    'Documentation & GDPR:',
    `  MCP Guide:  ${DOCUMENTATION_URL}`,
    '  Security:   https://lescribeaudio.com/securite-rgpd (OVHcloud France AES-256 · Google Cloud Vertex AI ZDR / Option 100% EU Sovereign)',
    '  Phone:      +33 9 61 44 46 64 (09 61 44 46 64)',
  ].join('\n');
}

function formatStaticInfo(asJson = false) {
  const info = {
    name: PACKAGE_NAME,
    registryName: 'io.github.zoulouzaza76/lescribeaudio-mcp',
    version: PACKAGE_VERSION,
    transport: {
      type: 'stdio',
      apiEndpoint: process.env.LESCRIBEAUDIO_MCP_URL || DEFAULT_MCP_ENDPOINT,
      protocolVersions: SUPPORTED_PROTOCOL_VERSIONS,
    },
    authentication: {
      env: 'LESCRIBEAUDIO_MCP_TOKEN',
      optionalForLocalTools: true,
      tokenPrefix: 'lsa_mcp_',
      ttlDaysRange: '30-180',
      generatorUrl: TOKEN_BUILDER_URL,
    },
    security: {
      storage: 'France — OVHcloud (AES-256)',
      inference: 'Google Cloud Vertex AI (Zero Data Retention) or optional 100% EU Sovereign (Mistral AI + OVHcloud)',
      privacyUrl: 'https://lescribeaudio.com/securite-rgpd',
    },
    documentationUrl: DOCUMENTATION_URL,
    tools: MCP_TOOLS_CATALOG,
  };

  if (asJson) {
    return JSON.stringify(info, null, 2);
  }

  const lines = [
    `${PACKAGE_NAME} v${PACKAGE_VERSION} (io.github.zoulouzaza76/lescribeaudio-mcp)`,
    `API Endpoint             : ${info.transport.apiEndpoint}`,
    `Documentation & Tokens   : ${DOCUMENTATION_URL}`,
    'Hosting & GDPR           : Storage in France (OVHcloud AES-256) · Inference via Google Cloud Vertex AI (ZDR) or Option 100% EU Sovereign',
    '',
    `${MCP_TOOLS_CATALOG.length} MCP tools available (${SUPPORTED_PROTOCOL_VERSIONS.join(', ')}) :`,
    ...MCP_TOOLS_CATALOG.map(
      (t, idx) => `  ${idx + 1}. ${t.name} [${t.mode}] — ${t.summaryEn}`
    ),
  ];
  return lines.join('\n');
}

export async function runCli(
  argv = process.argv.slice(2),
  {
    env = process.env,
    input = process.stdin,
    output = process.stdout,
    errorOutput = process.stderr,
    fetchImpl = globalThis.fetch,
  } = {}
) {
  const args = [...argv];
  const hasFlag = (f) => args.includes(f);
  const getOption = (name) => {
    const idx = args.indexOf(name);
    if (idx !== -1 && idx + 1 < args.length) {
      return args[idx + 1];
    }
    return undefined;
  };

  if (hasFlag('--help') || hasFlag('-h')) {
    output.write(`${formatHelp()}\n`);
    return 0;
  }

  if (hasFlag('--version') || hasFlag('-v')) {
    output.write(`${PACKAGE_NAME} ${PACKAGE_VERSION}\n`);
    return 0;
  }

  const endpoint = (getOption('--endpoint') || env.LESCRIBEAUDIO_MCP_URL || DEFAULT_MCP_ENDPOINT).trim();
  const asJson = hasFlag('--json');

  if (hasFlag('--info')) {
    output.write(`${formatStaticInfo(asJson)}\n`);
    return 0;
  }

  if (hasFlag('--check')) {
    try {
      const discovery = await fetchDiscoveryInfo({ endpoint, fetchImpl });
      let authPingOk = null;
      const rawToken = getOption('--token') || env.LESCRIBEAUDIO_MCP_TOKEN;
      if (rawToken) {
        const frames = await callLeScribeAudioApi(
          { jsonrpc: '2.0', id: 'check-1', method: 'ping' },
          { endpoint, token: rawToken, fetchImpl }
        );
        authPingOk = Array.isArray(frames) && frames.length === 1 && !frames[0].error;
      }

      if (asJson) {
        output.write(
          `${JSON.stringify(
            {
              ok: true,
              endpoint,
              authenticatedPing: authPingOk,
              localToolsCount: MCP_TOOLS_CATALOG.filter((t) => !t.requiresAuth).length,
              apiToolsCount: MCP_TOOLS_CATALOG.filter((t) => t.requiresAuth).length,
              discovery,
            },
            null,
            2
          )}\n`
        );
      } else {
        const toolNames = MCP_TOOLS_CATALOG.map((t) => t.name);
        output.write(
          [
            `[OK] Le Scribe Audio API reachable : ${discovery.name || PACKAGE_NAME} v${PACKAGE_VERSION}`,
            `     API Endpoint                  : ${discovery.endpoint || endpoint}`,
            `     MCP Protocols                 : ${(discovery.protocolVersions || SUPPORTED_PROTOCOL_VERSIONS).join(', ')}`,
            `     Exposed tools (${toolNames.length})             : ${toolNames.join(', ')}`,
            authPingOk === null
              ? '     API Token                     : not set (local offline tools ready; set LESCRIBEAUDIO_MCP_TOKEN for workspace tools)'
              : authPingOk
                ? '     API Token                     : authenticated ping OK'
                : '     API Token                     : authentication FAILED (invalid or expired token)',
          ].join('\n') + '\n'
        );
        if (authPingOk === false) {
          return 1;
        }
      }
      return 0;
    } catch (err) {
      errorOutput.write(
        `[lescribeaudio-mcp] Health check failed on ${endpoint}: ${err?.message || err}\n`
      );
      return 1;
    }
  }

  const rawToken = getOption('--token') ?? env.LESCRIBEAUDIO_MCP_TOKEN;
  let token = null;
  if (rawToken !== undefined && String(rawToken).trim() !== '') {
    try {
      token = validateToken(rawToken);
    } catch (err) {
      if (err instanceof McpConfigError) {
        errorOutput.write(`${err.message}\n`);
        return 1;
      }
      throw err;
    }
  }

  const server = createMcpServer({
    input,
    output,
    errorOutput,
    endpoint,
    token,
    fetchImpl,
  });

  await server.done;
  return 0;
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  runCli().then((code) => {
    process.exitCode = code;
  });
}
