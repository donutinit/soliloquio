import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { db, listScripts } from './database';
import { importSelectedFiles } from './importScripts';
import { flushPendingSaves } from './pendingSaves';

function textFiles(count: number): File[] {
  return Array.from({ length: count }, (_, index) => new File([`Text ${index}`], `VID${index}.txt`));
}

describe('importing while an app update is ready', () => {
  afterEach(async () => {
    await db.scripts.clear();
  });

  it('holds the update until every selected file is stored', async () => {
    const importing = importSelectedFiles(textFiles(12));

    // The update flushes pending saves right before it reloads the page.
    await flushPendingSaves();
    expect(await listScripts()).toHaveLength(12);

    expect(await importing).toMatchObject({ importedCount: 12, errors: [] });
  });

  it('does not hold the update for a file that cannot be imported', async () => {
    const importing = importSelectedFiles([new File(['PK'], 'Draft.pages'), ...textFiles(1)]);

    await expect(flushPendingSaves()).resolves.toBeUndefined();
    expect((await importing).errors).toHaveLength(1);
    expect(await listScripts()).toHaveLength(1);
  });
});
