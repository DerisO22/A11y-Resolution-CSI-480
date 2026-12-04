import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn, userEvent, waitFor, within } from 'storybook/test';

import { LoginForm } from './LoginForm';

/**
 * Test harness for the clean LoginForm. Same states and checks as the unclean one,
 * so the two are judged identically. Only LoginForm.tsx changes between scans.
 *
 * - `state` stories only drive the component into a state. postVisit runs axe on them.
 * - `check` stories assert expected keyboard/labelling/error behaviour. Pass/fail is recorded.
 * - Drivers find elements by data-testid. Checks use semantic queries (labels, aria references, focus).
 */
const meta = {
    title: 'Forms/LoginFormClean',
    component: LoginForm,
    args: { onSubmit: fn() },
    parameters: { layout: 'centered' },
} satisfies Meta<typeof LoginForm>;

export default meta;
type Story = StoryObj<typeof meta>;

const referencedElements = (element: Element): Element[] => {
    const ids = [element.getAttribute('aria-describedby'), element.getAttribute('aria-errormessage')]
        .filter((value): value is string => Boolean(value))
        .join(' ')
        .split(/\s+/)
        .filter(Boolean);

    return ids
        .map((id) => element.ownerDocument.getElementById(id))
        .filter((el): el is HTMLElement => el !== null);
};

const holdsFocus = (target: Element): boolean => {
    const doc = target.ownerDocument;
    const active = doc.activeElement;

    // Focus resting on the page itself (nothing focusable was reached) never counts.
    if (active === null || active === doc.body || active === doc.documentElement) {
        return false;
    }

    return active === target || target.contains(active) || active.contains(target);
};

/** These messages are what guided prompts report to the model, so they describe the expected behaviour. */
const failCheck = (problems: string | string[]): never => {
    const list = Array.isArray(problems) ? problems : [problems];
    throw new Error(list.join('\n'));
};

/* State stories */

export const Default: Story = {
    tags: ['state'],
};

export const SubmittedInvalid: Story = {
    tags: ['state'],
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByTestId('login-submit'));
        await canvas.findByTestId('login-email-error');
    },
};

/* Check stories */

export const Default_FieldLabels: Story = {
    tags: ['check'],
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const fields: Array<[name: string, label: RegExp]> = [
            ['email', /^email/i],
            ['password', /^password/i],
            ['remember me', /remember me/i],
        ];

        const unlabelled = fields
            .filter(([, label]) => canvas.queryAllByLabelText(label, { selector: 'input' }).length === 0)
            .map(([name]) => name);

        if (unlabelled.length > 0) {
            failCheck(
                `These fields have no programmatic label (label element, aria-label or aria-labelledby; placeholder does not count): ${unlabelled.join(', ')}`,
            );
        }
    },
};

export const Default_PasswordToggleKeyboard: Story = {
    tags: ['check'],
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const password = canvas.getByTestId('login-password');
        const toggle = canvas.getByTestId('login-password-toggle');

        await userEvent.click(password);
        await userEvent.tab();
        if (!holdsFocus(toggle)) {
            failCheck('Pressing Tab from the password field did not move focus to the show-password toggle.');
        }

        await userEvent.keyboard('{Enter}');
        if (password.getAttribute('type') !== 'text') {
            failCheck('Pressing Enter on the focused show-password toggle did not reveal the password.');
        }

        await userEvent.keyboard(' ');
        if (password.getAttribute('type') !== 'password') {
            failCheck('Pressing Space on the focused show-password toggle did not hide the password again.');
        }
    },
};

export const SubmittedInvalid_ErrorsLinked: Story = {
    tags: ['check'],
    play: async (context) => {
        await SubmittedInvalid.play?.(context);
        const canvas = within(context.canvasElement);

        const fields: Array<[name: string, inputId: string, errorId: string]> = [
            ['email', 'login-email', 'login-email-error'],
            ['password', 'login-password', 'login-password-error'],
        ];

        const problems: string[] = [];
        for (const [name, inputId, errorId] of fields) {
            const input = canvas.getByTestId(inputId);
            const error = canvas.getByTestId(errorId);

            if (input.getAttribute('aria-invalid') !== 'true') {
                problems.push(`After a failed submit, the ${name} field is not marked aria-invalid="true".`);
            }

            const linked = referencedElements(input).some(
                (ref) => ref === error || ref.contains(error) || error.contains(ref),
            );
            if (!linked) {
                problems.push(
                    `After a failed submit, the ${name} error message is not referenced by the ${name} field's aria-describedby or aria-errormessage.`,
                );
            }
        }

        if (problems.length > 0) {
            failCheck(problems);
        }
    },
};

export const SubmittedInvalid_FocusFirstError: Story = {
    tags: ['check'],
    play: async (context) => {
        await SubmittedInvalid.play?.(context);
        const canvas = within(context.canvasElement);
        const email = canvas.getByTestId('login-email');

        await waitFor(
            () => {
                if (!holdsFocus(email)) {
                    failCheck('After a failed submit, focus did not move to the first invalid field (email).');
                }
            },
            { onTimeout: (error) => error },
        );
    },
};
