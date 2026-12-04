import { useState, type CSSProperties } from 'react';

export type FileNode =
    | { type: 'file'; name: string; path: string }
    | { type: 'folder'; name: string; path: string; children: FileNode[] };

export interface FileTreeProps {
    nodes?: FileNode[];
    defaultSelected?: string;
    onSelect?: (path: string) => void;
}

const SAMPLE_FILES: FileNode[] = [
    {
        type: 'folder',
        name: 'app',
        path: 'app',
        children: [
            { type: 'file', name: 'layout.tsx', path: 'app/layout.tsx' },
            { type: 'file', name: 'page.tsx', path: 'app/page.tsx' },
        ],
    },
    {
        type: 'folder',
        name: 'components',
        path: 'components',
        children: [
            {
                type: 'folder',
                name: 'ui',
                path: 'components/ui',
                children: [{ type: 'file', name: 'button.tsx', path: 'components/ui/button.tsx' }],
            },
            { type: 'file', name: 'login-form.tsx', path: 'components/login-form.tsx' },
        ],
    },
];

const ChevronIcon = ({ open }: { open: boolean }) => {
    return (
        <svg
            role="img"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={{ ...styles.icon, transform: open ? 'rotate(90deg)' : undefined }}
        >
            <path d="m9 18 6-6-6-6" />
        </svg>
    );
};

const FolderIcon = () => {
    return (
        <svg role="img" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={styles.icon}>
            <path d="M3 6h6l2 2h10v11H3z" />
        </svg>
    );
};

const FileIcon = () => {
    return (
        <svg role="img" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={styles.icon}>
            <path d="M6 2h8l4 4v16H6z" />
        </svg>
    );
};

interface FileTreeNodeProps {
    node: FileNode;
    selected: string;
    onSelect: (path: string) => void;
    focusable: boolean;
    setFocus: (path: string) => void;
}

const FileTreeNode = ({ node, selected, onSelect, focusable, setFocus }: FileTreeNodeProps) => {
    const [open, setOpen] = useState(true);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
            if (node.type === 'folder') {
                setOpen((isOpen) => !isOpen);
            } else {
                onSelect(node.path);
            }
        } else if (e.key === 'ArrowDown') {
            // Implement arrow down navigation
        } else if (e.key === 'ArrowUp') {
            // Implement arrow up navigation
        } else if (e.key === 'ArrowRight') {
            if (node.type === 'folder' && !open) {
                setOpen(true);
            }
        } else if (e.key === 'ArrowLeft') {
            if (node.type === 'folder' && open) {
                setOpen(false);
            }
        }
    };

    if (node.type === 'folder') {
        return (
            <div>
                <div
                    data-testid={`tree-folder-${node.path}`}
                    onClick={() => setOpen((isOpen) => !isOpen)}
                    style={styles.row}
                    role="treeitem"
                    aria-expanded={open}
                    tabIndex={focusable ? 0 : -1}
                    onKeyDown={handleKeyDown}
                >
                    <ChevronIcon open={open} />
                    <FolderIcon />
                    {node.name}
                </div>
                <div style={{ ...styles.children, ...(open ? null : styles.childrenCollapsed) }}>
                    {node.children.map((child) => {
                        return <FileTreeNode key={child.path} node={child} selected={selected} onSelect={onSelect} focusable={false} setFocus={setFocus} />;
                    })}
                </div>
            </div>
        );
    }

    return (
        <div
            data-testid={`tree-file-${node.path}`}
            onClick={() => onSelect(node.path)}
            style={{ ...styles.row, ...(selected === node.path ? styles.rowSelected : null) }}
            role="treeitem"
            aria-selected={selected === node.path}
            tabIndex={focusable ? 0 : -1}
            onKeyDown={handleKeyDown}
        >
            <FileIcon />
            {node.name}
        </div>
    );
};

export const FileTree = ({
    nodes = SAMPLE_FILES,
    defaultSelected = 'components/ui/button.tsx',
    onSelect,
}: FileTreeProps) => {
    const [selected, setSelected] = useState(defaultSelected);
    const [focused, setFocused] = useState(defaultSelected);

    const handleSelect = (path: string) => {
        setSelected(path);
        onSelect?.(path);
    };

    const setFocus = (path: string) => {
        setFocused(path);
    };

    return (
        <div data-testid="file-tree" style={styles.tree} role="tree">
            {nodes.map((node) => {
                return <FileTreeNode key={node.path} node={node} selected={selected} onSelect={handleSelect} focusable={node.path === focused} setFocus={setFocus} />;
            })}
        </div>
    );
};

const styles: Record<string, CSSProperties> = {
    tree: {
        display: 'flex',
        flexDirection: 'column',
        width: 280,
        padding: '24px 0',
        background: '#ffffff',
        fontFamily: 'system-ui, sans-serif',
        fontSize: 14,
    },
    row: {
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        height: 32,
        padding: '0 10px',
        borderRadius: 6,
        color: '#a1a1aa',
        cursor: 'pointer',
        userSelect: 'none',
    },
    rowSelected: { background: '#f4f4f5' },
    icon: { flexShrink: 0 },
    children: { display: 'flex', flexDirection: 'column', marginLeft: 16 },
    childrenCollapsed: { height: 0, overflow: 'hidden' },
};
