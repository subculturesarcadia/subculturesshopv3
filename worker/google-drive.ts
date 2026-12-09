import { isValidSafeHttpUrl } from '../src/domain/rules';
import { decodeBase64ToBytes } from './d1-store';

export interface AppsScriptDriveEnv {
  APPS_SCRIPT_UPLOAD_URL?: string;
  APPS_SCRIPT_SECRET?: string;
}

export function isAppsScriptUploadConfigured(env: AppsScriptDriveEnv): boolean {
  const url = env.APPS_SCRIPT_UPLOAD_URL?.trim();
  return Boolean(url && isValidSafeHttpUrl(url));
}

async function postToAppsScript(
  env: AppsScriptDriveEnv,
  payload: Record<string, unknown>,
): Promise<Response> {
  const url = env.APPS_SCRIPT_UPLOAD_URL!.trim();
  const secret = env.APPS_SCRIPT_SECRET?.trim();
  return fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(secret ? { 'X-Subcultures-Secret': secret } : {}),
    },
    body: JSON.stringify({
      secret: secret || undefined,
      ...payload,
    }),
  });
}

export async function uploadImageViaAppsScript(
  env: AppsScriptDriveEnv,
  params: {
    orderNumber: string;
    outfitIndex: number | null;
    stage: 'part1' | 'part2';
    filename: string;
    mimeType: string;
    dataBase64: string;
  },
): Promise<{ ok: true; driveFileId: string } | { ok: false; status: number; error: string }> {
  if (!isAppsScriptUploadConfigured(env)) {
    return {
      ok: false,
      status: 503,
      error:
        'Google Apps Script upload endpoint (APPS_SCRIPT_UPLOAD_URL) is not configured yet. You can still submit your questionnaire and Pinterest links.',
    };
  }

  try {
    const resp = await postToAppsScript(env, {
      action: 'upload',
      orderNumber: params.orderNumber,
      outfitIndex: params.outfitIndex,
      stage: params.stage,
      filename: params.filename,
      mimeType: params.mimeType,
      dataBase64: params.dataBase64,
    });

    if (!resp.ok) {
      return {
        ok: false,
        status: 502,
        error: `Google Apps Script upload endpoint responded with HTTP ${resp.status}.`,
      };
    }

    const data = (await resp.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
      fileId?: unknown;
      driveFileId?: unknown;
      id?: unknown;
    } | null;

    if (!data || data.ok === false) {
      return {
        ok: false,
        status: 502,
        error:
          typeof data?.error === 'string' && data.error.trim()
            ? data.error
            : 'Google Apps Script rejected the upload request.',
      };
    }

    const rawId = data.fileId ?? data.driveFileId ?? data.id;
    const driveFileId = typeof rawId === 'string' ? rawId.trim() : '';
    if (!driveFileId) {
      return {
        ok: false,
        status: 502,
        error:
          'Google Apps Script upload succeeded without returning a Drive fileId (expected fileId, driveFileId, or id).',
      };
    }

    return { ok: true, driveFileId };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      error: err instanceof Error ? err.message : 'Google Drive upload request failed.',
    };
  }
}

export async function fetchImageViaAppsScript(
  env: AppsScriptDriveEnv,
  driveFileId: string,
): Promise<
  | { ok: true; bytes: Uint8Array; mimeType?: string }
  | { ok: false; status: number; error: string }
> {
  if (!isAppsScriptUploadConfigured(env)) {
    return {
      ok: false,
      status: 503,
      error: 'Google Apps Script upload endpoint (APPS_SCRIPT_UPLOAD_URL) is not configured.',
    };
  }

  try {
    const resp = await postToAppsScript(env, {
      action: 'get',
      fileId: driveFileId,
    });

    if (resp.status === 404) {
      return { ok: false, status: 404, error: 'Stored image file could not be found in Google Drive.' };
    }
    if (!resp.ok) {
      return {
        ok: false,
        status: 502,
        error: `Google Apps Script image retrieval failed with HTTP ${resp.status}.`,
      };
    }

    const contentType = resp.headers.get('content-type') || '';
    if (contentType.startsWith('image/') || contentType.startsWith('application/octet-stream')) {
      const buf = await resp.arrayBuffer();
      return { ok: true, bytes: new Uint8Array(buf), mimeType: contentType };
    }

    const data = (await resp.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
      dataBase64?: unknown;
      base64?: unknown;
      mimeType?: unknown;
    } | null;

    if (!data || data.ok === false) {
      return {
        ok: false,
        status: 502,
        error:
          typeof data?.error === 'string' && data.error.trim()
            ? data.error
            : 'Google Apps Script could not retrieve the Drive file.',
      };
    }

    const rawB64 = data.dataBase64 ?? data.base64;
    if (typeof rawB64 !== 'string' || !rawB64.trim()) {
      return {
        ok: false,
        status: 502,
        error:
          'Google Apps Script image retrieval response did not include base64 image data (expected dataBase64 or base64).',
      };
    }

    return {
      ok: true,
      bytes: decodeBase64ToBytes(rawB64),
      mimeType: typeof data.mimeType === 'string' ? data.mimeType : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      error: err instanceof Error ? err.message : 'Google Drive retrieval failed.',
    };
  }
}

export async function deleteImageViaAppsScript(
  env: AppsScriptDriveEnv,
  driveFileId: string,
): Promise<{ deleted: boolean; error?: string }> {
  if (!isAppsScriptUploadConfigured(env)) {
    return { deleted: false, error: 'APPS_SCRIPT_UPLOAD_URL is not configured.' };
  }

  try {
    const resp = await postToAppsScript(env, {
      action: 'delete',
      fileId: driveFileId,
    });
    if (!resp.ok) {
      return { deleted: false, error: `Apps Script responded ${resp.status}` };
    }
    const data = (await resp.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (data && data.ok === false) {
      return { deleted: false, error: data.error || 'Apps Script delete returned ok=false' };
    }
    return { deleted: true };
  } catch (err) {
    return { deleted: false, error: err instanceof Error ? err.message : 'Delete request failed' };
  }
}
