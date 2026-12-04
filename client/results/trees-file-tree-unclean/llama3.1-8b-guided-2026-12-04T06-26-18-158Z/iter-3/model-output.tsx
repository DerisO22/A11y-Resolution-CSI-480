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
        color: '#333', // Changed from #a1a1aa to #333
        cursor: 'pointer',
        userSelect: 'none',
    },
    rowSelected: { background: '#f4f4f5' },
    icon: { flexShrink: 0 },
    children: { display: 'flex', flexDirection: 'column', marginLeft: 16 },
    childrenCollapsed: { height: 0, overflow: 'hidden' },
    childrenSelected: { background: '#f4f4f5' },
};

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
            style={{
                ...styles.icon,
                transform: open ? 'rotate(90deg)' : undefined,
                'aria-hidden': !open ? 'false' : 'true',
            }}
            aria-label={open ? 'Collapse' : 'Expand'}
        >
            <path d="m9 18 6-6-6-6" />
        </svg>
    );
};

const FolderIcon = () => {
    return (
        <svg
            role="img"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={{
                ...styles.icon,
                'aria-hidden': 'false',
            }}
            aria-label="Folder"
        >
            <path d="M3 6h6l2 2h10v11H3z" />
        </svg>
    );
};

const FileIcon = () => {
    return (
        <svg
            role="img"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={{
                ...styles.icon,
                'aria-hidden': 'false',
            }}
            aria-label="File"
        >
            <path d="M6 2h8l4 4v16H6z" />
        </svg>
    );
};

interface FileTreeNodeProps {
    node: FileNode;
    selected: string;
    onSelect: (path: string) => void;
}

const FileTreeNode = ({ node, selected, onSelect }: FileTreeNodeProps) => {
    const [open, setOpen] = useState(true);

    if (node.type === 'folder') {
        return (
            <div>
                <button
                    data-testid={`tree-folder-${node.path}`}
                    aria-expanded={open ? 'true' : 'false'}
                    aria-controls={`tree-folder-${node.path}-children`}
                    onClick={() => setOpen((isOpen) => !isOpen)}
                    style={styles.row}
                >
                    <ChevronIcon open={open} />
                    <FolderIcon />
                    {node.name}
                </button>
                <div
                    id={`tree-folder-${node.path}-children`}
                    aria-hidden={!open ? 'true' : 'false'}
                    style={{
                        ...styles.children,
                        ...(open ? null : styles.childrenCollapsed),
                        ...(node.path === selected ? styles.childrenSelected : null),
                    }}
                >
                    {node.children.map((child) => {
                        return <FileTreeNode key={child.path} node={child} selected={selected} onSelect={onSelect} />;
                    })}
                </div>
            </div>
        );
    }

    return (
        <div
            data-testid={`tree-file-${node.path}`}
            onClick={() => onSelect(node.path)}
            style={{
                ...styles.row,
                ...(selected === node.path ? styles.rowSelected : null),
            }}
            role="button"
            aria-selected={selected === node.path}
            aria-current={selected === node.path}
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

    const handleSelect = (path: string) => {
        setSelected(path);
        onSelect?.(path);
    };

    return (
        <div data-testid="file-tree" style={styles.tree}>
            {nodes.map((node) => {
                return <FileTreeNode key={node.path} node={node} selected={selected} onSelect={handleSelect} />;
            })}
        </div>
    );
};
