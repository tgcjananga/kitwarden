import { spawn, type ChildProcess } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const fixture = `${root}fixtures/basic`;

let cli: ChildProcess;
let url: string;

// Start the built CLI on the basic fixture and read the tokened link it prints.
test.beforeAll(async () => {
  cli = spawn(
    process.execPath,
    [`${root}apps/cli/dist/cli.mjs`, '--no-open', '--project', `${fixture}/project`],
    { env: { ...process.env, HOME: `${fixture}/home`, USERPROFILE: `${fixture}/home` } },
  );
  url = await new Promise<string>((resolve, reject) => {
    let output = '';
    cli.stdout?.on('data', (chunk: Buffer) => {
      output += chunk.toString();
      const match = /http:\/\/127\.0\.0\.1:\d+\/\?token=\S+/.exec(output);
      if (match) resolve(match[0]);
    });
    cli.once('exit', (code) => reject(new Error(`kitwarden exited (${code}): ${output}`)));
  });
});

test.afterAll(() => {
  cli.kill('SIGKILL');
});

test('shows the fixture skills, live, with no page errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto(url);

  // The token is moved out of the address bar.
  await expect(page).not.toHaveURL(/token=/);

  const personal = page.getByRole('region', { name: 'Personal skills' });
  const project = page.getByRole('region', { name: 'Project skills' });
  await expect(personal.getByRole('button', { name: /pdf-tools/ })).toBeVisible();

  // Personal `deploy` wins; the project copy is shadowed.
  await expect(personal.getByRole('button', { name: /deploy/ })).toContainText('Active');
  await expect(project.getByRole('button', { name: /deploy/ })).toContainText('Shadowed');
  await expect(project.getByRole('button', { name: /old-helper/ })).toContainText('Off');

  // Live updates connected over SSE.
  await expect(page.getByTitle('Live: updates when skill files change')).toBeAttached();

  // Selecting a card opens its details.
  await project.getByRole('button', { name: /deploy/ }).click();
  await expect(page.getByRole('complementary', { name: 'Details for deploy' })).toContainText(
    'Show the winning skill',
  );

  // Catches CSP violations and render crashes.
  expect(errors).toEqual([]);
});
