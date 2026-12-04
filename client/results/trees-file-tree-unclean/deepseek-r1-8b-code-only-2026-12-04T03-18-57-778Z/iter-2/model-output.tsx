import { useState, type CSSProperties, useRef, useEffect } from 'react';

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
            role="presentation"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={{ ...styles.icon, transform: open ? 'rotate(90deg)' : undefined }}
            aria-hidden="true"
        >
            <path d="m9 18 6-6-6-6" />
        </svg>
    );
};

const FolderIcon = () => {
    return (
        <svg role="img" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={styles.icon} aria-hidden="true">
            <path d="M3 6h6l2 2h10v11H3z" />
        </svg>
    );
};

const FileIcon = () => {
    return (
        <svg role="img" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={styles.icon} aria-hidden="true">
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
    const nodeRef = useRef<HTMLDivElement>(null);

    // Add keyboard focus management
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                const action = node.type === 'folder' ? () => setOpen(!open) : () => onSelect(node.path);
                action();
            }
        };

        nodeRef.current?.addEventListener('keydown', handleKeyDown);
        return () => {
            nodeRef.current?.removeEventListener('keydown', handleKeyDown);
        };
    }, [node, open, selected, onSelect]);

    if (node.type === 'folder') {
        return (
            <div
                data-testid={`tree-folder-${node.path}`}
                onClick={() => setOpen(!open)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setOpen(!open);
                    }
                }}
                style={styles.row}
                tabIndex={0}
                ref={nodeRef}
                role="treeitem"
                aria-expanded={open}
                aria-selected={selected === node.path}
                aria-label={`Folder ${node.name}`}
            >
                <ChevronIcon open={open} />
                <FolderIcon />
                {node.name}
                {node.children.length > 0 && (
                    <div style={open ? styles.children : styles.childrenCollapsed}>
                        {node.children.map((childNode) => (
                            <FileTreeNode
                                key={childNode.path}
                                node={childNode}
                                selected={selected}
                                onSelect={onSelect}
                            />
                        ))}
                    </div>
                )}
            </div>
        );
    }

    return (
        <div
            data-testid={`tree-file-${node.path}`}
            onClick={() => onSelect(node.path)}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(node.path);
                }
            }}
            style={styles.row}
            tabIndex={0}
            ref={nodeRef}
            role="treeitem"
            aria-selected={selected === node.path}
            aria-label={`File ${node.name}`}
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
    const treeRef = useRef<HTMLDivElement>(null);

    // Focus the first node on mount
    useEffect(() => {
        if (treeRef.current && treeRef.current.firstChild) {
            treeRef.current.firstChild.focus();
        }
    }, []);

    const handleSelect = (path: string) => {
        setSelected(path);
        onSelect?.(path);
    };

    return (
        <div
            data-testid="file-tree"
            style={styles.tree}
            ref={treeRef}
            tabIndex={-1}
            role="tree"
            aria-label="File Tree"
        >
            {nodes.map((node) => {
                return (
                    <FileTreeNode
                        key={node.path}
                        node={node}
                        selected={selected}
                        onSelect={handleSelect}
                    />
                );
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
        outline: '2px solid #0070f3',
        backgroundColor: 'transparent',
    },
    rowSelected: { background: '#f4f4f5' },
    icon: { flexShrink: 0 },
    children: { display: 'flex', flexDirection: 'column', marginLeft: 16 },
    childrenCollapsed: { height: 0, overflow: 'hidden' },
};
