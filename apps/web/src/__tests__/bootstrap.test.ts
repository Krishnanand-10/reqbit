import { describe, expect, it, vi } from 'vitest';
import { createWorkbenchController } from '../bootstrap.js';

describe('createWorkbenchController (composition root)', () => {
  it('wires modules via contracts: init, env resolution, sendRequest, and pixelPal reaction', async () => {
    const mockFetch = vi.fn(async () => {
      return new Response('{"hello":"reqbit"}', {
        status: 200,
        statusText: 'OK',
        headers: { 'content-type': 'application/json' },
      });
    });

    const controller = createWorkbenchController({ fetchFn: mockFetch });
    await controller.init();

    expect(controller.getSnapshot().storage.activeEnvId).toBe('env-local');

    await controller.sendRequest();
    const snap = controller.getSnapshot();

    expect(mockFetch).toHaveBeenCalledWith(
      'https://httpbin.org/anything?tool=reqbit',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(snap.activeResponse?.status).toBe(200);
    expect(snap.storage.history).toHaveLength(1);
    expect(snap.pixelPal.mood).toBe('celebrate');
  });

  it('imports and exports cURL through the controller', async () => {
    const controller = createWorkbenchController();
    await controller.init();

    const { warnings } = controller.importCurl(
      `curl -X POST 'https://api.example.com/v1/echo' -H 'X-App: reqbit' -d '{"ok":true}'`,
    );
    expect(warnings).toEqual([]);
    expect(controller.getSnapshot().draft.method).toBe('POST');

    const exported = controller.exportCurl();
    expect(exported).toContain('-X POST');
    expect(exported).toContain('https://api.example.com/v1/echo');
  });
});
