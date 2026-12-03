import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn, userEvent, within } from 'storybook/test';

import { ProfileMenu } from './ProfileMenu';

/**
 * Test harness for ProfileMenu.
 *
 * The pipeline never sends this file to the model and never writes to it, so every
 * iteration is rendered with the same args, driven by the same interactions and judged
 * by the same checks. Only ProfileMenu.tsx changes between scans.
 *
 * - `state` stories only drive the component into a state. postVisit runs axe on them.
 * - `check` stories assert expected keyboard/naming/visibility behaviour. Pass/fail is recorded.
 * - Drivers find elements by data-testid, which works on both broken and fixed markup.
 *   A fix may remove the menu from the DOM while it's closed; every helper treats that as closed.
 */
const meta = {
    title: 'Popups/ProfileMenuClean',
    component: ProfileMenu,
    args: {
        user: { username: 'jordan' },
        theme: 'light',
        onToggleTheme: fn(),
        onLogin: fn(),
        onLogout: fn(),
    },
    parameters: { layout: 'centered' },
} satisfies Meta<typeof ProfileMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

type Canvas = ReturnType<typeof within>;

/** True if the element or an ancestor is not rendered, invisible to everyone, or inert. */
const isHidden = (element: Element): boolean => {
    for (let current: Element | null = element; current !== null; current = current.parentElement) {
        if (current.hasAttribute('inert')) {
            return true;
        }

        const style = getComputedStyle(current);
        if (style.display === 'none' || style.visibility === 'hidden') {
            return true;
        }
    }

    return false;
};

/** Hidden, or still rendered but fully transparent. */
const isInvisible = (element: Element): boolean => {
    if (isHidden(element)) {
        return true;
    }

    for (let current: Element | null = element; current !== null; current = current.parentElement) {
        if (getComputedStyle(current).opacity === '0') {
            return true;
        }
    }

    return false;
};

const isMenuOpen = (canvas: Canvas): boolean => {
    const menu = canvas.queryByTestId('profile-menu');
    return menu !== null && !isInvisible(menu);
};

/** The element that actually acts as the trigger: the data-testid element, or the button wrapping it. */
const getTriggerControl = (canvas: Canvas): HTMLElement => {
    const trigger = canvas.getByTestId('profile-trigger');
    return (trigger.closest('button, [role="button"]') as HTMLElement | null) ?? trigger;
};

/** A simplified accessible name: aria-labelledby, aria-label, text and image alt text, then title. */
const simpleAccessibleName = (element: Element): string => {
    const labelledBy = element.getAttribute('aria-labelledby');
    if (labelledBy) {
        const text = labelledBy
            .split(/\s+/)
            .map((id) => element.ownerDocument.getElementById(id)?.textContent ?? '')
            .join(' ')
            .trim();
        if (text !== '') {
            return text;
        }
    }

    const ariaLabel = element.getAttribute('aria-label')?.trim() ?? '';
    if (ariaLabel !== '') {
        return ariaLabel;
    }

    const altTexts = [...element.querySelectorAll('img')].map((image) => image.getAttribute('alt') ?? '');
    if (element instanceof HTMLImageElement) {
        altTexts.push(element.getAttribute('alt') ?? '');
    }

    const text = `${element.textContent ?? ''} ${altTexts.join(' ')}`.trim();
    if (text !== '') {
        return text;
    }

    return element.getAttribute('title')?.trim() ?? '';
};

/** True if `target` is, contains, or sits inside the focused element. */
const holdsFocus = (target: Element): boolean => {
    const active = target.ownerDocument.activeElement;
    return active !== null && (active === target || target.contains(active) || active.contains(target));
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

const openMenuWithMouse = async (canvasElement: HTMLElement): Promise<void> => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByTestId('profile-trigger'));

    // Don't let postVisit scan until the menu is actually showing.
    const opened = await pollUntil(() => isMenuOpen(canvas));
    if (!opened) {
        throw new Error('The menu did not open after clicking the profile menu trigger.');
    }
};

/* ------------------------------------------------------------------ */
/* State stories: drive only                                           */
/* ------------------------------------------------------------------ */

export const ClosedSignedIn: Story = {
    tags: ['state'],
};

export const OpenSignedIn: Story = {
    tags: ['state'],
    play: async ({ canvasElement }) => {
        await openMenuWithMouse(canvasElement);
    },
};

export const OpenSignedOut: Story = {
    tags: ['state'],
    args: { user: null },
    play: async ({ canvasElement }) => {
        await openMenuWithMouse(canvasElement);
    },
};

/* ------------------------------------------------------------------ */
/* Check stories: assert behaviour axe can't see                        */
/* ------------------------------------------------------------------ */

/** The trigger is a focusable, named button that reports the menu as collapsed. */
export const Closed_TriggerAccessible: Story = {
    tags: ['check'],
    play: async ({ canvasElement }) => {
        const control = getTriggerControl(within(canvasElement));
        const problems: string[] = [];

        const isButton = control.tagName === 'BUTTON' || control.getAttribute('role') === 'button';
        if (!isButton) {
            problems.push('The profile menu trigger is not exposed as a button (use a <button> or role="button").');
        }

        if (control.tabIndex < 0) {
            problems.push("The profile menu trigger can't be focused with the keyboard.");
        }

        if (simpleAccessibleName(control) === '') {
            problems.push('The profile menu trigger has no accessible name.');
        }

        if (control.getAttribute('aria-expanded') !== 'false') {
            problems.push('While the menu is closed, the trigger does not report aria-expanded="false".');
        }

        if (problems.length > 0) {
            failCheck(problems);
        }
    },
};

/** Nothing inside the closed menu can be reached with Tab or by a screen reader. */
export const Closed_MenuHidden: Story = {
    tags: ['check'],
    play: async ({ canvasElement }) => {
        const menu = within(canvasElement).queryByTestId('profile-menu');
        if (menu === null) {
            return;
        }

        const exposed = [...menu.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [tabindex]')]
            .filter((element) => !isHidden(element) && element.tabIndex >= 0)
            .map((element) => element.textContent?.trim() || element.tagName.toLowerCase());

        if (exposed.length > 0) {
            failCheck(
                `While the menu is closed, these controls are invisible but can still be reached with Tab and by screen readers: ${exposed.join(', ')}.`,
            );
        }
    },
};

/** Tab reaches the trigger, Enter opens the menu, and the trigger reports it as expanded. */
export const Open_KeyboardToggle: Story = {
    tags: ['check'],
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const control = getTriggerControl(canvas);

        await userEvent.tab();
        if (!holdsFocus(control)) {
            failCheck('Pressing Tab did not move focus to the profile menu trigger.');
        }

        await userEvent.keyboard('{Enter}');
        const opened = await pollUntil(() => isMenuOpen(canvas));
        if (!opened) {
            failCheck('Pressing Enter on the focused profile menu trigger did not open the menu.');
        }

        if (control.getAttribute('aria-expanded') !== 'true') {
            failCheck('While the menu is open, the trigger does not report aria-expanded="true".');
        }
    },
};

/** Escape closes an open menu and puts focus back on the trigger. */
export const Open_EscapeCloses: Story = {
    tags: ['check'],
    play: async (context) => {
        await OpenSignedIn.play?.(context);
        const canvas = within(context.canvasElement);

        await userEvent.keyboard('{Escape}');
        const closed = await pollUntil(() => !isMenuOpen(canvas));
        if (!closed) {
            failCheck('Pressing Escape while the menu is open did not close it.');
        }

        if (!holdsFocus(getTriggerControl(canvas))) {
            failCheck('After closing the menu with Escape, focus did not return to the profile menu trigger.');
        }
    },
};
