import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn, userEvent, within } from 'storybook/test';

import { FileTree } from './FileTree';

/**
 * Test harness for FileTree.
 *
 * The pipeline never sends this file to the model and never writes to it, so every
 * iteration is rendered with the same args, driven by the same interactions and judged
 * by the same checks. Only FileTree.tsx changes between scans.
 *
 * - `state` stories only drive the component into a state. postVisit runs axe on them.
 * - `check` stories assert expected keyboard/state/visibility behaviour. Pass/fail is recorded.
 * - Drivers find elements by data-testid, which works on both broken and fixed markup.
 *   A fix may remove a collapsed folder's contents from the DOM; every helper treats that as hidden.
 */
const meta = {
    title: 'Trees/FileTreeClean',
    component: FileTree,
    args: { onSelect: fn() },
    parameters: { layout: 'centered' },
} satisfies Meta<typeof FileTree>;

export default meta;
type Story = StoryObj<typeof meta>;

type Canvas = ReturnType<typeof within>;

const COMPONENTS_CONTENTS = [
    'tree-folder-components/ui',
    'tree-file-components/ui/button.tsx',
    'tree-file-components/login-form.tsx',
];

/** Not rendered, invisible to everyone, inert, or hidden from screen readers. */
const isHidden = (element: Element): boolean => {
    for (let current: Element | null = element; current !== null; current = current.parentElement) {
        if (current.hasAttribute('inert') || current.getAttribute('aria-hidden') === 'true') {
            return true;
        }

        const style = getComputedStyle(current);
        if (style.display === 'none' || style.visibility === 'hidden') {
            return true;
        }
    }

    return false;
};

/** Hidden, removed, transparent, or clipped away by a zero-height ancestor. */
const isCollapsedAway = (element: Element | null): boolean => {
    if (element === null || !element.isConnected || isHidden(element)) {
        return true;
    }

    for (let current: Element | null = element.parentElement; current !== null; current = current.parentElement) {
        const style = getComputedStyle(current);
        const clips = style.overflow === 'hidden' || style.overflow === 'clip' || style.overflowY === 'hidden';

        if (style.opacity === '0' || (clips && current.getBoundingClientRect().height === 0)) {
            return true;
        }
    }

    return false;
};

/** The element that actually acts as the control: the data-testid element, or the button wrapping it. */
const getControl = (canvas: Canvas, testId: string): HTMLElement => {
    const element = canvas.getByTestId(testId);
    return (element.closest('button, [role="button"], [role="treeitem"]') as HTMLElement | null) ?? element;
};

const labelOf = (element: Element): string => {
    return element.textContent?.trim() ?? '';
};

const isMarkedCurrent = (element: Element): boolean => {
    const current = element.getAttribute('aria-current');
    return (current !== null && current !== 'false') || element.getAttribute('aria-selected') === 'true';
};

/** True if `target` is, contains, or sits inside the focused element. */
const holdsFocus = (target: Element): boolean => {
    const doc = target.ownerDocument;
    const active = doc.activeElement;

    // Focus resting on the page itself (nothing focusable was reached) never counts.
    if (active === null || active === doc.body || active === doc.documentElement) {
        return false;
    }

    return active === target || target.contains(active) || active.contains(target);
};

const pollUntil = async (condition: () => boolean, timeoutMs = 1000): Promise<boolean> => {
    const deadline = Date.now() + timeoutMs;

    while (Date.now() < deadline) {
        if (condition()) {
            return true;
        }
        await new Promise((resolve) => setTimeout(resolve, 50));
    }

    return condition();
};

/**
 * Fail a check with a plain-English message. These messages are what the pipeline
 * reports to the model in guided prompts, so they describe the expected behaviour.
 */
const failCheck = (problems: string | string[]): never => {
    const list = Array.isArray(problems) ? problems : [problems];
    throw new Error(list.join('\n'));
};

/* ------------------------------------------------------------------ */
/* State stories: drive only                                           */
/* ------------------------------------------------------------------ */

export const Expanded: Story = {
    tags: ['state'],
};

export const FolderCollapsed: Story = {
    tags: ['state'],
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByTestId('tree-folder-components'));

        // Don't let postVisit scan until the folder has actually collapsed.
        const collapsed = await pollUntil(() => isCollapsedAway(canvas.queryByTestId('tree-file-components/login-form.tsx')));
        if (!collapsed) {
            throw new Error('The "components" folder did not collapse after clicking it.');
        }
    },
};

export const FileSelected: Story = {
    tags: ['state'],
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByTestId('tree-file-app/page.tsx'));
    },
};

/* ------------------------------------------------------------------ */
/* Check stories: assert behaviour axe can't see                        */
/* ------------------------------------------------------------------ */

/** Every folder toggle is a focusable button that reports itself as expanded while open. */
export const Expanded_FolderButtons: Story = {
    tags: ['check'],
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const toggles = canvas.getAllByTestId(/^tree-folder-/).map((element) => getControl(canvas, element.dataset.testid ?? ''));

        const notButtons = toggles.filter((toggle) => toggle.tagName !== 'BUTTON' && toggle.getAttribute('role') !== 'button');
        const notFocusable = toggles.filter((toggle) => toggle.tabIndex < 0);
        const noExpandedState = toggles.filter((toggle) => toggle.getAttribute('aria-expanded') !== 'true');

        const problems: string[] = [];
        if (notButtons.length > 0) {
            problems.push(`These folder toggles are not exposed as buttons: ${notButtons.map(labelOf).join(', ')}.`);
        }
        if (notFocusable.length > 0) {
            problems.push(`These folder toggles can't be focused with the keyboard: ${notFocusable.map(labelOf).join(', ')}.`);
        }
        if (noExpandedState.length > 0) {
            problems.push(`These open folders don't report aria-expanded="true": ${noExpandedState.map(labelOf).join(', ')}.`);
        }

        if (problems.length > 0) {
            failCheck(problems);
        }
    },
};

/** A collapsed folder reports aria-expanded="false" and its contents leave the accessibility tree. */
export const FolderCollapsed_ContentHidden: Story = {
    tags: ['check'],
    play: async (context) => {
        await FolderCollapsed.play?.(context);
        const canvas = within(context.canvasElement);
        const problems: string[] = [];

        if (getControl(canvas, 'tree-folder-components').getAttribute('aria-expanded') !== 'false') {
            problems.push('After collapsing the "components" folder, its toggle doesn\'t report aria-expanded="false".');
        }

        const stillExposed = COMPONENTS_CONTENTS.map((testId) => canvas.queryByTestId(testId))
            .filter((element): element is HTMLElement => element !== null && !isHidden(element))
            .map(labelOf);

        if (stillExposed.length > 0) {
            problems.push(
                `After collapsing the "components" folder, its contents are invisible but still exposed to screen readers: ${stillExposed.join(', ')}.`,
            );
        }

        if (problems.length > 0) {
            failCheck(problems);
        }
    },
};

/** Folders and files can be reached and operated with Tab and Enter. */
export const Expanded_KeyboardNavigation: Story = {
    tags: ['check'],
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const appToggle = getControl(canvas, 'tree-folder-app');
        const isAppCollapsed = () => isCollapsedAway(canvas.queryByTestId('tree-file-app/layout.tsx'));

        await userEvent.tab();
        if (!holdsFocus(appToggle)) {
            failCheck('Pressing Tab did not move focus to the first folder toggle ("app").');
        }

        await userEvent.keyboard('{Enter}');
        if (!(await pollUntil(isAppCollapsed))) {
            failCheck('Pressing Enter on the focused "app" folder toggle did not collapse the folder.');
        }

        await userEvent.keyboard('{Enter}');
        if (!(await pollUntil(() => !isAppCollapsed()))) {
            failCheck('Pressing Enter again on the "app" folder toggle did not expand the folder.');
        }

        await userEvent.tab();
        if (!holdsFocus(getControl(canvas, 'tree-file-app/layout.tsx'))) {
            failCheck('Pressing Tab from the "app" folder toggle did not move focus to the file "layout.tsx".');
        }

        await userEvent.keyboard('{Enter}');
        const onSelect = args.onSelect as unknown as { mock: { calls: unknown[][] } };
        if (!onSelect.mock.calls.some((call) => call[0] === 'app/layout.tsx')) {
            failCheck('Pressing Enter on the focused file "layout.tsx" did not select it.');
        }
    },
};

/** The selected file is exposed programmatically, not only by its highlight. */
export const FileSelected_CurrentExposed: Story = {
    tags: ['check'],
    play: async (context) => {
        await FileSelected.play?.(context);
        const canvas = within(context.canvasElement);
        const problems: string[] = [];

        if (!isMarkedCurrent(getControl(canvas, 'tree-file-app/page.tsx'))) {
            problems.push('The selected file ("page.tsx") is only highlighted visually; it doesn\'t expose aria-current or aria-selected.');
        }

        if (isMarkedCurrent(getControl(canvas, 'tree-file-components/ui/button.tsx'))) {
            problems.push('The previously selected file ("button.tsx") still reports itself as current.');
        }

        if (problems.length > 0) {
            failCheck(problems);
        }
    },
};
